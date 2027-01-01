import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { WaterNow } from '@/components/training/water';
import { goToTab } from '@/components/with-tabs';
import { openOnce } from '@/lib/leave';
import { onTap, setReminders, silence } from '@/lib/notifications';
import { EMPTY_DAY } from '@/nutrition/diet';
import { useDiary, useEater, useSavedDiet } from '@/nutrition/diet-store';
import { useDemo } from '@/profile/demo';
import { dayId } from '@/workouts/form';
import { keepChecking } from './background';
import { watchNewFollowers } from './follows';
import { clearIsland, setIsland } from './island';
import { islandOf, remindersOf, type Target } from './plan';
import { useNoticePrefs, useWanted } from './prefs';
import { forgetTap, onLink } from './taps';

/** Junta os toques seguidos, mas acaba antes de o sistema parar o app que foi para trás. */
const WAIT_MS = 400;

/** Hoje, acertado ao voltar para o app. */
function useToday(): string {
  const [day, setDay] = useState(() => dayId(new Date()));
  useEffect(() => {
    const back = AppState.addEventListener('change', (s) => s === 'active' && setDay(dayId(new Date())));
    return () => back.remove();
  }, []);
  return day;
}

/** Ninguém na conta: os lembretes de quem saiu param. */
export function useSilence(out: boolean) {
  useEffect(() => {
    if (!out) return;
    forgetTap();
    void silence().catch(() => {});
    void setIsland([]).catch(() => {});
    void keepChecking(false).catch(() => {});
  }, [out]);
}

/** Os avisos de quem está na conta: marca os lembretes, olha quem começou a seguir e abre a tela do aviso tocado. */
export function NoticeCenter({ uid, opened }: { uid: string; /** A abertura do app já saiu da frente. */ opened: boolean }) {
  const demo = useDemo();
  const day = useToday();
  useNoticePrefs(uid);
  const { wanted } = useWanted(uid);
  const eater = useEater(uid);
  const diet = useSavedDiet(uid);
  const diary = useDiary(uid, day);
  const [tapped, setTapped] = useState<Target | null>(null);

  const ready = !demo && wanted && eater.status === 'ready' && diet.status === 'ready' && diary.status === 'ready';
  const meals = ready ? (diet.value?.meals ?? eater.value.routine) : null;
  const today = ready ? diary.value : EMPTY_DAY;
  const waterMl = ready ? eater.value.waterMl : null;
  useEffect(() => {
    if (!wanted || !meals) return;
    const timer = setTimeout(() => {
      const list = remindersOf({ meals, today, waterMl }, wanted, new Date());
      void setReminders(list).catch(() => {});
      void setIsland(islandOf(list)).catch(() => {});
    }, WAIT_MS);
    return () => clearTimeout(timer);
  }, [day, meals, today, wanted, waterMl]);

  // Quem abriu o app já viu o lembrete: ele sai da ilha.
  useEffect(() => {
    const back = AppState.addEventListener('change', (s) => s === 'active' && void clearIsland(0).catch(() => {}));
    return () => back.remove();
  }, []);

  const any = wanted && (wanted.follows || wanted.meals || wanted.water);
  useEffect(() => {
    if (!demo && any !== null) void keepChecking(any).catch(() => {});
  }, [any, demo]);
  useEffect(() => (demo ? undefined : watchNewFollowers(uid)), [demo, uid]);

  useEffect(() => onTap(setTapped), []);
  useEffect(() => onLink(setTapped), []);
  /** O último toque que já abriu a sua tela. */
  const done = useRef<Target | null>(null);
  const waiting = tapped?.open === 'meal' && diet.status === 'loading';
  useEffect(() => {
    if (!tapped || waiting || tapped.open === 'water' || done.current === tapped) return;
    done.current = tapped;
    if (tapped.open === 'person') openOnce({ pathname: '/pessoa/[id]', params: { id: tapped.id } });
    else if (tapped.open === 'requests') openOnce('/notificacoes');
    else {
      const meal = diet.status === 'ready' ? diet.value?.meals.find((m) => m.id === tapped.meal) : undefined;
      const only = meal?.options.length === 1 ? meal.options[0] : undefined;
      if (!meal) goToTab('dieta');
      // Uma opção só: já cai no Comi tudo.
      else if (only) router.push({ pathname: '/opcao/[id]', params: { id: only.id, refeicao: meal.id, dia: tapped.day } });
      else router.push({ pathname: '/refeicao/[id]', params: { id: meal.id, dia: tapped.day } });
    }
  }, [diet, tapped, waiting]);

  return opened && tapped?.open === 'water' ? <WaterNow uid={uid} day={day} goalMl={eater.status === 'ready' ? eater.value.waterMl : null} onClose={() => setTapped(null)} /> : null;
}
