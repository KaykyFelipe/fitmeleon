import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { grantHealth, withdrawHealth } from '@/lib/consent';
import { health, type HealthWorkout } from '@/lib/health';
import { addDays } from '@/profile/stats';
import { dayRange, phoneKeeps } from './daily';
import { phone } from './phone';

/**
 * De onde vêm os passos: o app de saúde do celular (`health`) ou o contador do próprio aparelho (`phone`).
 * A escolha é deste aparelho e desta conta. Os números são lidos na hora e nunca saem do celular; no banco fica só o consentimento.
 */
export type StepSource = 'health' | 'phone';
export type StepLink = { source: StepSource; consentId: string | null };

type State = { uid: string | undefined; link: StepLink | null | undefined };
let state: State = { uid: undefined, link: undefined };
const listeners = new Set<() => void>();
const show = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

const key = (uid: string | undefined) => `fitmeleon.passos.${uid ?? 'aparelho'}`;
const toLink = (text: string | null): StepLink | null => {
  try {
    const saved = JSON.parse(text ?? 'null');
    return saved?.source === 'health' || saved?.source === 'phone' ? { source: saved.source, consentId: typeof saved.consentId === 'string' ? saved.consentId : null } : null;
  } catch {
    return null;
  }
};

async function load(uid: string | undefined) {
  if (state.uid === uid && state.link !== undefined) return;
  show({ uid, link: undefined });
  const link = toLink(await AsyncStorage.getItem(key(uid)).catch(() => null));
  if (state.uid !== uid || state.link !== undefined) return;
  show({ uid, link });
  if (link?.source === 'phone') phone.renew().catch(() => {});
}

function keep(uid: string | undefined, link: StepLink | null) {
  show({ uid, link });
  (link ? AsyncStorage.setItem(key(uid), JSON.stringify(link)) : AsyncStorage.removeItem(key(uid))).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** A fonte ligada neste aparelho. `null` é nenhuma; `undefined`, ainda lendo. */
export function useStepLink(uid: string | undefined): StepLink | null | undefined {
  useEffect(() => {
    void load(uid);
  }, [uid]);
  return useSyncExternalStore(subscribe, () => (state.uid === uid ? state.link : undefined), () => undefined);
}

/** O que este aparelho oferece. */
export async function stepSources() {
  const [can, counts] = await Promise.all([health.availability().catch(() => 'unavailable' as const), phone.available().catch(() => false)]);
  return { health: can, phone: counts };
}

/** `denied`: a pessoa não liberou. `unavailable`: este aparelho, ou esta instalação do app, não tem a fonte. `offline`: o consentimento não foi registrado. */
export type Outcome = 'on' | 'denied' | 'unavailable' | 'offline';

/** Registra o consentimento, abre o pedido do celular e liga a fonte. Se qualquer parte falha, nada fica ligado. */
export async function connectSteps(uid: string | undefined, source: StepSource): Promise<Outcome> {
  const can = await stepSources();
  if (source === 'health' ? can.health !== 'available' : !can.phone) return 'unavailable';
  let consentId: string | null = null;
  try {
    consentId = uid ? await grantHealth(uid, source === 'health' ? ['stepsEnergy', 'workouts'] : ['stepsEnergy'], source === 'health' ? health.source! : 'phone') : null;
  } catch {
    return 'offline';
  }
  const undo = () => uid && consentId && void withdrawHealth(uid, consentId);
  try {
    if (!(source === 'health' ? (await health.requestAccess(['daily'])).length > 0 : await phone.start())) {
      undo();
      return 'denied';
    }
  } catch {
    undo();
    return 'unavailable';
  }
  const before = state.uid === uid ? state.link : null;
  if (before) await close(uid, before, source);
  keep(uid, { source, consentId });
  return 'on';
}

async function close(uid: string | undefined, link: StepLink, next?: StepSource) {
  if (uid && link.consentId) void withdrawHealth(uid, link.consentId);
  if (link.source === 'phone' && next !== 'phone') await phone.stop().catch(() => {});
}

/** Para de ler na hora e registra a retirada do consentimento. */
export async function disconnectSteps(uid: string | undefined) {
  const link = state.uid === uid ? state.link : null;
  keep(uid, null);
  if (link) await close(uid, link);
}

/** Quem autorizou a saúde ao criar a conta já chega com os passos ligados. */
export const adoptHealth = (uid: string, consentId: string) => keep(uid, { source: 'health', consentId });

async function readSteps(source: StepSource, day: Date): Promise<number | null> {
  const now = new Date();
  const { from, to } = dayRange(day, now);
  if (source === 'phone' && !phoneKeeps(from, now, phone.days)) return null;
  return (source === 'health' ? health.readSteps(from, to) : phone.read(from, to)).catch(() => null);
}

const AGAIN_MS = 30_000;

/** Passos de um dia, da fonte ligada. Hoje, o número anda enquanto a tela está aberta. `null` é sem registro; `undefined`, ainda lendo. */
export function useDaySteps(link: StepLink | null | undefined, day: Date): number | null | undefined {
  const source = link?.source;
  const at = addDays(day, 0).getTime();
  const [read, setRead] = useState<{ source: StepSource; at: number; steps: number | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!source) return;
      let alive = true;
      const look = async () => {
        const steps = await readSteps(source, new Date(at));
        if (alive) setRead({ source, at, steps });
      };
      void look();
      const today = at === addDays(new Date(), 0).getTime();
      const timer = today ? setInterval(look, AGAIN_MS) : undefined;
      const back = AppState.addEventListener('change', (s) => s === 'active' && void look());
      return () => {
        alive = false;
        clearInterval(timer);
        back.remove();
      };
    }, [at, source]),
  );
  return read && read.source === source && read.at === at ? read.steps : undefined;
}

/** Quanto para trás ler: o dia mais antigo que a aba costuma mostrar e os 30 com que ele é comparado. O Health Connect só entrega 30. */
const WORKOUT_DAYS = 60;
const NONE: HealthWorkout[] = [];

/** Treinos gravados pelo relógio ou por outros apps, para as calorias do dia. Só com o app de saúde ligado. */
export function useHealthWorkouts(link: StepLink | null | undefined): HealthWorkout[] {
  const on = link?.source === 'health';
  const [list, setList] = useState(NONE);
  useFocusEffect(
    useCallback(() => {
      if (!on) return;
      let alive = true;
      const now = new Date();
      health
        .readWorkouts(addDays(now, -WORKOUT_DAYS), now)
        .then((found) => alive && setList(found))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [on]),
  );
  return on ? list : NONE;
}
