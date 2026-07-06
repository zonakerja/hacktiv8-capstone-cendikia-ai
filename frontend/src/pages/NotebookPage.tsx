import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  FileText,
  Loader2,
  MessageSquare,
  NotebookPen,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { api, streamChat } from '../api';
import type {
  ConversationSummary,
  KnowledgeDocument,
  Message,
} from '../types';
import MessageBubble from '../components/MessageBubble';
import SaveToMaterialModal from '../components/SaveToMaterialModal';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_DOT: Record<KnowledgeDocument['status'], string> = {
  ready: 'bg-emerald-400',
  processing: 'bg-amber-400',
  failed: 'bg-rose-400',
};

export default function NotebookPage() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveContent, setSaveContent] = useState<string | null>(null);
  const [pendingDeleteDoc, setPendingDeleteDoc] =
    useState<KnowledgeDocument | null>(null);
  const [pendingDeleteConv, setPendingDeleteConv] =
    useState<ConversationSummary | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const refreshDocuments = useCallback(async () => {
    try {
      setDocuments(await api.listDocuments());
    } catch {
      setDocuments([]);
    }
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.listConversations('notebook'));
    } catch {
      setConversations([]);
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
    refreshConversations();
  }, [refreshDocuments, refreshConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const showError = (message: string) => {
    setError(message);
    window.setTimeout(() => setError(null), 6000);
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

  const confirmDeleteDocument = async () => {
    if (!pendingDeleteDoc) return;
    await api.deleteDocument(pendingDeleteDoc.id);
    setPendingDeleteDoc(null);
    refreshDocuments();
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
    } catch (e) {
      showError((e as Error).message);
    }
  };

  const newConversation = () => {
    setActiveId(null);
    setMessages([]);
  };

  const confirmDeleteConversation = async () => {
    if (!pendingDeleteConv) return;
    await api.deleteConversation(pendingDeleteConv.id);
    if (pendingDeleteConv.id === activeId) newConversation();
    setPendingDeleteConv(null);
    refreshConversations();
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
        const created = await api.createConversation({ mode: 'notebook' });
        conversationId = created.id;
        setActiveId(conversationId);
      }

      setMessages((prev) => [
        ...prev,
        { id: `local-user-${Date.now()}`, role: 'user', content: trimmed },
        {
          id: `local-assistant-${Date.now()}`,
          role: 'assistant',
          content: '',
          streaming: true,
        },
      ]);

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
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-100 dark:bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Chat
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 shadow-md shadow-brand-500/30">
              <NotebookPen className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                Notebook RAG
              </h1>
              <p className="-mt-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Tanya jawab yang menjawab hanya dari sumber dokumenmu
              </p>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-3 flex w-full max-w-7xl items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-5 overflow-hidden px-4 py-5 sm:px-6">
        {/* Panel sumber + riwayat */}
        <aside className="hidden w-[300px] shrink-0 flex-col gap-4 overflow-y-auto md:flex">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center justify-between pb-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Sumber
              </p>
              <span className="rounded-full bg-brand-100 dark:bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:text-brand-300">
                {documents.length} dokumen
              </span>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadDocument(file);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-[13px] font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:border-brand-400 hover:text-brand-600 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses embedding...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  Tambah Sumber (.pdf .txt .md)
                </>
              )}
            </button>
            <ul className="mt-2 space-y-1">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="group flex items-center gap-2 rounded-lg px-2 py-2 text-[12px] text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[doc.status]}`}
                  />
                  <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  <span className="flex-1 truncate" title={doc.filename}>
                    {doc.title}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                    {doc.chunkCount} chunk
                  </span>
                  <button
                    onClick={() => setPendingDeleteDoc(doc)}
                    title="Hapus sumber"
                    className="hidden shrink-0 rounded p-0.5 text-slate-400 dark:text-slate-500 hover:text-rose-500 group-hover:block"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
              Jawaban Notebook bisa disimpan ke Learning Manager lewat tombol{' '}
              <span className="font-semibold">Simpan ke Materi</span> di bawah
              tiap jawaban.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center justify-between pb-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Riwayat Notebook
              </p>
              <button
                onClick={newConversation}
                title="Percakapan notebook baru"
                className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {conversations.length === 0 && (
              <p className="text-[12px] text-slate-400 dark:text-slate-500">
                Belum ada percakapan.
              </p>
            )}
            <ul className="space-y-1">
              {conversations.map((conv) => (
                <li key={conv.id} className="group relative">
                  <button
                    onClick={() => selectConversation(conv.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 pr-8 text-left text-[12px] transition-colors ${
                      conv.id === activeId
                        ? 'bg-brand-50 dark:bg-brand-500/15 font-semibold text-brand-700 dark:text-brand-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                    <span className="truncate">{conv.title}</span>
                  </button>
                  <button
                    onClick={() => setPendingDeleteConv(conv)}
                    className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded p-1 text-slate-400 dark:text-slate-500 hover:text-rose-500 group-hover:block"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        {/* Area chat */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex-1 overflow-y-auto">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-cyan-400 shadow-xl shadow-brand-500/30">
                  <NotebookPen className="h-8 w-8 text-white" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  Tanya apa saja tentang sumbermu
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {documents.length === 0
                    ? 'Mulai dengan menambahkan dokumen (.pdf, .txt, .md) di panel Sumber. Aku akan menjawab hanya berdasarkan isinya — lengkap dengan kutipan sumber.'
                    : 'Aku menjawab hanya berdasarkan dokumen di panel Sumber — minta ringkasan, perbandingan antar sumber, atau kuis dari isinya.'}
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onSaveToMaterial={setSaveContent}
                  />
                ))}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 focus-within:border-brand-300"
            >
              <textarea
                value={input}
                rows={1}
                placeholder="Tanyakan sesuatu dari sumber dokumenmu..."
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                className="max-h-36 flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                title="Kirim"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-blue-600 text-white shadow-md shadow-brand-500/30 transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:shadow-none"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </div>
        </main>
      </div>

      {saveContent && (
        <SaveToMaterialModal
          content={saveContent}
          source="notebook"
          onClose={() => setSaveContent(null)}
        />
      )}

      {pendingDeleteDoc && (
        <ConfirmDialog
          title="Hapus sumber?"
          description={
            <>
              Sumber <strong>"{pendingDeleteDoc.title}"</strong> beserta
              seluruh embedding-nya akan dihapus dari basis pengetahuan
              Notebook.
            </>
          }
          onCancel={() => setPendingDeleteDoc(null)}
          onConfirm={confirmDeleteDocument}
        />
      )}

      {pendingDeleteConv && (
        <ConfirmDialog
          title="Hapus percakapan?"
          description={
            <>
              Percakapan <strong>"{pendingDeleteConv.title}"</strong> beserta
              seluruh isi pesannya akan dihapus permanen.
            </>
          }
          onCancel={() => setPendingDeleteConv(null)}
          onConfirm={confirmDeleteConversation}
        />
      )}
    </div>
  );
}
