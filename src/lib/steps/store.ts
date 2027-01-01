import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { grantHealth, withdrawHealth, type HealthGrant } from '@/lib/consent';
import { health, type HealthWorkout } from '@/lib/health';
import { addDays } from '@/profile/stats';
import { dayRange, liveSteps, phoneKeeps, readAgain, type Live } from './daily';
import { FIRST, HEALTH_APP } from './device';
import { phoneOnly, toLink, type HealthLink } from './link';
import { phone } from './phone';
import type { Asked, HealthPart, StepSource } from './types';

type State = { uid: string | undefined; link: HealthLink | null | undefined };
let state: State = { uid: undefined, link: undefined };
const listeners = new Set<() => void>();
const show = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

const key = (uid: string | undefined) => `fitmeleon.passos.${uid ?? 'aparelho'}`;

async function load(uid: string | undefined) {
  if (state.uid === uid && state.link !== undefined) return;
  show({ uid, link: undefined });
  const saved = toLink(await AsyncStorage.getItem(key(uid)).catch(() => null));
  if (state.uid !== uid || state.link !== undefined) return;
  const link = saved && !HEALTH_APP ? phoneOnly(saved) : saved;
  // O app deixou de ler uma fonte que estava ligada: a autorização dela é encerrada, e o cartão volta a convidar.
  if (saved && link && link !== saved) narrow(uid, saved, link);
  else show({ uid, link });
  if (link?.steps === 'phone') phone.count().catch(() => {});
}

function keep(uid: string | undefined, link: HealthLink | null) {
  show({ uid, link });
  (link ? AsyncStorage.setItem(key(uid), JSON.stringify(link)) : AsyncStorage.removeItem(key(uid))).catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** O que está ligado neste aparelho. `null` é nenhuma; `undefined`, ainda lendo. */
export function useHealthLink(uid: string | undefined): HealthLink | null | undefined {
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

/** Abre a tela do próprio celular: a do Apple Saúde ou a permissão do contador. Nada é lido aqui. `null`: nenhuma serve neste aparelho. */
export async function ask(parts: HealthPart[], sources = FIRST): Promise<Asked | null> {
  const can = await stepSources();
  for (const source of sources) {
    if (source === 'health' ? can.health !== 'available' : !can.phone) continue;
    try {
      if (source === 'health') return { source, parts: (await health.requestAccess(parts)).filter((p) => p !== 'workouts') };
      return { source, parts: (await phone.allow()) ? ['steps'] : [] };
    } catch {
      // Esta instalação não tem acesso ao Apple Saúde: a próxima fonte abre no lugar.
    }
  }
  return null;
}

/** Como o consentimento descreve o que está ligado. */
const grantOf = ({ steps, calories }: Pick<HealthLink, 'steps' | 'calories'>): HealthGrant => ({
  categories: [...(steps ? (['steps'] as const) : []), ...(calories ? (['calories'] as const) : [])],
  sources: [...(steps === 'health' || calories ? [health.source ?? 'web'] : []), ...(steps === 'phone' ? ['phone'] : [])],
});
export const grantFor = ({ source, parts }: Asked) => grantOf({ steps: parts.includes('steps') ? source : null, calories: parts.includes('calories') });

const linkOf = (uid: string | undefined) => (state.uid === uid ? (state.link ?? null) : null);

/** `denied`: a pessoa não liberou. `unavailable`: o celular não tem de onde tirar os passos. `offline`: o consentimento não foi registrado. */
export type Outcome = 'on' | 'denied' | 'unavailable' | 'offline';

/** Abre a tela do celular, registra o consentimento e só então começa a ler. Se qualquer parte falha, tudo fica como estava. */
export async function connect(uid: string | undefined, parts: HealthPart[], sources?: StepSource[]): Promise<{ outcome: Outcome; source: StepSource | null }> {
  const asked = await ask(parts, sources);
  if (!asked) return { outcome: 'unavailable', source: null };
  const { source } = asked;
  if (asked.parts.length === 0) return { outcome: 'denied', source };
  const before = linkOf(uid);
  const next = { steps: asked.parts.includes('steps') ? source : (before?.steps ?? null), calories: asked.parts.includes('calories') || (before?.calories ?? false) };
  const grant = uid ? grantHealth(uid, grantOf(next)) : null;
  const undo = () => uid && grant && void withdrawHealth(uid, grant.id);
  try {
    await grant?.saved;
  } catch {
    undo();
    return { outcome: 'offline', source };
  }
  try {
    if (source === 'phone') await phone.count();
  } catch {
    undo();
    return { outcome: 'unavailable', source };
  }
  change(uid, before, { ...next, consentId: grant?.id ?? null });
  return { outcome: 'on', source };
}

/** Para de ler na hora e registra a retirada. */
export function disconnect(uid: string | undefined, part: HealthPart) {
  const before = linkOf(uid);
  if (before) narrow(uid, before, part === 'steps' ? { ...before, steps: null } : { ...before, calories: false });
}

/** O que continua ligado ganha um registro novo, que sobe quando houver internet. */
function narrow(uid: string | undefined, before: HealthLink, next: HealthLink) {
  if (!next.steps && !next.calories) return change(uid, before, null);
  const grant = uid ? grantHealth(uid, grantOf(next)) : null;
  grant?.saved.catch(() => {});
  change(uid, before, { ...next, consentId: grant?.id ?? null });
}

function change(uid: string | undefined, before: HealthLink | null, next: HealthLink | null) {
  keep(uid, next);
  if (uid && before?.consentId) void withdrawHealth(uid, before.consentId);
  if (before?.steps === 'phone' && next?.steps !== 'phone') phone.stop().catch(() => {});
}

/** Quem liberou ao criar a conta já chega com tudo ligado. O consentimento já foi gravado com as respostas. */
export function adopt(uid: string, { source, parts }: Asked, consentId: string) {
  keep(uid, { steps: parts.includes('steps') ? source : null, calories: parts.includes('calories'), consentId });
  if (source === 'phone') phone.count().catch(() => {});
}

async function readSteps(source: StepSource, day: Date): Promise<number | null> {
  const now = new Date();
  const { from, to } = dayRange(day, now);
  if (source === 'phone' && !phoneKeeps(from, now, phone.days)) return null;
  return (source === 'health' ? health.readSteps(from, to) : phone.read(from, to)).catch(() => null);
}

/** Entre uma leitura e outra. Com o contador do celular, cada passo também avisa na hora. */
const AGAIN_MS = 5_000;

/** Passos de um dia, da fonte ligada. Hoje, o número anda sozinho enquanto a pessoa caminha. `null` é sem registro; `undefined`, ainda lendo. */
export function useDaySteps(link: HealthLink | null | undefined, day: Date): number | null | undefined {
  const source = link?.steps;
  const at = addDays(day, 0).getTime();
  const [read, setRead] = useState<{ source: StepSource; at: number; steps: number | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!source) return;
      let alive = true;
      let live: Live | null = null;
      /** O que o sensor contou. `null` enquanto ele não conta: vale só a leitura. */
      let more: number | null = null;
      let turn = 0;
      const show = (steps: number | null) => setRead((old) => (old && old.source === source && old.at === at && old.steps === steps ? old : { source, at, steps }));
      const look = async () => {
        const mine = ++turn;
        const before = more ?? 0;
        const steps = await readSteps(source, new Date(at));
        // Uma leitura mais nova já está a caminho: só a última vale.
        if (!alive || mine !== turn) return;
        if (steps === null && live === null) return show(null);
        if (steps !== null) live = more === null ? { steps, more: 0 } : readAgain(live, steps, before);
        if (live) show(liveSteps(live, more ?? 0));
      };
      void look();
      const today = at === addDays(new Date(), 0).getTime();
      const timer = today ? setInterval(look, AGAIN_MS) : undefined;
      const unwatch =
        today && source === 'phone'
          ? phone.watch((n) => {
              if (!alive) return;
              if (n === null) return void look();
              more = n;
              if (n > 0) live ??= { steps: 0, more: 0 };
              if (live) show(liveSteps(live, n));
            })
          : undefined;
      const back = AppState.addEventListener('change', (s) => s === 'active' && void look());
      return () => {
        alive = false;
        clearInterval(timer);
        unwatch?.();
        back.remove();
      };
    }, [at, source]),
  );
  return read && read.source === source && read.at === at ? read.steps : undefined;
}

/** Quanto para trás ler: o dia mais antigo que a aba costuma mostrar e os 30 com que ele é comparado. */
const WORKOUT_DAYS = 60;
const NONE: HealthWorkout[] = [];

/** Treinos gravados pelo relógio ou por outros apps, para as calorias do dia. Só com as calorias ligadas. */
export function useHealthWorkouts(link: HealthLink | null | undefined): HealthWorkout[] {
  const on = link?.calories === true;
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
