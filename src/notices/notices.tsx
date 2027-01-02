import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { WaterNow } from '@/components/training/water';
import { goToTab } from '@/components/with-tabs';
import { openOnce } from '@/lib/leave';
import { onTap, setReminders, silence } from '@/lib/notifications';
import { EMPTY_DAY } from '@/nutrition/diet';
import { addWater, eat, useDiary, useEater, useSavedDiet } from '@/nutrition/diet-store';
import { useDemo } from '@/profile/demo';
import { dayId } from '@/workouts/form';
import { keepChecking } from './background';
import { watchNewFollowers } from './follows';
import { setIsland, setWorkout, watchTaps } from './island';
import { islandOf, onlyOption, remindersOf, standingOf, type FoodTap, type Target } from './plan';
import { useNoticePrefs, useWanted } from './prefs';
import { forgetTap, onLink } from './taps';
import { WorkoutIsland } from './workout-island';

/** Junta os toques seguidos, mas acaba antes de o sistema parar o app que foi para trás. */
const WAIT_MS = 400;

/** Hoje, acertado ao voltar para o app, e quantas vezes ele voltou. */
function useToday() {
  const [day, setDay] = useState(() => dayId(new Date()));
  const [backs, setBacks] = useState(0);
  useEffect(() => {
    const back = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setDay(dayId(new Date()));
      setBacks((n) => n + 1);
    });
    return () => back.remove();
  }, []);
  return { day, backs };
}

/** Ninguém na conta: os lembretes de quem saiu param. */
export function useSilence(out: boolean) {
  useEffect(() => {
    if (!out) return;
    forgetTap();
    void silence().catch(() => {});
    void setIsland([], []).catch(() => {});
    void setWorkout(null).catch(() => {});
    void keepChecking(false).catch(() => {});
  }, [out]);
}

/** Os avisos de quem está na conta: marca os lembretes, olha quem começou a seguir e abre a tela do aviso tocado. */
export function NoticeCenter({ uid, opened }: { uid: string; /** A abertura do app já saiu da frente. */ opened: boolean }) {
  const demo = useDemo();
  const { day, backs } = useToday();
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
    const mark = () => {
      clearTimeout(timer);
      leaving.remove();
      const now = new Date();
      const life = { meals, today, waterMl };
      const list = remindersOf(life, wanted, now);
      // Um aviso só para cada lembrete: o que vai para a ilha não vira notificação também.
      void setIsland(islandOf(list, life, uid, now), islandOf(standingOf(life, wanted, now), life, uid, now))
        .catch((): string[] => [])
        .then((there) => setReminders(list.filter((r) => !there.includes(r.id))))
        .catch(() => {});
    };
    const timer = setTimeout(mark, WAIT_MS);
    // Quem muda a hora e já sai do app: com ele fora da tela, o iPhone não deixa mais marcar a ilha.
    const leaving = AppState.addEventListener('change', (s) => s !== 'active' && mark());
    return () => {
      clearTimeout(timer);
      leaving.remove();
    };
  }, [backs, day, meals, today, uid, wanted, waterMl]);

  /** O Comi e o +250 ml tocados na ilha. */
  const note = useEffectEvent(async (taps: FoodTap[]) => {
    const drank = new Map<string, number>();
    const saving: Promise<void>[] = [];
    for (const tap of taps) {
      if (tap.what === 'water') {
        drank.set(tap.day, (drank.get(tap.day) ?? 0) + tap.ml);
        continue;
      }
      const meal = diet.status === 'ready' ? diet.value?.meals.find((m) => m.id === tap.meal) : undefined;
      const option = meal?.options.find((o) => o.id === tap.option && o.items.length > 0) ?? onlyOption(meal);
      // Já anotada no app, talvez com outra comida: vale a de lá.
      if (!meal || !option || (tap.day === day && today.eaten[meal.id])) continue;
      saving.push(eat(uid, tap.day, meal.id, { name: meal.name, items: option.items, option: option.id, at: tap.at }));
    }
    drank.forEach((ml, date) => saving.push(addWater(uid, date, ml, date === day ? today.water : 0)));
    await Promise.all(saving);
  });
  const known = !demo && diet.status === 'ready' && diary.status === 'ready';
  useEffect(() => (known ? watchTaps(uid, 'food', note) : undefined), [known, uid]);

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
    else if (tapped.open === 'workout') router.navigate('/treino-ao-vivo');
    else {
      const meal = diet.status === 'ready' ? diet.value?.meals.find((m) => m.id === tapped.meal) : undefined;
      const only = meal?.options.length === 1 ? meal.options[0] : undefined;
      if (!meal) goToTab('dieta');
      // Uma opção só: já cai no Comi tudo.
      else if (only) router.push({ pathname: '/opcao/[id]', params: { id: only.id, refeicao: meal.id, dia: tapped.day } });
      else router.push({ pathname: '/refeicao/[id]', params: { id: meal.id, dia: tapped.day } });
    }
  }, [diet, tapped, waiting]);

  return (
    <>
      {!demo && <WorkoutIsland uid={uid} />}
      {opened && tapped?.open === 'water' && <WaterNow uid={uid} day={day} goalMl={eater.status === 'ready' ? eater.value.waterMl : null} onClose={() => setTapped(null)} />}
    </>
  );
}
