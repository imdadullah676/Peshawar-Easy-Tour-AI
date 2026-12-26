import React, { useState } from 'react';
import { MessageSquare, Send, Wrench, X } from 'lucide-react';
import type { Language, ToolExecutionLog, TripRequest } from '../../shared/types.ts';
import { getText } from '../i18n.ts';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  tools?: ToolExecutionLog[];
}

export function AgentChatDrawer({
  open,
  onClose,
  lang,
  tripContext,
  onNewToolLogs,
}: {
  open: boolean;
  onClose: () => void;
  lang: Language;
  tripContext: TripRequest;
  onNewToolLogs: (logs: ToolExecutionLog[]) => void;
}) {
  const t = getText(lang);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'ur'
          ? 'السلام علیکم! میں پشاور ایزی ٹور اے آئی ہوں۔ مجھ سے پشاور کے مقامات، فیملی کھانوں، بزرگوں کی سہولت، آفرز یا بارش میں انڈور آپشنز کے بارے میں پوچھیں۔'
          : 'Hello! I am Peshawar EasyTour AI. Ask me about Peshawar attractions, family dining, elderly accessibility, mock offers, or indoor rainy-day plans.',
    },
  ]);

  if (!open) return null;

  const suggestions =
    lang === 'ur'
      ? [
          'بارش میں بچوں اور بزرگوں کے لیے انڈور جگہیں بتائیں',
          'PKR 2000 میں فیملی دوپہر کے کھانے کے لیے کہاں جائیں؟',
          'پشاور میوزیم کے اوقات اور آفرز کیا ہیں؟',
        ]
      : [
          'Indoor rain-safe stops for kids and seniors?',
          'Best family dining under PKR 2,500?',
          'Are there mock offers at Peshawar Museum?',
        ];

  const handleSend = async (promptText?: string) => {
    const clean = (promptText ?? input).trim();
    if (!clean || loading) return;
    setInput('');
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const resp = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: clean, language: lang, tripContext }),
      });
      const data = await resp.json() as { reply?: string; error?: string; toolLogs?: ToolExecutionLog[] };
      if (!resp.ok) {
        throw new Error(data.error ?? 'Failed to reach AI agent.');
      }
      if (data.toolLogs && data.toolLogs.length > 0) {
        onNewToolLogs(data.toolLogs);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply ?? '',
          tools: data.toolLogs,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: err instanceof Error ? err.message : 'Unable to reach Gemini API.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F2744]/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F4] h-full shadow-2xl border-s border-[#E5DEC9] flex flex-col">
        <div className="px-5 py-4 bg-[#0F2744] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <MessageSquare className="h-4 w-4 text-[#E6C26E]" />
            <span>{t.actions.askAgent}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                m.role === 'user'
                  ? 'bg-[#065F46] text-white ms-8'
                  : m.role === 'error'
                    ? 'bg-rose-50 text-rose-800 border border-rose-200 me-6'
                    : 'bg-white text-[#0F2744] border border-[#E5DEC9] me-6'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.tools && m.tools.length > 0 && (
                <div className="mt-2 pt-2 border-t border-[#EFEAE0] text-[11px] text-[#0F766E] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono">
                  <Wrench className="h-3 w-3 shrink-0" />
                  <span>{m.tools.map((tool) => tool.toolName).join(' · ')}</span>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="bg-white border border-[#E5DEC9] text-slate-600 rounded-2xl px-4 py-3 text-xs me-8">
              {lang === 'ur' ? 'ٹولز چلائے جا رہے ہیں...' : 'Running agent tools...'}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E5DEC9] bg-white/80 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSend(s)}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#F2EDE3] hover:bg-[#E7E0D1] text-[#0F2744] transition-colors cursor-pointer text-start"
            >
              {s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#E5DEC9] bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'ur' ? 'پشاور کے بارے میں پوچھیں...' : 'Ask about Peshawar...'}
            className="flex-1 rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#044735] text-white disabled:opacity-50 cursor-pointer flex items-center justify-center transition-colors"
            aria-label={t.actions.send}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
