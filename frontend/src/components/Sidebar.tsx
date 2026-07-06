import { useLocation, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  MessagesSquare,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { authClient } from '../auth';
import { useTheme } from '../theme';
import type { ConversationSummary } from '../types';

interface SidebarProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDeleteConversation: (id: string) => void;
}

export default function Sidebar({
  conversations,
  activeId,
  collapsed,
  onToggleCollapse,
  onNewChat,
  onSelect,
  onDeleteConversation,
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session } = authClient.useSession();
  const { theme, toggle } = useTheme();

  const navItems = [
    { path: '/', label: 'Chat', icon: MessagesSquare },
    { path: '/notebook', label: 'Notebook RAG', icon: NotebookPen },
    { path: '/learning', label: 'Learning Manager', icon: LayoutDashboard },
  ];

  return (
    <aside
      className={`flex h-full shrink-0 flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-brand-950 text-slate-200 transition-[width] duration-200 ${
        collapsed ? 'w-[74px]' : 'w-[300px]'
      }`}
    >
      {/* Logo + tombol collapse */}
      <div
        className={`flex items-center gap-3 pt-6 ${
          collapsed ? 'flex-col px-3 pb-3' : 'px-5 pb-4'
        }`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-cyan-400 shadow-lg shadow-brand-500/40">
          <GraduationCap className="h-6 w-6 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold tracking-tight text-white">
              Cendekia AI
            </p>
            <p className="truncate text-[11px] font-medium text-slate-400">
              Sahabat Belajar Cerdas
            </p>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-5 w-5" />
          ) : (
            <PanelLeftClose className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Navigasi utama */}
      <nav className={`space-y-1 pb-3 ${collapsed ? 'px-2.5' : 'px-4'}`}>
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              title={collapsed ? item.label : undefined}
              className={`flex w-full items-center rounded-xl text-[13px] font-semibold transition-colors ${
                collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
              } ${
                active ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && item.label}
            </button>
          );
        })}
      </nav>

      {/* Tombol chat baru */}
      <div className={collapsed ? 'px-2.5' : 'px-4'}>
        <button
          onClick={onNewChat}
          title={collapsed ? 'Percakapan Baru' : undefined}
          className={`flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-blue-500 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition-all hover:brightness-110 active:scale-[0.98] ${
            collapsed ? 'p-2.5' : 'py-2.5'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && 'Percakapan Baru'}
        </button>
      </div>

      {/* Riwayat percakapan (disembunyikan saat collapse) */}
      {collapsed ? (
        <div className="flex-1" />
      ) : (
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
      )}

      {/* Toggle tema */}
      <div className={`pb-1 ${collapsed ? 'px-2.5' : 'px-4'}`}>
        <button
          onClick={toggle}
          title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
          className={`flex w-full items-center rounded-xl text-[13px] font-semibold text-slate-300 transition-colors hover:bg-white/5 ${
            collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" />
          )}
          {!collapsed && (theme === 'dark' ? 'Mode Terang' : 'Mode Gelap')}
        </button>
      </div>

      {/* Akun */}
      <div className="border-t border-white/10 px-3 py-3">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              onClick={() => navigate('/profile')}
              title={`${session?.user.name ?? 'Profil'} — buka profil`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-cyan-400 text-sm font-extrabold text-white"
            >
              {(session?.user.name ?? 'S').charAt(0).toUpperCase()}
            </button>
            <button
              onClick={() => authClient.signOut()}
              title="Keluar"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/profile')}
              title="Buka Profil Saya (data diri & jenjang)"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 text-left transition-colors hover:bg-white/5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-cyan-400 text-sm font-extrabold text-white">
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
            </button>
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
        )}
      </div>

      {!collapsed && (
        <p className="px-5 pb-3 text-center text-[10px] text-slate-500">
          Powered by Gemini AI
        </p>
      )}
    </aside>
  );
}
