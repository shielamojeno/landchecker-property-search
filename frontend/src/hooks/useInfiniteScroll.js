import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Returns a ref callback for a sentinel element. When the sentinel enters the viewport
 * (with a margin so loading starts early) and `enabled` is true, onLoadMore fires.
 * The observer is rebuilt whenever `enabled` flips back on, so if the sentinel is still
 * visible after a page loads, the next page loads too.
 */
export function useInfiniteScroll(onLoadMore, { enabled, rootMargin = '400px' }) {
  const [node, setNode] = useState(null);
  const callbackRef = useRef(onLoadMore);
  callbackRef.current = onLoadMore;

  useEffect(() => {
    if (!node || !enabled || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) callbackRef.current();
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, enabled, rootMargin]);

  return useCallback((el) => setNode(el), []);
}
