import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  MessagesSquare,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { authClient } from '../auth';
import type { ConversationSummary, KnowledgeDocument } from '../types';

interface SidebarProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  documents: KnowledgeDocument[];
  uploading: boolean;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onUpload: (file: File) => void;
  onDeleteDocument: (id: string) => void;
}

const STATUS_DOT: Record<KnowledgeDocument['status'], string> = {
  ready: 'bg-emerald-400',
  processing: 'bg-amber-400',
  failed: 'bg-rose-400',
};

export default function Sidebar({
  conversations,
  activeId,
  documents,
  uploading,
  onNewChat,
  onSelect,
  onDeleteConversation,
  onUpload,
  onDeleteDocument,
}: SidebarProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session } = authClient.useSession();

  const navItems = [
    { path: '/', label: 'Chat', icon: MessagesSquare },
    { path: '/learning', label: 'Learning Manager', icon: LayoutDashboard },
  ];

  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-brand-950 text-slate-200">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-fuchsia-500 shadow-lg shadow-brand-500/40">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-lg font-extrabold tracking-tight text-white">
            Cendekia AI
          </p>
          <p className="text-[11px] font-medium text-slate-400">
            Sahabat Belajar Cerdas
          </p>
        </div>
      </div>

      {/* Navigasi utama */}
      <nav className="space-y-1 px-4 pb-3">
        {navItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
              location.pathname === item.path
                ? 'bg-white/10 text-white'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </nav>

      {/* Tombol chat baru */}
      <div className="px-4">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition-all hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Percakapan Baru
        </button>
      </div>

      {/* Riwayat percakapan */}
      <div className="dark-scroll mt-4 flex-1 overflow-y-auto px-3">
        <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Riwayat
        </p>
        {conversations.length === 0 && (
          <p className="px-2 text-[13px] text-slate-500">
            Belum ada percakapan.
          </p>
        )}
        <ul className="space-y-1">
          {conversations.map((conv) => (
            <li key={conv.id} className="group relative">
              <button
                onClick={() => onSelect(conv.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 pr-9 text-left text-[13px] transition-colors ${
                  conv.id === activeId
                    ? 'bg-white/10 font-semibold text-white'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{conv.title}</span>
              </button>
              <button
                onClick={() => onDeleteConversation(conv.id)}
                title="Hapus percakapan"
                className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-rose-400 group-hover:block"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Basis pengetahuan (RAG) */}
      <div className="border-t border-white/10 px-3 py-3">
        <div className="flex items-center justify-between px-2 pb-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Basis Pengetahuan
          </p>
          <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold text-brand-300">
            RAG
          </span>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = '';
          }}
        />
        <button
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-2.5 text-[13px] font-semibold text-slate-300 transition-colors hover:border-brand-400 hover:text-brand-300 disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses embedding...
            </>
          ) : (
            <>
              <UploadCloud className="h-4 w-4" />
              Unggah Materi (.pdf .txt .md)
            </>
          )}
        </button>

        <ul className="dark-scroll mt-2 max-h-28 space-y-1 overflow-y-auto">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-slate-300 hover:bg-white/5"
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[doc.status]}`}
              />
              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="flex-1 truncate" title={doc.filename}>
                {doc.title}
              </span>
              <span className="shrink-0 text-[10px] text-slate-500">
                {doc.chunkCount} chunk
              </span>
              <button
                onClick={() => onDeleteDocument(doc.id)}
                title="Hapus dokumen"
                className="hidden shrink-0 rounded p-0.5 text-slate-400 hover:text-rose-400 group-hover:block"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Akun */}
      <div className="border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-sm font-extrabold text-white">
            {(session?.user.name ?? 'S').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-white">
              {session?.user.name ?? 'Pengguna'}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {session?.user.email}
            </p>
          </div>
          <button
            onClick={() => navigate('/setup-key')}
            title="Atur Gemini API Key"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-300"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            onClick={() => authClient.signOut()}
            title="Keluar"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="px-5 pb-3 text-center text-[10px] text-slate-500">
        Powered by Gemini AI
      </p>
    </aside>
  );
}
