export interface RagSource {
  documentTitle: string;
  snippet: string;
  similarity: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: RagSource[] | null;
  createdAt?: string;
  streaming?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  languageStyle: string;
  eduLevel: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface ConversationDetail extends ConversationSummary {
  messages: Message[];
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  filename: string;
  status: 'processing' | 'ready' | 'failed';
  chunkCount: number;
  createdAt: string;
}

export interface ChatSettings {
  languageStyle: 'santai' | 'formal';
  eduLevel: 'umum' | 'sd' | 'smp' | 'sma' | 'kuliah';
}

export type StreamEvent =
  | { type: 'sources'; sources: RagSource[] }
  | { type: 'chunk'; text: string }
  | { type: 'done'; messageId: string; title?: string }
  | { type: 'error'; text: string };
