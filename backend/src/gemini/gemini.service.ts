import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Content, GoogleGenAI } from '@google/genai';

export const EMBEDDING_DIM = 768;

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly ai: GoogleGenAI;
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor(private readonly config: ConfigService) {
    this.ai = new GoogleGenAI({
      apiKey: this.config.get<string>('GEMINI_API_KEY'),
    });
    this.chatModel = this.config.get<string>('GEMINI_MODEL', 'gemini-2.5-flash');
    this.embeddingModel = this.config.get<string>(
      'GEMINI_EMBEDDING_MODEL',
      'gemini-embedding-001',
    );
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
    temperature = 0.7,
  ): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: this.chatModel,
      contents: this.toContents(history),
      config: { systemInstruction, temperature },
    });
    return response.text ?? '';
  }

  /** Generate jawaban secara streaming (untuk SSE). */
  async *generateStream(
    history: ChatTurn[],
    systemInstruction: string,
    temperature = 0.7,
  ): AsyncGenerator<string> {
    const stream = await this.ai.models.generateContentStream({
      model: this.chatModel,
      contents: this.toContents(history),
      config: { systemInstruction, temperature },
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
  ): Promise<number[][]> {
    if (texts.length === 0) return [];
    const results: number[][] = [];
    // Gemini membatasi jumlah konten per request — proses per batch.
    const BATCH = 32;
    for (let i = 0; i < texts.length; i += BATCH) {
      const batch = texts.slice(i, i + BATCH);
      const response = await this.ai.models.embedContent({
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
