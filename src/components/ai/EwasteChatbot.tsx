import React, { useState } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { aiService } from '../../services/aiService';
import { cn } from '../../utils/cn';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  suggestedRoute?: { label: string; to: string };
}

const QUICK_PROMPTS = [
  'What e-waste categories are accepted?',
  'How do I erase data safely before recycling?',
  'How does pickup scheduling work?',
  'How do businesses submit bulk e-waste?',
];

export const EwasteChatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hi! I am the EcoExchange AI Assistant (Mock Mode — Gemini-ready). Ask me about e-waste categories, safe disposal, data protection, pickups, or platform navigation.',
      suggestedRoute: { label: 'Open AI & Smart Tools', to: '/ai-tools' },
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await aiService.askEwasteChatbot(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: reply.answer,
          suggestedRoute: reply.suggestedRoute,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[480px] w-[360px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#14532D] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#22C55E] text-[#14532D]">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">EcoExchange AI Assistant</p>
                <p className="text-[10px] text-emerald-200">
                  {aiService.isLiveAiConfigured()
                    ? 'Gemini API Connected'
                    : 'Mock Assistant • Gemini Adapter Ready'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close E-Waste Chatbot"
              className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-3.5 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed',
                  msg.sender === 'user'
                    ? 'ml-auto bg-[#14532D] text-white'
                    : 'border border-[#E2E8F0] bg-white text-[#1E293B]'
                )}
              >
                <p>{msg.text}</p>
                {msg.suggestedRoute && (
                  <Link
                    to={msg.suggestedRoute.to}
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[#16A34A] hover:underline"
                  >
                    <Sparkles className="h-3 w-3" />
                    {msg.suggestedRoute.label} &rarr;
                  </Link>
                )}
              </div>
            ))}
            {loading && (
              <div className="w-fit rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#64748B]">
                Thinking...
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#E2E8F0] bg-white px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-medium text-[#14532D] hover:border-[#16A34A] hover:bg-[#F0FDF4]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about e-waste, data safety, pickups..."
              className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#1E293B] focus:border-[#16A34A] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white hover:bg-[#166534]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open EcoExchange AI Chatbot"
          className="flex items-center gap-2 rounded-full bg-[#14532D] px-4 py-3 text-xs font-bold text-white shadow-xl transition-transform hover:scale-105 hover:bg-[#166534]"
        >
          <MessageSquare className="h-4.5 w-4.5 text-[#22C55E]" />
          <span>Ask E-Waste AI</span>
        </button>
      )}
    </div>
  );
};
