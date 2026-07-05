import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, BookOpen, Menu, Send, X } from 'lucide-react';
import { api, streamChat } from '../api';
import type {
  ChatSettings,
  ConversationSummary,
  KnowledgeDocument,
  Message,
} from '../types';
import Sidebar from '../components/Sidebar';
import MessageBubble from '../components/MessageBubble';
import EmptyState from '../components/EmptyState';

const STYLE_OPTIONS = [
  { value: 'santai', label: '😊 Santai' },
  { value: 'formal', label: '🎩 Formal' },
] as const;

const LEVEL_OPTIONS = [
  { value: 'umum', label: 'Umum' },
  { value: 'sd', label: 'SD' },
  { value: 'smp', label: 'SMP' },
  { value: 'sma', label: 'SMA' },
  { value: 'kuliah', label: 'Kuliah' },
] as const;

export default function ChatPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [settings, setSettings] = useState<ChatSettings>({
    languageStyle: 'santai',
    eduLevel: 'umum',
  });
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.listConversations());
    } catch {
      /* backend belum siap — biarkan kosong */
    }
  }, []);

  const refreshDocuments = useCallback(async () => {
    try {
      setDocuments(await api.listDocuments());
    } catch {
      /* abaikan */
    }
  }, []);

  useEffect(() => {
    refreshConversations();
    refreshDocuments();
  }, [refreshConversations, refreshDocuments]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const showError = (message: string) => {
    setError(message);
    window.setTimeout(() => setError(null), 6000);
  };

  const selectConversation = async (id: string) => {
    try {
      const detail = await api.getConversation(id);
      setActiveId(id);
      setMessages(
        detail.messages.map((m) => ({
          ...m,
          sources: (m.sources as Message['sources']) ?? undefined,
        })),
      );
      setSettings({
        languageStyle: detail.languageStyle as ChatSettings['languageStyle'],
        eduLevel: detail.eduLevel as ChatSettings['eduLevel'],
      });
    } catch (e) {
      showError((e as Error).message);
    }
  };

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setInput('');
    textareaRef.current?.focus();
  };

  const deleteConversation = async (id: string) => {
    try {
      await api.deleteConversation(id);
      if (id === activeId) newChat();
      refreshConversations();
    } catch (e) {
      showError((e as Error).message);
    }
  };

  const changeSettings = async (patch: Partial<ChatSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (activeId) {
      try {
        await api.updateConversation(activeId, patch);
      } catch (e) {
        showError((e as Error).message);
      }
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setInput('');
    setError(null);

    try {
      let conversationId = activeId;
      if (!conversationId) {
        const created = await api.createConversation(settings);
        conversationId = created.id;
        setActiveId(conversationId);
      }

      const userMessage: Message = {
        id: `local-user-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const placeholder: Message = {
        id: `local-assistant-${Date.now()}`,
        role: 'assistant',
        content: '',
        streaming: true,
      };
      setMessages((prev) => [...prev, userMessage, placeholder]);

      await streamChat(conversationId, trimmed, (event) => {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (!last || last.role !== 'assistant') return prev;

          if (event.type === 'chunk') {
            next[next.length - 1] = {
              ...last,
              content: last.content + (event.text ?? ''),
            };
          } else if (event.type === 'sources') {
            next[next.length - 1] = { ...last, sources: event.sources };
          } else if (event.type === 'done') {
            next[next.length - 1] = { ...last, streaming: false };
          } else if (event.type === 'error') {
            next[next.length - 1] = {
              ...last,
              streaming: false,
              content:
                last.content || `⚠️ ${event.text ?? 'Terjadi kesalahan.'}`,
            };
          }
          return next;
        });
      });

      refreshConversations();
    } catch (e) {
      showError((e as Error).message);
      setMessages((prev) => prev.filter((m) => !m.streaming));
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const uploadDocument = async (file: File) => {
    setUploading(true);
    try {
      await api.uploadDocument(file);
      refreshDocuments();
    } catch (e) {
      showError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      await api.deleteDocument(id);
      refreshDocuments();
    } catch (e) {
      showError((e as Error).message);
    }
  };

  const activeTitle =
    conversations.find((c) => c.id === activeId)?.title ?? 'Percakapan Baru';

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar: overlay di layar kecil, statis di layar besar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-40 transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          documents={documents}
          uploading={uploading}
          onNewChat={() => {
            newChat();
            setSidebarOpen(false);
          }}
          onSelect={(id) => {
            selectConversation(id);
            setSidebarOpen(false);
          }}
          onDeleteConversation={deleteConversation}
          onUpload={uploadDocument}
          onDeleteDocument={deleteDocument}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col bg-slate-100">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white/80 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              title="Buka menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BookOpen className="hidden h-5 w-5 shrink-0 text-brand-600 sm:block" />
            <h2 className="truncate text-[15px] font-bold text-slate-800">
              {activeId ? activeTitle : 'Mulai belajar hal baru'}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className="text-xs font-semibold text-slate-400">
              Gaya
            </label>
            <select
              value={settings.languageStyle}
              onChange={(e) =>
                changeSettings({
                  languageStyle: e.target
                    .value as ChatSettings['languageStyle'],
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none transition-colors focus:border-brand-400"
            >
              {STYLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <label className="ml-1 text-xs font-semibold text-slate-400">
              Jenjang
            </label>
            <select
              value={settings.eduLevel}
              onChange={(e) =>
                changeSettings({
                  eduLevel: e.target.value as ChatSettings['eduLevel'],
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none transition-colors focus:border-brand-400"
            >
              {LEVEL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Banner error */}
        {error && (
          <div className="mx-6 mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Area pesan */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <EmptyState onSuggestion={sendMessage} />
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="px-6 pb-5 pt-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg shadow-slate-200/60 focus-within:border-brand-300"
          >
            <textarea
              ref={textareaRef}
              value={input}
              rows={1}
              placeholder="Tanyakan apa saja... (Enter untuk kirim, Shift+Enter baris baru)"
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              className="max-h-40 flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] text-slate-800 outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              title="Kirim"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-md shadow-brand-500/30 transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:shadow-none"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Cendekia bisa saja keliru — selalu periksa kembali informasi
            penting. 🎓
          </p>
        </div>
      </main>
    </div>
  );
}
