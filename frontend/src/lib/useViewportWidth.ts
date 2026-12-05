import { useEffect, useState } from 'react';

export function useViewportWidth(): number {
  const read = () => document.documentElement.clientWidth || window.innerWidth;
  const [w, setW] = useState(read);
  useEffect(() => {
    const on = () => setW(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}
