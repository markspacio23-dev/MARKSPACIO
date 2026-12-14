import { useState } from 'react';
import { ShoppingBag, Sparkles, ArrowRight } from 'lucide-react';
import type { CartItem, Order, Product, ProductCategory } from '../types';
import { formatGs } from '../utils/format';
import { CartDrawer } from './CartDrawer';
import { StylistDrawer } from './StylistDrawer';

interface StorefrontProps {
  products: Product[];
  onNavigateAdmin: () => void;
  onToast: (message: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_luna_rosa_1797236255645.jpg';

export function Storefront({ products, onNavigateAdmin, onToast }: StorefrontProps) {
  const [filter, setFilter] = useState<'Todo' | ProductCategory>('Todo');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [stylistOpen, setStylistOpen] = useState(false);

  const visibleProducts = filter === 'Todo' ? products : products.filter((p) => p.category === filter);
  const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);

  function getSize(product: Product): string {
    return selectedSizes[product.id] ?? (product.sizes.includes('M') ? 'M' : product.sizes[0]);
  }

  function addToCart(product: Product) {
    const size = getSize(product);
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id && i.size === size);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id && i.size === size ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, size, quantity: 1 }];
    });
    onToast(`Agregado: ${product.name} (${size})`);
  }

  function updateQty(productId: string, size: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId && i.size === size ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function removeItem(productId: string, size: string) {
    setCart((prev) => prev.filter((i) => !(i.product.id === productId && i.size === size)));
  }

  function handleOrderCreated(order: Order) {
    onToast(`Pedido ${order.id} enviado al CRM`);
  }

  function jumpToCategory(cat: 'Todo' | ProductCategory) {
    setFilter(cat);
    document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#faf8f6] text-[#1f191c]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#e6dde1] bg-[#faf8f6]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-[var(--font-display)] text-xl font-semibold tracking-tight text-[#1f191c] whitespace-nowrap shrink-0"
          >
            Luna Rosa
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6e5f65]">
            <button
              type="button"
              onClick={() => jumpToCategory('Todo')}
              className="hover:text-[#1f191c] transition-colors whitespace-nowrap shrink-0"
            >
              Colección
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('Conjuntos')}
              className="hover:text-[#1f191c] transition-colors whitespace-nowrap shrink-0"
            >
              Conjuntos
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('Calzas')}
              className="hover:text-[#1f191c] transition-colors whitespace-nowrap shrink-0"
            >
              Calzas
            </button>
            <button
              type="button"
              onClick={() => jumpToCategory('Tops')}
              className="hover:text-[#1f191c] transition-colors whitespace-nowrap shrink-0"
            >
              Tops
            </button>
            <button
              type="button"
              onClick={() => setStylistOpen(true)}
              className="hover:text-[#b84a6e] transition-colors whitespace-nowrap shrink-0"
            >
              AI Stylist
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1f191c] px-4 py-2 text-xs font-medium text-white hover:bg-[#b84a6e] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="tabular-nums">Bolsa ({totalQty})</span>
          </button>
        </div>
      </header>

      <main>
        {/* Campaign Hero */}
        <section className="relative overflow-hidden border-b border-[#e6dde1] bg-[#ede7e3]">
          <div className="relative mx-auto min-h-[540px] max-w-7xl lg:min-h-[600px]">
            <img
              src={HERO_IMAGE}
              alt="Mujer con conjunto deportivo Luna Rosa en estudio luminoso"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1f191c]/80 via-[#1f191c]/45 to-transparent" />
            <div className="relative z-10 flex min-h-[540px] max-w-xl flex-col justify-center px-6 py-20 sm:px-10 lg:min-h-[600px]">
              <p className="text-xs font-medium tracking-wider text-white/80">
                Ropa deportiva femenina · Paraguay
              </p>
              <h1 className="mt-4 font-[var(--font-display)] text-[clamp(2.5rem,4.5vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white">
                Movimiento suave, calce impecable.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/85">
                Conjuntos, calzas y tops sin costuras diseñados para entrenar cómoda desde Asunción hasta todo el país.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => jumpToCategory('Todo')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#b84a6e] px-5 py-3 text-sm font-medium text-white hover:bg-[#9f3c5d] transition-colors whitespace-nowrap"
                >
                  Ver colección
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setStylistOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/15 backdrop-blur-sm border border-white/30 px-5 py-3 text-sm font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  Consultar AI Stylist
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Collection */}
        <section id="coleccion" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="flex flex-col gap-6 border-b border-[#e6dde1] pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[#1f191c]">
                Colección destacada
              </h2>
              <p className="mt-2 text-sm text-[#6e5f65]">
                Conjuntos Gs. 185.000 · Calzas Gs. 125.000 · Tops Gs. 95.000
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#f3eeea] p-1 self-start">
              {(['Todo', 'Conjuntos', 'Calzas', 'Tops'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === cat
                      ? 'bg-white text-[#1f191c] shadow-sm'
                      : 'text-[#6e5f65] hover:text-[#1f191c]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const activeSize = getSize(product);
              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-white border border-[#e6dde1] rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f3eeea]">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6e5f65]">
                      <span>
                        {product.category} · {product.color}
                      </span>
                      {product.tag && <span className="text-[#b84a6e] font-medium">{product.tag}</span>}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-3">
                      <h3 className="text-base font-semibold text-[#1f191c]">{product.name}</h3>
                      <span className="text-sm font-semibold text-[#1f191c] tabular-nums whitespace-nowrap">
                        {formatGs(product.price)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#6e5f65]">{product.description}</p>

                    <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1" role="group" aria-label={`Talles para ${product.name}`}>
                        {product.sizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSizes((prev) => ({ ...prev, [product.id]: sz }))}
                            className={`h-8 min-w-[30px] rounded-md px-1.5 text-xs font-medium transition-colors ${
                              activeSize === sz
                                ? 'bg-[#1f191c] text-white'
                                : 'bg-[#faf8f6] text-[#6e5f65] hover:bg-[#f3eeea] hover:text-[#1f191c]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="rounded-md bg-[#b84a6e] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#9f3c5d] transition-colors whitespace-nowrap shrink-0"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Studio & Shipping Summary */}
        <section className="border-t border-[#e6dde1] bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-16 md:grid-cols-3">
            <div>
              <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#1f191c]">
                Envíos a todo Paraguay
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e5f65]">
                Entregas en el día para Asunción y Gran Asunción. Encomiendas rápidas a Ciudad del Este, Encarnación y todo el interior.
              </p>
            </div>
            <div>
              <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#1f191c]">
                Pagos flexibles
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e5f65]">
                Aboná contra entrega, por transferencia bancaria o Giros Tigo una vez confirmado tu pedido.
              </p>
            </div>
            <div>
              <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#1f191c]">
                Asesoría con AI Stylist
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e5f65]">
                ¿Dudas entre talle S o M, o qué color combinar? Preguntale directo a nuestra asistente virtual.
              </p>
              <button
                type="button"
                onClick={() => setStylistOpen(true)}
                className="mt-3 text-sm font-medium text-[#b84a6e] underline underline-offset-4 hover:text-[#9f3c5d]"
              >
                Abrir AI Stylist
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#e6dde1] bg-[#faf8f6]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-[#6e5f65]">
            <span className="font-semibold text-[#1f191c]">Luna Rosa Store</span> · Asunción, Paraguay · 2026
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#6e5f65]">
            <button
              type="button"
              onClick={() => setStylistOpen(true)}
              className="hover:text-[#1f191c] transition-colors"
            >
              AI Stylist
            </button>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-[#b84a6e] transition-colors"
            >
              CRM Interno (/admin)
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={updateQty}
        onRemove={removeItem}
        onClear={() => setCart([])}
        onOrderCreated={handleOrderCreated}
      />

      <StylistDrawer open={stylistOpen} onClose={() => setStylistOpen(false)} />
    </div>
  );
}
