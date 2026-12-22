import { useEffect, useRef, useState } from 'react';

type Callback = () => void;

const observerPool = new Map<string, IntersectionObserver>();
const callbackMap = new WeakMap<Element, Callback>();

function getSharedObserver(rootMargin: string, threshold: number): IntersectionObserver {
  const key = `${rootMargin}|${threshold}`;
  let obs = observerPool.get(key);
  if (obs) return obs;

  obs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.intersectionRatio > 0) {
          const cb = callbackMap.get(entry.target);
          if (cb) {
            cb();
            callbackMap.delete(entry.target);
          }
          obs!.unobserve(entry.target);
        }
      }
    },
    { rootMargin, threshold }
  );
  observerPool.set(key, obs);
  return obs;
}

/**
 * Observes when an element comes within `rootMargin` of the viewport using a
 * single shared IntersectionObserver per (rootMargin, threshold) pair.
 * Zero per-card observer bloat and leaks-safe WeakMap cleanup.
 */
export function useNearViewport<T extends HTMLElement = HTMLDivElement>(
  rootMargin = '600px 0px',
  threshold = 0,
  initiallyNear = false
): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(initiallyNear);

  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }

    const observer = getSharedObserver(rootMargin, threshold);
    callbackMap.set(el, () => setNear(true));
    observer.observe(el);

    return () => {
      callbackMap.delete(el);
      observer.unobserve(el);
    };
  }, [near, rootMargin, threshold]);

  return [ref, near];
}
