import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Send, Sparkles, X, Loader2 } from 'lucide-react';

interface StylistMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

interface StylistDrawerProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Hola, quiero algo lila para el gym',
  '¿Cuánto salen los conjuntos y qué talles tienen?',
  'Hacen envíos a Ciudad del Este?',
];

export function StylistDrawer({ open, onClose }: StylistDrawerProps) {
  const [messages, setMessages] = useState<StylistMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '¡Hola! Soy Luna Rosa AI Stylist 🌙💗 Contame qué estilo, color o talle estás buscando para entrenar y te recomiendo el look ideal.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError('');
    const userMsg: StylistMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/tienda_chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: trimmed }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'No se pudo obtener respuesta de la AI Stylist.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.respuesta,
        },
      ]);
    } catch {
      setError('Error de conexión con el servidor de Luna Rosa AI.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="AI Stylist">
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar AI Stylist"
        className="fixed inset-0 bg-[#1f191c]/40 backdrop-blur-[2px] transition-opacity"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#faf8f6] border-l border-[#e6dde1]">
        <div className="flex items-center justify-between border-b border-[#e6dde1] px-6 py-5 bg-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#b84a6e]" />
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-semibold leading-none text-[#1f191c]">
                AI Stylist
              </h2>
              <p className="mt-1 text-xs text-[#6e5f65]">Asesoría de estilo y talles · Paraguay</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-[#6e5f65] hover:bg-[#f3eeea] hover:text-[#1f191c] transition-colors"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1f191c] text-white'
                    : 'bg-white border border-[#e6dde1] text-[#1f191c]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-lg bg-white border border-[#e6dde1] px-4 py-3 text-xs text-[#6e5f65]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#b84a6e]" />
                <span>Pensando tu look...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#dc2626]/30 bg-[#fef2f2] px-4 py-3 text-xs text-[#b91c1c]">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[#e6dde1] bg-white px-5 py-4 space-y-3">
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="rounded-md border border-[#e6dde1] bg-[#faf8f6] px-2.5 py-1.5 text-xs text-[#1f191c] hover:border-[#b84a6e] hover:text-[#b84a6e] transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Preguntá por colores, talles o envíos..."
              disabled={loading}
              className="flex-1 rounded-lg border border-[#e6dde1] bg-[#faf8f6] px-3.5 py-2.5 text-sm text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#b84a6e] text-white hover:bg-[#9f3c5d] disabled:opacity-50 transition-colors"
              aria-label="Enviar mensaje"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
