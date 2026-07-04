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

export interface RagSource {
  documentTitle: string;
  snippet: string;
  similarity: number;
}

const CHUNK_SIZE = 1200; // karakter per chunk
const CHUNK_OVERLAP = 200; // overlap antar chunk agar konteks tidak terpotong
const DOC_COUNT_CACHE_KEY = 'rag:document-count';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gemini: GeminiService,
  ) {}

  findAll() {
    return this.prisma.document.findMany({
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

  async remove(id: string) {
    const doc = await this.prisma.document.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!doc) throw new NotFoundException('Dokumen tidak ditemukan');
    await this.prisma.document.delete({ where: { id } });
    await this.redis.del(DOC_COUNT_CACHE_KEY);
    return { deleted: true };
  }

  /**
   * Pipeline ingestion RAG:
   * ekstrak teks → potong jadi chunk → embedding Gemini → simpan ke pgvector.
   */
  async ingest(file: Express.Multer.File) {
    const text = await this.extractText(file);
    if (!text.trim()) {
      throw new BadRequestException('Dokumen kosong atau teks tidak terbaca');
    }

    const title = file.originalname.replace(/\.[^.]+$/, '');
    const document = await this.prisma.document.create({
      data: { title, filename: file.originalname },
    });

    try {
      const chunks = this.splitIntoChunks(text);
      const embeddings = await this.gemini.embed(chunks, 'RETRIEVAL_DOCUMENT');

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
      await this.redis.del(DOC_COUNT_CACHE_KEY);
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
   * Semantic search: cari chunk paling relevan dengan cosine similarity pgvector.
   */
  async search(query: string, topK = 4): Promise<RagSource[]> {
    if (!(await this.hasDocuments())) return [];

    const [queryEmbedding] = await this.gemini.embed(
      [query],
      'RETRIEVAL_QUERY',
    );
    const vector = `[${queryEmbedding.join(',')}]`;

    const rows = await this.prisma.$queryRaw<
      { content: string; title: string; similarity: number }[]
    >(Prisma.sql`
      SELECT c."content", d."title",
             1 - (c."embedding" <=> ${vector}::vector) AS similarity
      FROM "Chunk" c
      JOIN "Document" d ON d."id" = c."documentId"
      WHERE c."embedding" IS NOT NULL AND d."status" = 'ready'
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

  /** Cek cepat (dengan cache Redis) apakah ada dokumen di basis pengetahuan. */
  private async hasDocuments(): Promise<boolean> {
    const cached = await this.redis.get(DOC_COUNT_CACHE_KEY);
    if (cached !== null) return Number(cached) > 0;
    const count = await this.prisma.document.count({
      where: { status: 'ready' },
    });
    await this.redis.setEx(DOC_COUNT_CACHE_KEY, String(count), 300);
    return count > 0;
  }

  private async extractText(file: Express.Multer.File): Promise<string> {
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
