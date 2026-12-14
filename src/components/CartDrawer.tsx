import { useState, type FormEvent } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X, CheckCircle2 } from 'lucide-react';
import type { CartItem, Order } from '../types';
import { formatGs } from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemove: (productId: string, size: string) => void;
  onClear: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClear,
  onOrderCreated,
}: CartDrawerProps) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [ciudad, setCiudad] = useState('Asunción');
  const [direccion, setDireccion] = useState('');
  const [metodoPago, setMetodoPago] = useState<'Contra entrega' | 'Transferencia' | 'Giros Tigo'>('Contra entrega');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Order | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clienteNombre: nombre,
          telefono,
          ciudad,
          direccion,
          metodoPago,
          items: items.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            size: i.size,
            quantity: i.quantity,
            price: i.product.price,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'No se pudo confirmar tu pedido.');
        return;
      }
      setConfirmed(data);
      onOrderCreated(data);
      onClear();
      setNombre('');
      setTelefono('');
      setDireccion('');
    } catch {
      setError('Error de conexión al enviar el pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setConfirmed(null);
    setError('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Bolsa de compras">
      <button
        type="button"
        onClick={handleClose}
        aria-label="Cerrar bolsa"
        className="fixed inset-0 bg-[#1f191c]/40 backdrop-blur-[2px] transition-opacity"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#faf8f6] border-l border-[#e6dde1]">
        <div className="flex items-center justify-between border-b border-[#e6dde1] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#1f191c]" />
            <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#1f191c]">Tu bolsa</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-2 text-[#6e5f65] hover:bg-[#f3eeea] hover:text-[#1f191c] transition-colors"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmed ? (
            <div className="flex flex-col items-start gap-4 py-8">
              <CheckCircle2 className="h-9 w-9 text-[#16a34a]" />
              <div>
                <h3 className="font-[var(--font-display)] text-2xl font-semibold text-[#1f191c]">
                  Pedido {confirmed.id} confirmado
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6e5f65]">
                  Registramos tu pedido de <span className="font-semibold text-[#1f191c] tabular-nums">{formatGs(confirmed.total)}</span> para{' '}
                  {confirmed.ciudad} ({confirmed.metodoPago}). Ya apareció en el CRM interno para coordinar la entrega.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="mt-2 rounded-lg bg-[#b84a6e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#9f3c5d] transition-colors"
              >
                Seguir comprando
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-[#6e5f65]">Tu bolsa está vacía por ahora.</p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-4 text-sm font-medium text-[#b84a6e] underline underline-offset-4 hover:text-[#9f3c5d]"
              >
                Explorar colección
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-[#e6dde1]">
                {items.map((item) => (
                  <li key={`${item.product.id}-${item.size}`} className="flex gap-4 py-4 first:pt-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 shrink-0 rounded-md object-cover bg-[#f3eeea]"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#1f191c] truncate">{item.product.name}</h3>
                          <p className="text-xs text-[#6e5f65] mt-0.5">
                            Talle {item.size} · {item.product.color}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.product.id, item.size)}
                          className="p-1 text-[#6e5f65] hover:text-[#b84a6e] transition-colors"
                          aria-label={`Quitar ${item.product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center border border-[#e6dde1] rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                            className="p-1.5 text-[#1f191c] hover:bg-[#f3eeea] transition-colors"
                            aria-label="Disminuir cantidad"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-3 text-xs font-medium tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                            className="p-1.5 text-[#1f191c] hover:bg-[#f3eeea] transition-colors"
                            aria-label="Aumentar cantidad"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#1f191c] tabular-nums">
                          {formatGs(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCheckout} className="space-y-4 border-t border-[#e6dde1] pt-5">
                <h3 className="text-sm font-semibold text-[#1f191c]">Datos para tu envío</h3>
                <div className="grid grid-cols-1 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#6e5f65]">Nombre completo</span>
                    <input
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. María Pérez"
                      className="mt-1 w-full rounded-md border border-[#e6dde1] bg-white px-3 py-2 text-sm text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#6e5f65]">WhatsApp</span>
                    <input
                      required
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="+595 981 000 000"
                      className="mt-1 w-full rounded-md border border-[#e6dde1] bg-white px-3 py-2 text-sm text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs text-[#6e5f65]">Ciudad</span>
                      <select
                        value={ciudad}
                        onChange={(e) => setCiudad(e.target.value)}
                        className="mt-1 w-full rounded-md border border-[#e6dde1] bg-white px-3 py-2 text-sm text-[#1f191c] focus:border-[#b84a6e] focus:outline-none"
                      >
                        <option>Asunción</option>
                        <option>San Lorenzo</option>
                        <option>Luque</option>
                        <option>Fernando de la Mora</option>
                        <option>Lambaré</option>
                        <option>Ciudad del Este</option>
                        <option>Encarnación</option>
                        <option>Otra ciudad</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-[#6e5f65]">Forma de pago</span>
                      <select
                        value={metodoPago}
                        onChange={(e) => setMetodoPago(e.target.value as 'Contra entrega' | 'Transferencia' | 'Giros Tigo')}
                        className="mt-1 w-full rounded-md border border-[#e6dde1] bg-white px-3 py-2 text-sm text-[#1f191c] focus:border-[#b84a6e] focus:outline-none"
                      >
                        <option value="Contra entrega">Contra entrega</option>
                        <option value="Transferencia">Transferencia</option>
                        <option value="Giros Tigo">Giros Tigo</option>
                      </select>
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-xs text-[#6e5f65]">Dirección / referencia</span>
                    <input
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      placeholder="Barrio, calle o referencia de entrega"
                      className="mt-1 w-full rounded-md border border-[#e6dde1] bg-white px-3 py-2 text-sm text-[#1f191c] placeholder:text-[#a19298] focus:border-[#b84a6e] focus:outline-none"
                    />
                  </label>
                </div>

                {error && <p className="text-xs text-[#dc2626]">{error}</p>}

                <div className="flex items-center justify-between border-t border-[#e6dde1] pt-4 text-sm">
                  <span className="text-[#6e5f65]">Subtotal</span>
                  <span className="text-base font-semibold text-[#1f191c] tabular-nums">{formatGs(subtotal)}</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#b84a6e] px-5 py-3 text-sm font-medium text-white hover:bg-[#9f3c5d] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Confirmando pedido...' : 'Confirmar pedido'}
                </button>
                <p className="text-xs text-center text-[#6e5f65]">
                  Envío en el día en Asunción y Gran Asunción · Encomiendas a todo el país.
                </p>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
