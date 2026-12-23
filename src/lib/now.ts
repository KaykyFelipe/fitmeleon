import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Hora de agora, renovada a cada `every` milissegundos e ao voltar para o app. `null` para o relógio. */
export function useNow(every: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (every === null) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, every);
    const app = AppState.addEventListener('change', (next) => next === 'active' && tick());
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      app.remove();
    };
  }, [every]);
  return now;
}
