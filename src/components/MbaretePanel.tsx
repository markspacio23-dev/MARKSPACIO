import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Brain, Plus, Search } from 'lucide-react';

type Domain = 'tienda' | 'crm';

interface MbareteRule {
  id: string;
  dominio: Domain;
  tokens: string[];
  etiqueta: string;
  respuesta: string;
  origen: 'base' | 'feedback';
}

interface QueryResult {
  status: 'MATCH' | 'EMPATE' | 'FALLBACK';
  dominio: Domain;
  tokens: string[];
  etiqueta: string | null;
  respuesta: string;
  candidatos: string[];
  score: number;
}

interface MbaretePanelProps {
  onToast: (msg: string) => void;
}

const SAMPLE_QUERIES: { label: string; dominio: Domain; text: string }[] = [
  { label: 'conjunto celeste', dominio: 'tienda', text: 'conjunto celeste' },
  { label: 'celeste conjunto', dominio: 'tienda', text: 'celeste conjunto' },
  { label: 'descuento (tienda)', dominio: 'tienda', text: 'descuento' },
  { label: 'descuento (crm)', dominio: 'crm', text: 'descuento' },
  { label: 'talle (empate)', dominio: 'tienda', text: 'talle' },
  { label: 'abuela (fallback)', dominio: 'tienda', text: 'abuela' },
  { label: 'uva', dominio: 'tienda', text: 'uva' },
  { label: 'uva yoga', dominio: 'tienda', text: 'uva yoga' },
];

const STATUS_STYLE: Record<QueryResult['status'], string> = {
  MATCH: 'text-[#16a34a]',
  EMPATE: 'text-[#d97706]',
  FALLBACK: 'text-[#6e5f65]',
};

export function MbaretePanel({ onToast }: MbaretePanelProps) {
  const [rules, setRules] = useState<MbareteRule[]>([]);
  const [queryText, setQueryText] = useState('conjunto celeste');
  const [queryDomain, setQueryDomain] = useState<Domain>('tienda');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState('');

  const [fbFrase, setFbFrase] = useState('uva');
  const [fbEtiqueta, setFbEtiqueta] = useState('Lila');
  const [fbDomain, setFbDomain] = useState<Domain>('tienda');
  const [fbError, setFbError] = useState('');

  const loadRules = useCallback(async () => {
    try {
      const resp = await fetch('/api/mbarete/state');
      if (!resp.ok) return;
      const json = await resp.json();
      setRules(json.rules ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  async function runQuery(text: string, dominio: Domain) {
    setQueryError('');
    try {
      const resp = await fetch('/api/mbarete/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: text, dominio }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setQueryError(json.error || 'Error al consultar el motor.');
        return;
      }
      setResult(json);
    } catch {
      setQueryError('Error de conexión con Mbarete AI V3.');
    }
  }

  function handleQuerySubmit(e: FormEvent) {
    e.preventDefault();
    void runQuery(queryText, queryDomain);
  }

  async function handleFeedbackSubmit(e: FormEvent) {
    e.preventDefault();
    setFbError('');
    try {
      const resp = await fetch('/api/mbarete/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frase: fbFrase,
          etiqueta: fbEtiqueta,
          dominio: fbDomain,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setFbError(json.error || 'No se pudo registrar el feedback.');
        return;
      }
      onToast(`Aprendido: ${fbFrase} → ${fbEtiqueta}`);
      await loadRules();
      if (queryText.trim()) {
        void runQuery(queryText, queryDomain);
      }
    } catch {
      setFbError('Error de conexión al guardar feedback.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#1f191c]">Mbarete AI V3</h2>
        <p className="text-xs text-[#6e5f65] mt-0.5">
          Enrutamiento determinista por dominio, detección de empates, fallback honesto y aprendizaje por feedback.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Query tester */}
        <div className="rounded-lg border border-[#e6dde1] bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1f191c]">
            <Search className="h-4 w-4 text-[#b84a6e]" />
            Probar consulta
          </div>

          <form onSubmit={handleQuerySubmit} className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex rounded-md bg-[#f3eeea] p-1">
                {(['tienda', 'crm'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setQueryDomain(d)}
                    className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                      queryDomain === d ? 'bg-white text-[#1f191c] shadow-sm' : 'text-[#6e5f65]'
                    }`}
                  >
                    {d === 'tienda' ? 'Tienda' : 'CRM'}
                  </button>
                ))}
              </div>
              <input
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Ej. conjunto celeste, talle, uva..."
                className="flex-1 rounded-md border border-[#e6dde1] bg-[#faf8f6] px-3 py-2 text-sm text-[#1f191c] focus:border-[#b84a6e] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-[#1f191c] px-4 py-2 text-xs font-medium text-white hover:bg-[#b84a6e] transition-colors whitespace-nowrap"
              >
                Evaluar
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_QUERIES.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  setQueryText(q.text);
                  setQueryDomain(q.dominio);
                  void runQuery(q.text, q.dominio);
                }}
                className="rounded-md border border-[#e6dde1] bg-[#faf8f6] px-2.5 py-1 text-xs text-[#6e5f65] hover:border-[#b84a6e] hover:text-[#1f191c] transition-colors"
              >
                {q.label}
              </button>
            ))}
          </div>

          {queryError && <p className="text-xs text-[#dc2626]">{queryError}</p>}

          {result && (
            <div className="border-t border-[#e6dde1] pt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between text-xs text-[#6e5f65]">
                <span>
                  Resultado:{' '}
                  <strong className={`font-[var(--font-mono)] ${STATUS_STYLE[result.status]}`}>
                    {result.status}
                  </strong>
                </span>
                <span className="font-[var(--font-mono)]">
                  dominio: {result.dominio} · score: {result.score}
                </span>
              </div>
              <p className="text-xs text-[#6e5f65]">
                Tokens limpios:{' '}
                <span className="font-[var(--font-mono)] text-[#1f191c]">
                  [{result.tokens.join(', ')}]
                </span>
              </p>
              {result.candidatos.length > 1 && (
                <p className="text-xs text-[#d97706]">
                  Candidatos empatados: {result.candidatos.join(' · ')}
                </p>
              )}
              <p className="rounded-md bg-[#faf8f6] border border-[#e6dde1] px-3.5 py-2.5 text-sm text-[#1f191c]">
                {result.etiqueta ? `${result.etiqueta} — ` : ''}
                {result.respuesta}
              </p>
            </div>
          )}
        </div>

        {/* Feedback trainer */}
        <div className="rounded-lg border border-[#e6dde1] bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1f191c]">
            <Brain className="h-4 w-4 text-[#b84a6e]" />
            Registrar feedback
          </div>

          <form onSubmit={handleFeedbackSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[#6e5f65]">Frase o palabra clave</span>
                <input
                  required
                  value={fbFrase}
                  onChange={(e) => setFbFrase(e.target.value)}
                  placeholder="Ej. uva"
                  className="mt-1 w-full rounded-md border border-[#e6dde1] bg-[#faf8f6] px-3 py-2 text-sm text-[#1f191c] focus:border-[#b84a6e] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#6e5f65]">Etiqueta destino</span>
                <input
                  required
                  value={fbEtiqueta}
                  onChange={(e) => setFbEtiqueta(e.target.value)}
                  placeholder="Ej. Lila"
                  className="mt-1 w-full rounded-md border border-[#e6dde1] bg-[#faf8f6] px-3 py-2 text-sm text-[#1f191c] focus:border-[#b84a6e] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex rounded-md bg-[#f3eeea] p-1">
                {(['tienda', 'crm'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setFbDomain(d)}
                    className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                      fbDomain === d ? 'bg-white text-[#1f191c] shadow-sm' : 'text-[#6e5f65]'
                    }`}
                  >
                    {d === 'tienda' ? 'Tienda' : 'CRM'}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#b84a6e] px-4 py-2 text-xs font-medium text-white hover:bg-[#9f3c5d] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Enseñar
              </button>
            </div>
          </form>

          {fbError && <p className="text-xs text-[#dc2626]">{fbError}</p>}

          <p className="text-xs text-[#6e5f65]">
            Los duplicados en el mismo dominio son rechazados. Las stopwords se descartan antes de guardar.
          </p>
        </div>
      </div>

      {/* Rules table */}
      <div className="rounded-lg border border-[#e6dde1] bg-white overflow-x-auto">
        <div className="border-b border-[#e6dde1] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1f191c]">Memoria activa</h3>
          <span className="text-xs text-[#6e5f65] tabular-nums">{rules.length} reglas</span>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e6dde1] bg-[#faf8f6] text-xs text-[#6e5f65]">
            <tr>
              <th className="px-5 py-2.5 font-medium">Dominio</th>
              <th className="px-5 py-2.5 font-medium">Tokens</th>
              <th className="px-5 py-2.5 font-medium">Etiqueta</th>
              <th className="px-5 py-2.5 font-medium">Origen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6dde1]">
            {rules.map((r) => (
              <tr key={r.id} className="hover:bg-[#faf8f6]">
                <td className="px-5 py-2.5 text-xs font-medium text-[#1f191c]">{r.dominio}</td>
                <td className="px-5 py-2.5 font-[var(--font-mono)] text-xs text-[#6e5f65]">
                  {r.tokens.join(', ')}
                </td>
                <td className="px-5 py-2.5 text-xs text-[#1f191c]">{r.etiqueta}</td>
                <td className="px-5 py-2.5 text-xs text-[#6e5f65]">
                  {r.origen === 'feedback' ? 'Feedback' : 'Base'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
