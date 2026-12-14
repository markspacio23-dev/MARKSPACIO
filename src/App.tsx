import { useState, useEffect, useCallback } from 'react';
import type { Product } from './types';
import { Storefront } from './components/Storefront';
import { CrmDashboard } from './components/CrmDashboard';

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [products, setProducts] = useState<Product[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Product[]) => setProducts(data))
      .catch(() => setProducts([]));
  }, []);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0 });
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const isAdmin = pathname.startsWith('/admin');

  return (
    <>
      {isAdmin ? (
        <CrmDashboard onNavigateStore={() => navigate('/')} onToast={showToast} />
      ) : (
        <Storefront
          products={products}
          onNavigateAdmin={() => navigate('/admin')}
          onToast={showToast}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[60] rounded-lg bg-[#1f191c] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
