import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Vibration } from 'react-native';

import { timerMs, type Timer } from '@/workouts/live';

/** O tempo do cardio, andando na tela. Vibra quando chega no combinado, e o relógio segue. */
export function useTimer(timer: Timer | undefined): number {
  const [now, setNow] = useState(Date.now);
  const running = timer?.since != null;
  /** Quanto tinha corrido na última olhada: só vibra quem viu o tempo passar do combinado. */
  const before = useRef<number | null>(null);
  const tick = useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    if (!timer) return;
    const ms = timerMs(timer, time);
    const goal = timer.goalS * 1000;
    // Ao voltar para o app muito depois, o aviso já não serve.
    if (before.current !== null && before.current < goal && ms >= goal && ms - goal < 3000) Vibration.vibrate([0, 400, 200, 400]);
    before.current = ms;
  });
  useEffect(() => {
    before.current = null;
    if (!running) return;
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [running]);
  // Recém-ligado, `now` ainda é de antes de `since`.
  return timer ? timerMs(timer, now) : 0;
}
