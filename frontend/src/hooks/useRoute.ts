import { useCallback, useEffect, useState } from 'react';

export type Route = '/' | '/ranking' | '/admin' | '/admin2';

function current(): Route {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === '/ranking' || path === '/admin' || path === '/admin2' ? path : '/';
}

/**
 * Enrutado mínimo con la History API (/, /ranking, /admin, /admin2).
 * En Render el rewrite /* → /index.html permite recargar cualquiera de estas rutas.
 */
export function useRoute() {
  const [route, setRoute] = useState<Route>(current);

  useEffect(() => {
    const onPop = () => setRoute(current());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: Route) => {
    if (to !== current()) window.history.pushState(null, '', to);
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  return { route, navigate };
}
