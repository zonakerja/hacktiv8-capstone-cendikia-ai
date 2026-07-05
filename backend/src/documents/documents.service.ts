import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { GeminiService } from '../gemini/gemini.service';
import { SettingsService } from '../settings/settings.service';

export interface RagSource {
  documentTitle: string;
  snippet: string;
  similarity: number;
}

const CHUNK_SIZE = 1200; // karakter per chunk
const CHUNK_OVERLAP = 200; // overlap antar chunk agar konteks tidak terpotong

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gemini: GeminiService,
    private readonly settings: SettingsService,
  ) {}

  private docCountKey(userId: string) {
    return `rag:document-count:${userId}`;
  }

  findAll(userId: string) {
    return this.prisma.document.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        filename: true,
        status: true,
        chunkCount: true,
        createdAt: true,
      },
    });
  }

  async remove(id: string, userId: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!doc) throw new NotFoundException('Dokumen tidak ditemukan');
    await this.prisma.document.delete({ where: { id } });
    await this.redis.del(this.docCountKey(userId));
    return { deleted: true };
  }

  /** Pipeline ingestion RAG dari file upload. */
  async ingest(file: Express.Multer.File, userId: string) {
    const text = await this.extractText(file);
    const title = file.originalname.replace(/\.[^.]+$/, '');
    return this.ingestText(title, file.originalname, text, userId);
  }

  /**
   * Pipeline ingestion RAG dari teks mentah:
   * potong jadi chunk → embedding Gemini → simpan ke pgvector.
   * Juga dipakai Learning Manager ("jadikan materi sebagai basis pengetahuan").
   */
  async ingestText(
    title: string,
    filename: string,
    text: string,
    userId: string,
  ) {
    if (!text.trim()) {
      throw new BadRequestException('Dokumen kosong atau teks tidak terbaca');
    }

    const apiKey = await this.settings.getGeminiKey(userId);
    const document = await this.prisma.document.create({
      data: { title, filename, userId },
    });

    try {
      const chunks = this.splitIntoChunks(text);
      const embeddings = await this.gemini.embed(
        chunks,
        'RETRIEVAL_DOCUMENT',
        apiKey,
      );

      for (let i = 0; i < chunks.length; i++) {
        const vector = `[${embeddings[i].join(',')}]`;
        await this.prisma.$executeRaw`
          INSERT INTO "Chunk" ("id", "documentId", "index", "content", "embedding")
          VALUES (gen_random_uuid(), ${document.id}, ${i}, ${chunks[i]}, ${vector}::vector)
        `;
      }

      const updated = await this.prisma.document.update({
        where: { id: document.id },
        data: { status: 'ready', chunkCount: chunks.length },
      });
      await this.redis.del(this.docCountKey(userId));
      this.logger.log(
        `Dokumen "${title}" siap: ${chunks.length} chunk ter-embed`,
      );
      return updated;
    } catch (error) {
      await this.prisma.document.update({
        where: { id: document.id },
        data: { status: 'failed' },
      });
      throw error;
    }
  }

  /**
   * Semantic search: cari chunk paling relevan milik user
   * dengan cosine similarity pgvector.
   */
  async search(query: string, userId: string, topK = 4): Promise<RagSource[]> {
    if (!(await this.hasDocuments(userId))) return [];

    const apiKey = await this.settings.getGeminiKey(userId);
    const [queryEmbedding] = await this.gemini.embed(
      [query],
      'RETRIEVAL_QUERY',
      apiKey,
    );
    const vector = `[${queryEmbedding.join(',')}]`;

    const rows = await this.prisma.$queryRaw<
      { content: string; title: string; similarity: number }[]
    >(Prisma.sql`
      SELECT c."content", d."title",
             1 - (c."embedding" <=> ${vector}::vector) AS similarity
      FROM "Chunk" c
      JOIN "Document" d ON d."id" = c."documentId"
      WHERE c."embedding" IS NOT NULL
        AND d."status" = 'ready'
        AND d."userId" = ${userId}
      ORDER BY c."embedding" <=> ${vector}::vector
      LIMIT ${topK}
    `);

    return rows
      .filter((row) => row.similarity > 0.35)
      .map((row) => ({
        documentTitle: row.title,
        snippet: row.content,
        similarity: Math.round(row.similarity * 100) / 100,
      }));
  }

  /** Cek cepat (dengan cache Redis) apakah user punya dokumen. */
  private async hasDocuments(userId: string): Promise<boolean> {
    const cacheKey = this.docCountKey(userId);
    const cached = await this.redis.get(cacheKey);
    if (cached !== null) return Number(cached) > 0;
    const count = await this.prisma.document.count({
      where: { status: 'ready', userId },
    });
    await this.redis.setEx(cacheKey, String(count), 300);
    return count > 0;
  }

  /** Ekstrak teks dari file .pdf / .txt / .md (dipakai juga oleh modul materi). */
  async extractText(file: Express.Multer.File): Promise<string> {
    const name = file.originalname.toLowerCase();
    if (name.endsWith('.pdf')) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const pdfParse = require('pdf-parse');
      const parsed = await pdfParse(file.buffer);
      return parsed.text ?? '';
    }
    if (name.endsWith('.txt') || name.endsWith('.md')) {
      return file.buffer.toString('utf-8');
    }
    throw new BadRequestException(
      'Format tidak didukung. Gunakan .pdf, .txt, atau .md',
    );
  }

  /** Pemotongan teks per paragraf dengan batas ukuran + overlap. */
  private splitIntoChunks(text: string): string[] {
    const normalized = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    const paragraphs = normalized.split(/\n\n+/);
    const chunks: string[] = [];
    let current = '';

    for (const paragraph of paragraphs) {
      const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
      if (candidate.length <= CHUNK_SIZE) {
        current = candidate;
        continue;
      }
      if (current) {
        chunks.push(current.trim());
        current = current.slice(-CHUNK_OVERLAP) + '\n\n' + paragraph;
      } else {
        // Paragraf tunggal yang sangat panjang — potong paksa.
        for (let i = 0; i < paragraph.length; i += CHUNK_SIZE - CHUNK_OVERLAP) {
          chunks.push(paragraph.slice(i, i + CHUNK_SIZE).trim());
        }
        current = '';
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks.filter((chunk) => chunk.length > 20);
  }
}
