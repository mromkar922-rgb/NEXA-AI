import { useCallback, useEffect, useState } from 'react';

export interface RouteState {
  pathname: string;
  search: string;
}

function readLocation(): RouteState {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

export function useRouter() {
  const [route, setRoute] = useState<RouteState>(() => readLocation());

  useEffect(() => {
    const onPopState = () => setRoute(readLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [pathWithSearch, hash] = to.split('#');
    const url = new URL(pathWithSearch || '/', window.location.origin);
    const nextPath = url.pathname.replace(/\/+$/, '') || '/';
    const nextSearch = url.search;
    const fullTarget = `${nextPath}${nextSearch}${hash ? `#${hash}` : ''}`;

    if (
      window.location.pathname !== nextPath ||
      window.location.search !== nextSearch
    ) {
      window.history.pushState({}, '', fullTarget);
      setRoute({ pathname: nextPath, search: nextSearch });
    } else if (hash) {
      window.history.replaceState({}, '', fullTarget);
    }

    if (hash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return { route, navigate };
}
