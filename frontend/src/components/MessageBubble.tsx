import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookmarkPlus,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Sparkles,
} from 'lucide-react';
import type { Message } from '../types';
import TypingIndicator from './TypingIndicator';

export default function MessageBubble({
  message,
  onSaveToMaterial,
}: {
  message: Message;
  onSaveToMaterial?: (content: string) => void;
}) {
  if (message.role === 'user') {
    return (
      <div className="flex animate-fade-in-up justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-gradient-to-br from-brand-600 to-blue-600 px-5 py-3.5 text-[15px] leading-relaxed text-white shadow-lg shadow-brand-600/20 sm:max-w-[75%]">
          {message.attachments && message.attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {message.attachments.map((attachment, i) => (
                <span
                  key={i}
                  className="inline-flex max-w-[240px] items-center gap-1.5 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-semibold"
                >
                  {attachment.mimeType.startsWith('image/') ? (
                    <ImageIcon className="h-3 w-3 shrink-0" />
                  ) : attachment.mimeType === 'application/pdf' ? (
                    <FileText className="h-3 w-3 shrink-0" />
                  ) : (
                    <Paperclip className="h-3 w-3 shrink-0" />
                  )}
                  <span className="truncate">{attachment.name}</span>
                </span>
              ))}
            </div>
          )}
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  const canSave =
    !!onSaveToMaterial && !message.streaming && message.content.length > 0;

  return (
    <div className="flex animate-fade-in-up items-start gap-3">
      <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-blue-600 shadow-md shadow-brand-500/30">
        <Sparkles className="h-5 w-5 text-white" />
      </div>
      <div className="max-w-[85%] flex-1 sm:max-w-[80%]">
        <div className="rounded-3xl rounded-tl-lg border border-slate-200/80 bg-white dark:bg-slate-900 px-5 py-4 shadow-sm">
          {message.content ? (
            <div className="prose prose-sm max-w-none prose-slate dark:prose-invert sm:prose-base prose-headings:font-bold prose-a:text-brand-600 prose-pre:rounded-xl prose-pre:bg-slate-900">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <TypingIndicator />
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
          {message.sources && message.sources.length > 0 && (
            <>
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                Sumber:
              </span>
              {message.sources.map((source, i) => (
                <span
                  key={i}
                  title={source.snippet.slice(0, 300)}
                  className="inline-flex cursor-help items-center gap-1 rounded-full border border-brand-200 dark:border-brand-500/30 bg-brand-50 dark:bg-brand-500/15 px-2.5 py-1 text-xs font-medium text-brand-700 dark:text-brand-300"
                >
                  <FileText className="h-3 w-3" />
                  {source.documentTitle}
                  <span className="text-brand-400">
                    {Math.round(source.similarity * 100)}%
                  </span>
                </span>
              ))}
            </>
          )}
          {canSave && (
            <button
              onClick={() => onSaveToMaterial(message.content)}
              title="Simpan jawaban ini sebagai materi di Learning Manager"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <BookmarkPlus className="h-3 w-3" />
              Simpan ke Materi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
