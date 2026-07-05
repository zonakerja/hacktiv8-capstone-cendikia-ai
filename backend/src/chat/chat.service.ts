import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { ChatTurn, GeminiService } from '../gemini/gemini.service';
import { SettingsService } from '../settings/settings.service';
import { DocumentsService, RagSource } from '../documents/documents.service';

const HISTORY_LIMIT = 12; // jumlah pesan terakhir yang dikirim ke model
const HISTORY_CACHE_TTL = 60 * 30; // cache riwayat 30 menit

export interface StreamEvent {
  type: 'sources' | 'chunk' | 'done' | 'error';
  text?: string;
  sources?: RagSource[];
  messageId?: string;
  title?: string;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gemini: GeminiService,
    private readonly settings: SettingsService,
    private readonly documents: DocumentsService,
  ) {}

  /**
   * Alur utama chat (streaming):
   * 1. simpan pesan user  2. ambil riwayat (cache Redis)  3. RAG retrieval
   * 4. stream jawaban Gemini  5. simpan jawaban + update judul percakapan
   */
  async *chatStream(
    conversationId: string,
    message: string,
    userId: string,
  ): AsyncGenerator<StreamEvent> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!conversation) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }

    await this.prisma.message.create({
      data: { conversationId, role: 'user', content: message },
    });
    await this.redis.del(this.historyKey(conversationId));

    // RAG hanya untuk mode notebook — chat biasa murni percakapan tutor.
    const isNotebook = conversation.mode === 'notebook';
    const [history, sources, apiKey] = await Promise.all([
      this.getHistory(conversationId),
      isNotebook ? this.safeSearch(message, userId) : Promise.resolve([]),
      this.settings.getGeminiKey(userId),
    ]);

    if (sources.length > 0) {
      yield { type: 'sources', sources };
    }

    const systemInstruction = isNotebook
      ? this.buildNotebookPersona(sources)
      : this.buildPersona(conversation.languageStyle, conversation.eduLevel);

    let fullAnswer = '';
    for await (const chunk of this.gemini.generateStream(
      history,
      systemInstruction,
      { apiKey },
    )) {
      fullAnswer += chunk;
      yield { type: 'chunk', text: chunk };
    }

    const saved = await this.prisma.message.create({
      data: {
        conversationId,
        role: 'assistant',
        content: fullAnswer,
        sources:
          sources.length > 0 ? JSON.parse(JSON.stringify(sources)) : undefined,
      },
    });

    // Judul otomatis dari pesan pertama.
    let title: string | undefined;
    if (conversation.title === 'Percakapan Baru') {
      title = message.length > 60 ? `${message.slice(0, 57)}...` : message;
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { title },
      });
    } else {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });
    }

    await this.redis.del(this.historyKey(conversationId));
    yield { type: 'done', messageId: saved.id, title };
  }

  /** Versi non-streaming (fallback / testing via curl). */
  async chat(conversationId: string, message: string, userId: string) {
    const events: StreamEvent[] = [];
    for await (const event of this.chatStream(
      conversationId,
      message,
      userId,
    )) {
      events.push(event);
    }
    return {
      reply: events
        .filter((e) => e.type === 'chunk')
        .map((e) => e.text)
        .join(''),
      sources: events.find((e) => e.type === 'sources')?.sources ?? [],
    };
  }

  private historyKey(conversationId: string) {
    return `conv:${conversationId}:history`;
  }

  /** Riwayat percakapan dengan cache Redis di depan PostgreSQL. */
  private async getHistory(conversationId: string): Promise<ChatTurn[]> {
    const cacheKey = this.historyKey(conversationId);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as ChatTurn[];
      } catch {
        /* cache korup — ambil dari DB */
      }
    }

    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_LIMIT,
      select: { role: true, content: true },
    });
    const history = messages
      .reverse()
      .map((m) => ({ role: m.role as ChatTurn['role'], content: m.content }));

    await this.redis.setEx(cacheKey, JSON.stringify(history), HISTORY_CACHE_TTL);
    return history;
  }

  private async safeSearch(query: string, userId: string): Promise<RagSource[]> {
    try {
      return await this.documents.search(query, userId, 6);
    } catch (error) {
      this.logger.warn(`RAG retrieval gagal: ${(error as Error).message}`);
      return [];
    }
  }

  /**
   * Persona mode Notebook (ala NotebookLM): asisten riset yang menjawab
   * HANYA berdasarkan sumber dokumen milik user.
   */
  private buildNotebookPersona(sources: RagSource[]): string {
    let persona = `Kamu adalah asisten Notebook Cendekia — asisten riset pribadi ala NotebookLM.

Aturan ketat:
- Jawab HANYA berdasarkan SUMBER yang diberikan di bawah. Jangan gunakan pengetahuan umum di luar sumber, kecuali pengguna memintanya secara eksplisit.
- Setiap klaim penting harus menyebutkan nama sumbernya, misal: (Sumber: Nama Dokumen).
- Jika jawaban tidak ditemukan dalam sumber, katakan dengan jujur bahwa sumber tidak memuat informasi tersebut, lalu sarankan pengguna mengunggah dokumen yang relevan.
- Gunakan bahasa Indonesia dengan format Markdown yang rapi (heading, daftar, tabel bila perlu).
- Kamu boleh merangkum, membandingkan antar sumber, membuat kuis, atau menyusun kerangka belajar dari isi sumber.`;

    if (sources.length > 0) {
      const context = sources
        .map((s, i) => `[Sumber ${i + 1}: ${s.documentTitle}]\n${s.snippet}`)
        .join('\n\n---\n\n');
      persona += `\n\nSUMBER:\n\n${context}`;
    } else {
      persona += `\n\nSUMBER: (tidak ada potongan sumber yang relevan dengan pertanyaan ini — sampaikan hal itu kepada pengguna dan sarankan mengunggah dokumen ke panel Sumber)`;
    }
    return persona;
  }

  /** System prompt "Cendekia" — persona tutor dengan parameter kreatif. */
  private buildPersona(languageStyle: string, eduLevel: string): string {
    const styleGuide =
      languageStyle === 'formal'
        ? 'Gunakan bahasa Indonesia yang formal, baku, dan profesional.'
        : 'Gunakan bahasa Indonesia yang santai, hangat, dan ramah (boleh pakai emoji secukupnya).';

    const levelMap: Record<string, string> = {
      sd: 'siswa Sekolah Dasar — gunakan analogi sederhana dari kehidupan sehari-hari, kalimat pendek, dan hindari istilah teknis',
      smp: 'siswa SMP — jelaskan konsep dengan contoh konkret dan bertahap',
      sma: 'siswa SMA — boleh gunakan istilah teknis dengan penjelasan, kaitkan dengan materi kurikulum',
      kuliah:
        'mahasiswa — jelaskan secara mendalam, sertakan istilah akademik dan konteks teoretis',
      umum: 'pembelajar umum — seimbangkan kedalaman dan kemudahan pemahaman',
    };

    return `Kamu adalah Cendekia, tutor AI pendidikan yang cerdas, sabar, dan menyenangkan.

Aturan utama:
- ${styleGuide}
- Sesuaikan penjelasan untuk ${levelMap[eduLevel] ?? levelMap.umum}.
- Jelaskan langkah demi langkah. Gunakan format Markdown (heading, daftar, tabel, blok kode) agar mudah dibaca.
- Jika cocok, akhiri dengan satu pertanyaan reflektif singkat untuk menguji pemahaman.
- Jika diminta membuat kuis, buat soal pilihan ganda beserta kunci jawaban dan pembahasan di bagian akhir.
- Jika tidak yakin akan suatu fakta, katakan dengan jujur.
- Tolak dengan sopan pertanyaan yang tidak berkaitan dengan pembelajaran atau pengetahuan.`;
  }
}
