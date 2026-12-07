import { useEffect, useRef } from 'react';

const stack: (() => void)[] = [];

export function useBack(active: boolean, fn: () => void) {
  const r = useRef(fn);
  r.current = fn;
  useEffect(() => {
    if (!active) return;
    const h = () => r.current();
    stack.push(h);
    return () => {
      const i = stack.lastIndexOf(h);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [active]);
}

export function handleBack(): boolean {
  const f = stack[stack.length - 1];
  if (f) {
    f();
    return true;
  }
  return false;
}
