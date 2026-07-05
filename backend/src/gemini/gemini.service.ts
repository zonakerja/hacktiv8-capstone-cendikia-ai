import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Content, GoogleGenAI } from '@google/genai';

export const EMBEDDING_DIM = 768;

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface GeminiOptions {
  /** API key milik user — bila kosong, fallback ke GEMINI_API_KEY di .env */
  apiKey?: string | null;
  temperature?: number;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly clients = new Map<string, GoogleGenAI>();
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor(private readonly config: ConfigService) {
    this.chatModel = this.config.get<string>('GEMINI_MODEL', 'gemini-2.5-flash');
    this.embeddingModel = this.config.get<string>(
      'GEMINI_EMBEDDING_MODEL',
      'gemini-embedding-001',
    );
  }

  /** Klien Gemini per API key (user pribadi atau fallback env), di-cache. */
  private getClient(userApiKey?: string | null): GoogleGenAI {
    const envKey = this.config.get<string>('GEMINI_API_KEY', '');
    const key =
      userApiKey || (envKey && !envKey.startsWith('your_') ? envKey : '');
    if (!key) {
      throw new BadRequestException(
        'Gemini API Key belum diatur. Tambahkan API key Anda lewat menu "API Key" di sidebar.',
      );
    }
    let client = this.clients.get(key);
    if (!client) {
      client = new GoogleGenAI({ apiKey: key });
      this.clients.set(key, client);
    }
    return client;
  }

  private toContents(history: ChatTurn[]): Content[] {
    return history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    }));
  }

  /** Generate jawaban lengkap (non-streaming). */
  async generate(
    history: ChatTurn[],
    systemInstruction: string,
    options: GeminiOptions = {},
  ): Promise<string> {
    const response = await this.getClient(options.apiKey).models.generateContent({
      model: this.chatModel,
      contents: this.toContents(history),
      config: { systemInstruction, temperature: options.temperature ?? 0.7 },
    });
    return response.text ?? '';
  }

  /** Generate jawaban secara streaming (untuk SSE). */
  async *generateStream(
    history: ChatTurn[],
    systemInstruction: string,
    options: GeminiOptions = {},
  ): AsyncGenerator<string> {
    const stream = await this.getClient(
      options.apiKey,
    ).models.generateContentStream({
      model: this.chatModel,
      contents: this.toContents(history),
      config: { systemInstruction, temperature: options.temperature ?? 0.7 },
    });
    for await (const chunk of stream) {
      if (chunk.text) yield chunk.text;
    }
  }

  /**
   * Embedding teks untuk RAG (768 dimensi, cocok dengan kolom vector(768)).
   * taskType dibedakan agar kualitas retrieval lebih baik.
   */
  async embed(
    texts: string[],
    taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY',
    apiKey?: string | null,
  ): Promise<number[][]> {
    if (texts.length === 0) return [];
    const client = this.getClient(apiKey);
    const results: number[][] = [];
    // Gemini membatasi jumlah konten per request — proses per batch.
    const BATCH = 32;
    for (let i = 0; i < texts.length; i += BATCH) {
      const batch = texts.slice(i, i + BATCH);
      const response = await client.models.embedContent({
        model: this.embeddingModel,
        contents: batch,
        config: { taskType, outputDimensionality: EMBEDDING_DIM },
      });
      for (const emb of response.embeddings ?? []) {
        results.push(emb.values ?? []);
      }
    }
    return results;
  }
}
