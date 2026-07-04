import type {
  ChatSettings,
  ConversationDetail,
  ConversationSummary,
  KnowledgeDocument,
  StreamEvent,
} from './types';

const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Request gagal (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listConversations: () =>
    request<ConversationSummary[]>('/conversations'),

  getConversation: (id: string) =>
    request<ConversationDetail>(`/conversations/${id}`),

  createConversation: (settings: ChatSettings) =>
    request<ConversationSummary>('/conversations', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),

  updateConversation: (id: string, settings: Partial<ChatSettings>) =>
    request<ConversationSummary>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  deleteConversation: (id: string) =>
    request<{ deleted: boolean }>(`/conversations/${id}`, {
      method: 'DELETE',
    }),

  listDocuments: () => request<KnowledgeDocument[]>('/documents'),

  deleteDocument: (id: string) =>
    request<{ deleted: boolean }>(`/documents/${id}`, { method: 'DELETE' }),

  uploadDocument: async (file: File): Promise<KnowledgeDocument> => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/documents/upload`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message ?? 'Upload gagal');
    }
    return res.json();
  },
};

/** Konsumsi SSE dari POST /chat/stream via ReadableStream. */
export async function streamChat(
  conversationId: string,
  message: string,
  onEvent: (event: StreamEvent) => void,
): Promise<void> {
  const res = await fetch(`${BASE}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversationId, message }),
  });
  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? 'Gagal terhubung ke server');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';
    for (const frame of frames) {
      const dataLine = frame
        .split('\n')
        .find((line) => line.startsWith('data: '));
      if (!dataLine) continue;
      try {
        onEvent(JSON.parse(dataLine.slice(6)) as StreamEvent);
      } catch {
        /* frame tidak valid — abaikan */
      }
    }
  }
}
