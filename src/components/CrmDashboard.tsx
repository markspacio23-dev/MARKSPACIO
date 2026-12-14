import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Package,
  Store,
  RefreshCw,
  Wand2,
  Send,
  Search,
  Loader2,
  Brain,
} from 'lucide-react';
import type { Client, ClientStage, Conversation, CrmState, Order, OrderStatus } from '../types';
import { formatGs } from '../utils/format';
import { MbaretePanel } from './MbaretePanel';

type CrmSection = 'resumen' | 'conversaciones' | 'clientas' | 'pedidos' | 'mbarete';

interface CrmDashboardProps {
  onNavigateStore: () => void;
  onToast: (message: string) => void;
}

const STAGE_OPTIONS: ClientStage[] = ['Lead', 'Interesada', 'Cliente Frecuente', 'Recuperar'];
const ORDER_STATUS_OPTIONS: OrderStatus[] = ['Pendiente', 'Confirmado', 'Enviado', 'Entregado'];

const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  Pendiente: 'text-[#d97706]',
  Confirmado: 'text-[#2563eb]',
  Enviado: 'text-[#7e68a8]',
  Entregado: 'text-[#16a34a]',
};

const STAGE_COLOR: Record<ClientStage, string> = {
  Lead: 'text-[#6e5f65]',
  Interesada: 'text-[#b84a6e]',
  'Cliente Frecuente': 'text-[#16a34a]',
  Recuperar: 'text-[#d97706]',
};

export function CrmDashboard({ onNavigateStore, onToast }: CrmDashboardProps) {
  const [section, setSection] = useState<CrmSection>('conversaciones');
  const [data, setData] = useState<CrmState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeConvId, setActiveConvId] = useState<string>('conv-nati');
  const [draft, setDraft] = useState('');
  const [suggesting, setSuggesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [aiError, setAiError] = useState('');

  const [clientSearch, setClientSearch] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const fetchState = useCallback(async () => {
    setError('');
    try {
      const resp = await fetch('/api/crm/state');
      if (!resp.ok) throw new Error('No se pudo cargar el CRM');
      const json: CrmState = await resp.json();
      setData(json);
      if (json.conversations.length > 0) {
        setActiveConvId((prev) =>
          json.conversations.some((c) => c.id === prev) ? prev : json.conversations[0].id
        );
      }
    } catch {
      setError('Error al cargar los datos del CRM.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const clients = data?.clients ?? [];
  const conversations = data?.conversations ?? [];
  const orders = data?.orders ?? [];

  const getClient = (id: string): Client | undefined => clients.find((c) => c.id === id);
  const activeConv: Conversation | undefined =
    conversations.find((c) => c.id === activeConvId) ?? conversations[0];
  const activeClient = activeConv ? getClient(activeConv.clienta) : undefined;

  const totalVentas = orders.reduce((acc, o) => acc + o.total, 0);
  const pedidosActivos = orders.filter((o) => o.estado !== 'Entregado').length;
  const totalNoLeidos = conversations.reduce((acc, c) => acc + c.noLeidos, 0);

  async function selectConversation(convId: string) {
    setActiveConvId(convId);
    setAiError('');
    setDraft('');
    const conv = conversations.find((c) => c.id === convId);
    if (conv && conv.noLeidos > 0) {
      try {
        await fetch(`/api/crm/conversations/${convId}/read`, { method: 'POST' });
        setData((prev) =>
          prev
            ? {
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === convId ? { ...c, noLeidos: 0 } : c
                ),
              }
            : prev
        );
      } catch {
        // ignore read sync error
      }
    }
  }

  async function handleAiSuggest() {
    if (!activeConv || !activeClient || suggesting) return;
    setSuggesting(true);
    setAiError('');

    const historialTexto = activeConv.msgs
      .map((m) => (m.de === 'c' ? 'Clienta: ' : 'Vos: ') + m.t)
      .join('\n');

    try {
      const resp = await fetch('/api/crm_sugerir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          historial: historialTexto,
          clienta: activeClient.nombre,
        }),
      });
      const result = await resp.json();
      if (!resp.ok) {
        setAiError(result.error || 'No se pudo generar la sugerencia.');
        return;
      }
      setDraft(result.respuesta);
      onToast('Sugerencia generada por Luna Rosa AI');
    } catch {
      setAiError('Error de conexión con el núcleo de sugerencias CRM.');
    } finally {
      setSuggesting(false);
    }
  }

  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!activeConv || !draft.trim() || sending) return;
    setSending(true);
    try {
      const resp = await fetch(`/api/crm/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: draft.trim(), de: 'v' }),
      });
      if (!resp.ok) throw new Error('Error al enviar');
      const newMsg = await resp.json();
      setData((prev) =>
        prev
          ? {
              ...prev,
              conversations: prev.conversations.map((c) =>
                c.id === activeConv.id
                  ? { ...c, noLeidos: 0, actualizado: newMsg.hora, msgs: [...c.msgs, newMsg] }
                  : c
              ),
            }
          : prev
      );
      setDraft('');
      onToast('Mensaje enviado');
    } catch {
      onToast('No se pudo enviar el mensaje');
    } finally {
      setSending(false);
    }
  }

  async function handleStageChange(clientId: string, etapa: ClientStage) {
    try {
      const resp = await fetch(`/api/crm/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ etapa }),
      });
      if (!resp.ok) return;
      setData((prev) =>
        prev
          ? {
              ...prev,
              clients: prev.clients.map((c) => (c.id === clientId ? { ...c, etapa } : c)),
            }
          : prev
      );
      onToast('Etapa de clienta actualizada');
    } catch {
      onToast('Error al actualizar etapa');
    }
  }

  async function handleSaveNote(clientId: string) {
    try {
      const resp = await fetch(`/api/crm/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notas: noteDraft }),
      });
      if (!resp.ok) return;
      setData((prev) =>
        prev
          ? {
              ...prev,
              clients: prev.clients.map((c) => (c.id === clientId ? { ...c, notas: noteDraft } : c)),
            }
          : prev
      );
      setEditingNoteId(null);
      onToast('Nota guardada');
    } catch {
      onToast('Error al guardar nota');
    }
  }

  async function handleOrderStatusChange(orderId: string, estado: OrderStatus) {
    try {
      const resp = await fetch(`/api/crm/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      if (!resp.ok) return;
      setData((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) => (o.id === orderId ? { ...o, estado } : o)),
            }
          : prev
      );
      onToast(`Pedido ${orderId}: ${estado}`);
    } catch {
      onToast('Error al actualizar pedido');
    }
  }

  const filteredClients = clients.filter((c) => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.ciudad.toLowerCase().includes(q) ||
      c.telefono.toLowerCase().includes(q)
    );
  });

  const navItems: { id: CrmSection; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'conversaciones', label: 'Conversaciones', icon: MessageSquare, count: totalNoLeidos },
    { id: 'clientas', label: 'Clientas', icon: Users },
    { id: 'pedidos', label: 'Pedidos', icon: Package },
    { id: 'mbarete', label: 'Mbarete V3', icon: Brain },
  ];

  const sectionTitle: Record<CrmSection, string> = {
    resumen: 'Resumen',
    conversaciones: 'Conversaciones',
    clientas: 'Clientas',
    pedidos: 'Pedidos',
    mbarete: 'Mbarete AI V3',
  };

  return (
    <div className="flex min-h-screen bg-[#faf8f6] text-[#1f191c]">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#e6dde1] bg-white md:flex">
        <div className="flex h-16 items-center border-b border-[#e6dde1] px-5">
          <button
            type="button"
            onClick={onNavigateStore}
            className="font-[var(--font-display)] text-lg font-semibold text-[#1f191c] whitespace-nowrap"
          >
            Luna Rosa
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#f7e9ee] text-[#b84a6e]'
                    : 'text-[#6e5f65] hover:bg-[#f3eeea] hover:text-[#1f191c]'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.count ? (
                  <span className="text-xs font-semibold tabular-nums text-[#b84a6e]">{item.count}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#e6dde1] p-3">
          <button
            type="button"
            onClick={onNavigateStore}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-[#6e5f65] hover:bg-[#f3eeea] hover:text-[#1f191c] transition-colors"
          >
            <Store className="h-4 w-4" />
            Ver tienda pública
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#e6dde1] bg-white px-6">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#6e5f65] whitespace-nowrap">CRM interno</span>
            <span className="text-[#c5b6bc]">/</span>
            <span className="font-semibold text-[#1f191c] truncate">{sectionTitle[section]}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchState()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#e6dde1] bg-white px-3 py-1.5 text-xs font-medium text-[#1f191c] hover:bg-[#f3eeea] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </button>
            <button
              type="button"
              onClick={onNavigateStore}
              className="md:hidden inline-flex items-center gap-1.5 rounded-md bg-[#1f191c] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
            >
              Tienda
            </button>
          </div>
        </header>

        {/* Mobile Nav Tabs */}
        <div className="flex md:hidden items-center gap-1 overflow-x-auto border-b border-[#e6dde1] bg-white px-4 py-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                section === item.id ? 'bg-[#f7e9ee] text-[#b84a6e]' : 'text-[#6e5f65]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 rounded-lg border border-[#e6dde1] bg-white animate-pulse" />
              <div className="h-64 rounded-lg border border-[#e6dde1] bg-white animate-pulse" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#dc2626]/30 bg-[#fef2f2] p-5 text-sm text-[#b91c1c]">
              {error}
            </div>
          ) : section === 'resumen' ? (
            <div className="mx-auto max-w-6xl space-y-6">
              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-lg border border-[#e6dde1] bg-white p-5">
                  <p className="text-xs text-[#6e5f65]">Ventas acumuladas</p>
                  <p className="mt-2 font-[var(--font-mono)] text-xl font-medium text-[#1f191c] tabular-nums">
                    {formatGs(totalVentas)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6dde1] bg-white p-5">
                  <p className="text-xs text-[#6e5f65]">Pedidos activos</p>
                  <p className="mt-2 font-[var(--font-mono)] text-xl font-medium text-[#1f191c] tabular-nums">
                    {pedidosActivos}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6dde1] bg-white p-5">
                  <p className="text-xs text-[#6e5f65]">Clientas registradas</p>
                  <p className="mt-2 font-[var(--font-mono)] text-xl font-medium text-[#1f191c] tabular-nums">
                    {clients.length}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6dde1] bg-white p-5">
                  <p className="text-xs text-[#6e5f65]">Mensajes sin leer</p>
                  <p className="mt-2 font-[var(--font-mono)] text-xl font-medium text-[#b84a6e] tabular-nums">
                    {totalNoLeidos}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <div className="lg:col-span-3 rounded-lg border border-[#e6dde1] bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#e6dde1] px-5 py-4">
                    <h2 className="text-sm font-semibold text-[#1f191c]">Pedidos recientes</h2>
                    <button
                      type="button"
                      onClick={() => setSection('pedidos')}
                      className="text-xs font-medium text-[#b84a6e] hover:underline"
                    >
                      Ver todos
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#e6dde1] bg-[#faf8f6] text-xs text-[#6e5f65]">
                        <tr>
                          <th className="px-5 py-2.5 font-medium">Pedido</th>
                          <th className="px-5 py-2.5 font-medium">Clienta</th>
                          <th className="px-5 py-2.5 font-medium">Estado</th>
                          <th className="px-5 py-2.5 font-medium text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e6dde1]">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id} className="hover:bg-[#faf8f6]">
                            <td className="px-5 py-3 font-[var(--font-mono)] text-xs text-[#1f191c]">{o.id}</td>
                            <td className="px-5 py-3 text-sm text-[#1f191c]">{o.clienteNombre}</td>
                            <td className={`px-5 py-3 text-xs font-medium ${ORDER_STATUS_COLOR[o.estado]}`}>
                              {o.estado}
                            </td>
                            <td className="px-5 py-3 text-right text-sm font-medium tabular-nums">
                              {formatGs(o.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-2 rounded-lg border border-[#e6dde1] bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#e6dde1] px-5 py-4">
                    <h2 className="text-sm font-semibold text-[#1f191c]">Conversaciones activas</h2>
                    <button
                      type="button"
                      onClick={() => setSection('conversaciones')}
                      className="text-xs font-medium text-[#b84a6e] hover:underline"
                    >
                      Abrir bandeja
                    </button>
                  </div>
                  <ul className="divide-y divide-[#e6dde1]">
                    {conversations.slice(0, 4).map((cv) => {
                      const cl = getClient(cv.clienta);
                      const lastMsg = cv.msgs[cv.msgs.length - 1];
                      return (
                        <li key={cv.id}>
                          <button
                            type="button"
                            onClick={() => {
                              void selectConversation(cv.id);
                              setSection('conversaciones');
                            }}
                            className="flex w-full flex-col gap-1 px-5 py-3.5 text-left hover:bg-[#faf8f6] transition-colors"
                          >
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium text-[#1f191c]">{cl?.nombre ?? 'Clienta'}</span>
                              <span className="text-xs text-[#6e5f65] tabular-nums">{cv.actualizado}</span>
                            </div>
                            <p className="truncate text-xs text-[#6e5f65]">{lastMsg?.t}</p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          ) : section === 'conversaciones' ? (
            <div className="mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-lg border border-[#e6dde1] bg-white lg:grid-cols-[300px_1fr] min-h-[580px]">
              {/* Conversation List */}
              <div className="border-b border-[#e6dde1] lg:border-b-0 lg:border-r">
                <div className="border-b border-[#e6dde1] px-4 py-3.5">
                  <h2 className="text-sm font-semibold text-[#1f191c]">Bandeja de entrada</h2>
                  <p className="text-xs text-[#6e5f65] mt-0.5">{conversations.length} hilos activos</p>
                </div>
                <ul className="divide-y divide-[#e6dde1] max-h-[520px] overflow-y-auto">
                  {conversations.map((cv) => {
                    const cl = getClient(cv.clienta);
                    const lastMsg = cv.msgs[cv.msgs.length - 1];
                    const selected = activeConv?.id === cv.id;
                    return (
                      <li key={cv.id}>
                        <button
                          type="button"
                          onClick={() => void selectConversation(cv.id)}
                          className={`flex w-full flex-col gap-1 px-4 py-3.5 text-left transition-colors ${
                            selected ? 'bg-[#f7e9ee]/70' : 'hover:bg-[#faf8f6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#1f191c] truncate">
                              {cl?.nombre ?? 'Clienta'}
                            </span>
                            <span className="text-xs text-[#6e5f65] tabular-nums shrink-0">{cv.actualizado}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#6e5f65]">
                            <span>{cv.canal} · {cl?.ciudad ?? 'Paraguay'}</span>
                            {cv.noLeidos > 0 && (
                              <span className="font-semibold text-[#b84a6e] tabular-nums">{cv.noLeidos} nuevo</span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#6e5f65]">{lastMsg?.t}</p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Active Chat Thread */}
              {activeConv && activeClient ? (
                <div className="flex flex-col min-h-[520px]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6dde1] px-5 py-3.5">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1f191c]">{activeClient.nombre}</h3>
                      <p className="text-xs text-[#6e5f65]">
                        {activeConv.canal} · {activeClient.ciudad} · {activeClient.telefono}
                      </p>
                    </div>
                    <select
                      value={activeClient.etapa}
                      onChange={(e) => void handleStageChange(activeClient.id, e.target.value as ClientStage)}
                      aria-label="Etapa de la clienta"
                      className="rounded-md border border-[#e6dde1] bg-[#faf8f6] px-2.5 py-1.5 text-xs font-medium text-[#1f191c] focus:border-[#b84a6e] focus:outline-none"
                    >
                      {STAGE_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3 bg-[#faf8f6] p-5">
                    {activeConv.msgs.map((m) => (
                      <div key={m.id} className={`flex ${m.de === 'v' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                            m.de === 'v'
                              ? 'bg-[#1f191c] text-white'
                              : 'bg-white border border-[#e6dde1] text-[#1f191c]'
                          }`}
                        >
                          <p>{m.t}</p>
                          <p
                            className={`mt-1 text-[11px] tabular-nums ${
                              m.de === 'v' ? 'text-white/65' : 'text-[#6e5f65]'
                            }`}
                          >
                            {m.de === 'v' ? 'Vos' : activeClient.nombre} · {m.hora}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#e6dde1] bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleAiSuggest()}
                        disabled={suggesting}
                        className="inline-flex items-center gap-2 rounded-md border border-[#b84a6e]/40 bg-[#f7e9ee] px-3.5 py-2 text-xs font-medium text-[#b84a6e] hover:bg-[#b84a6e] hover:text-white disabled:opacity-60 transition-colors"
                      >
                        {suggesting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        {suggesting ? 'Pensando...' : 'Sugerencia de Luna Rosa AI'}
                      </button>
                      {activeClient.notas && (
                        <span className="text-xs text-[#6e5f65] truncate max-w-xs">
                          Nota: {activeClient.notas}
                        </span>
                      )}
                    </div>

                    {aiError && <p className="text-xs text-[#dc2626]">{aiError}</p>}

                    <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Escribí tu respuesta o usá la sugerencia de Luna Rosa AI..."
                        className="flex-1 resize-none rounded-lg border border-[#e6dde1] bg-[#faf8f6] px-3.5 py-2.5 text-sm text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending || !draft.trim()}
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#b84a6e] px-4 text-xs font-medium text-white hover:bg-[#9f3c5d] disabled:opacity-50 transition-colors"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Enviar
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center p-10 text-sm text-[#6e5f65]">
                  Seleccioná una conversación para ver el historial.
                </div>
              )}
            </div>
          ) : section === 'clientas' ? (
            <div className="mx-auto max-w-6xl space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#1f191c]">Base de clientas</h2>
                  <p className="text-xs text-[#6e5f65]">Seguimiento de etapas, notas y compras totales.</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e5f65]" />
                  <input
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Buscar nombre o ciudad..."
                    className="w-full rounded-md border border-[#e6dde1] bg-white pl-9 pr-3 py-2 text-xs text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#e6dde1] bg-white overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#e6dde1] bg-[#faf8f6] text-xs text-[#6e5f65]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Clienta</th>
                      <th className="px-5 py-3 font-medium">Ciudad</th>
                      <th className="px-5 py-3 font-medium">Etapa</th>
                      <th className="px-5 py-3 font-medium">Último pedido</th>
                      <th className="px-5 py-3 font-medium text-right">Total gastado</th>
                      <th className="px-5 py-3 font-medium">Notas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6dde1]">
                    {filteredClients.map((cl) => (
                      <tr key={cl.id} className="hover:bg-[#faf8f6]">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#1f191c]">{cl.nombre}</div>
                          <div className="text-xs text-[#6e5f65] tabular-nums">{cl.telefono}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6e5f65]">{cl.ciudad}</td>
                        <td className="px-5 py-3.5">
                          <select
                            value={cl.etapa}
                            onChange={(e) => void handleStageChange(cl.id, e.target.value as ClientStage)}
                            aria-label={`Etapa de ${cl.nombre}`}
                            className={`rounded-md border border-[#e6dde1] bg-white px-2 py-1 text-xs font-medium ${STAGE_COLOR[cl.etapa]} focus:border-[#b84a6e] focus:outline-none`}
                          >
                            {STAGE_OPTIONS.map((st) => (
                              <option key={st} value={st} className="text-[#1f191c]">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6e5f65] tabular-nums">{cl.ultimoPedido}</td>
                        <td className="px-5 py-3.5 text-right text-sm font-medium tabular-nums">
                          {formatGs(cl.totalGastado)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6e5f65] max-w-[260px]">
                          {editingNoteId === cl.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                className="flex-1 rounded border border-[#e6dde1] bg-white px-2 py-1 text-xs text-[#1f191c] focus:border-[#b84a6e] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => void handleSaveNote(cl.id)}
                                className="text-xs font-medium text-[#b84a6e]"
                              >
                                Guardar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(cl.id);
                                setNoteDraft(cl.notas);
                              }}
                              className="text-left hover:text-[#1f191c] line-clamp-2"
                              title="Clic para editar nota"
                            >
                              {cl.notas || 'Agregar nota...'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : section === 'mbarete' ? (
            <MbaretePanel onToast={onToast} />
          ) : (
            <div className="mx-auto max-w-6xl space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-[#1f191c]">Pedidos de la tienda</h2>
                <p className="text-xs text-[#6e5f65]">
                  Cada pedido confirmado en la tienda pública se registra automáticamente aquí.
                </p>
              </div>
              <div className="rounded-lg border border-[#e6dde1] bg-white overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#e6dde1] bg-[#faf8f6] text-xs text-[#6e5f65]">
                    <tr>
                      <th className="px-5 py-3 font-medium">ID</th>
                      <th className="px-5 py-3 font-medium">Clienta</th>
                      <th className="px-5 py-3 font-medium">Prendas</th>
                      <th className="px-5 py-3 font-medium">Envío / Pago</th>
                      <th className="px-5 py-3 font-medium">Estado</th>
                      <th className="px-5 py-3 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6dde1]">
                    {orders.map((o: Order) => (
                      <tr key={o.id} className="hover:bg-[#faf8f6]">
                        <td className="px-5 py-3.5 font-[var(--font-mono)] text-xs text-[#1f191c] whitespace-nowrap">
                          {o.id}
                          <div className="mt-0.5 font-[var(--font-sans)] text-[11px] text-[#6e5f65] tabular-nums">
                            {o.fecha}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#1f191c]">{o.clienteNombre}</div>
                          <div className="text-xs text-[#6e5f65] tabular-nums">{o.telefono}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6e5f65]">
                          {o.items.map((it) => `${it.quantity}× ${it.name} (${it.size})`).join(', ')}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6e5f65]">
                          <div>{o.ciudad}</div>
                          <div>{o.metodoPago}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={o.estado}
                            onChange={(e) => void handleOrderStatusChange(o.id, e.target.value as OrderStatus)}
                            aria-label={`Estado de pedido ${o.id}`}
                            className={`rounded-md border border-[#e6dde1] bg-white px-2.5 py-1 text-xs font-medium ${ORDER_STATUS_COLOR[o.estado]} focus:border-[#b84a6e] focus:outline-none`}
                          >
                            {ORDER_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st} className="text-[#1f191c]">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3.5 text-right text-sm font-medium tabular-nums">
                          {formatGs(o.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
