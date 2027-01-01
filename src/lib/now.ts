import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addDays } from '@/profile/stats';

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

const MINUTE = 60_000;
const sameDay = (a: Date, b: Date) => addDays(a, 0).getTime() === addDays(b, 0).getTime();

/** A hora de agora, enquanto a tela está à vista. Anda sozinha a cada minuto ou só quando o dia vira, e se acerta ao voltar para a tela ou para o app. */
export function useClock(each: 'minute' | 'day'): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const tick = () => {
        clearTimeout(timer);
        const next = new Date();
        setNow((old) => (each === 'day' && sameDay(old, next) ? old : next));
        // Bem na virada do minuto: à meia-noite, "Hoje" já é o dia novo.
        timer = setTimeout(tick, MINUTE - (next.getTime() % MINUTE) + 50);
      };
      tick();
      const back = AppState.addEventListener('change', (s) => s === 'active' && tick());
      return () => {
        clearTimeout(timer);
        back.remove();
      };
    }, [each]),
  );
  return now;
}
