'use client';

import * as React from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Tiny zero-dependency alternative to Motion's `useReducedMotion()` so
 * components that don't need Framer Motion don't pull it into the bundle.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(QUERY);
    setReduced(media.matches);

    const listener = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  return reduced;
}
