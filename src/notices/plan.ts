/**
 * O que o app avisa e quando: a hora de cada refeição, a água e quem começou a seguir. Lógica pura, com testes em plan.test.ts.
 *
 * Os lembretes ficam marcados no próprio celular, para alguns dias à frente. Quem passa esses dias sem abrir o app para de receber.
 */
import { addDays } from '../profile/stats.ts';
import { formatNumber } from '../lib/format.ts';
import { theMeal, type Day, type Meal, type Option } from '../nutrition/diet.ts';
import type { Planned } from '../nutrition/routine.ts';
import { dayId } from '../workouts/form.ts';

export type Kind = 'follows' | 'meals' | 'water';
export type Wanted = Record<Kind, boolean>;
export const KINDS: Kind[] = ['follows', 'meals', 'water'];

/** O que o toque abre. Vai junto com o aviso e volta de fora do app: por isso é conferido em `toTarget`. */
export type Target = { open: 'person'; id: string } | { open: 'requests' } | { open: 'meal'; meal: string; day: string } | { open: 'water' } | { open: 'workout' };
export type Notice = { id: string; title: string; body: string; target: Target };
export type Reminder = Notice & { at: Date; /** O que vai do lado direito da Ilha Dinâmica: a hora da refeição ou a água do dia. */ side: string };

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '' && !v.includes('/');
export function toTarget(data: unknown): Target | null {
  const d = (data ?? {}) as Record<string, unknown>;
  if (d.open === 'requests' || d.open === 'water' || d.open === 'workout') return { open: d.open };
  if (d.open === 'person' && isText(d.id)) return { open: 'person', id: d.id };
  if (d.open === 'meal' && typeof d.meal === 'string' && !d.meal.includes('/') && typeof d.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.day)) return { open: 'meal', meal: d.meal, day: d.day };
  return null;
}

const SCHEME = 'fitmeleon://aviso';
/** O endereço que a Ilha Dinâmica abre: o mesmo destino da notificação. */
export const linkOf = (target: Target) => `${SCHEME}?${Object.entries(target).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
/** `undefined` em um endereço que não é de aviso. */
export function targetOfLink(address: string): Target | null | undefined {
  const [, query] = address.match(/^(?:fitmeleon:\/{2,3}|\/)aviso\/?\?(.*)$/) ?? [];
  if (query === undefined) return undefined;
  try {
    return toTarget(Object.fromEntries(query.split('&').map((part) => part.split('=').map(decodeURIComponent))));
  } catch {
    return null;
  }
}

// ---------- Refeições e água ----------

/** Só os lembretes que este arquivo marca têm este começo: os outros avisos ninguém apaga. */
export const REMINDER = 'lembrete-';
const DAYS = 6;
/** O iPhone guarda no máximo 64 avisos marcados por app. */
const MOST = 60;
/** Uma vez por dia: ainda dá tempo de beber o que falta. */
const WATER_TIME = 17 * 60;
/** A água não chega colada na refeição: são dois assuntos. */
const APART = 20;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
function waterTime(meals: readonly Planned[]): number {
  const busy = meals.map((m) => minutes(m.time));
  return [0, 20, 40, -20, -40, 60].map((by) => WATER_TIME + by).find((t) => busy.every((b) => Math.abs(b - t) >= APART)) ?? WATER_TIME;
}

/** "1,3 litro", "2 litros", "300 ml". Até 1,99 a unidade fica no singular. */
export const amountOf = (ml: number) => (ml < 1000 ? `${formatNumber(ml, 0)} ml` : `${formatNumber(ml / 1000, 1)} ${Number((ml / 1000).toFixed(1)) < 2 ? 'litro' : 'litros'}`);

/** `null` quando não há o que lembrar: meta batida ou, sem meta, já bebeu. */
export function waterText(ml: number, goalMl: number | null): string | null {
  if (ml <= 0) return 'Você ainda não registrou nenhuma água hoje. Registre agora.';
  if (!goalMl || ml >= goalMl) return null;
  // De dez em dez, para cima: nunca "faltam 0 ml".
  const left = Math.ceil((goalMl - ml) / 10) * 10;
  const one = left >= 1000 && Number((left / 1000).toFixed(1)) < 2;
  return `${one ? 'Falta' : 'Faltam'} ${amountOf(left)} para bater a meta de água de hoje. Registre agora.`;
}

/** "Hora do almoço", "Hora da ceia" ou, em uma refeição com outro nome, "Hora de comer: Marmita". */
export function mealTitle(meal: Planned): string {
  const name = theMeal(meal);
  return name === meal.name ? `Hora de comer: ${name}` : `Hora d${name}`;
}

type Life = { meals: (Planned & Partial<Pick<Meal, 'id' | 'options'>>)[]; today: Day; waterMl: number | null };
const atMinute = (date: Date, minute: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minute / 60), minute % 60);
const byTime = (a: Reminder, b: Reminder) => a.at.getTime() - b.at.getTime();
const mealsOn = (date: Date, meals: Life['meals']): Reminder[] => {
  const day = dayId(date);
  return meals.map((m, k) => ({ id: `${REMINDER}${day}-refeicao-${m.id ?? k}`, at: atMinute(date, minutes(m.time)), side: m.time, title: mealTitle(m), body: 'Registre a refeição.', target: { open: 'meal', meal: m.id ?? '', day } }));
};
const waterOn = (date: Date, meals: Life['meals'], water: number, body: string): Reminder => ({
  id: `${REMINDER}${dayId(date)}-agua`, at: atMinute(date, waterTime(meals)), side: `${formatNumber(water / 1000, 1)} L`, title: 'Água', body, target: { open: 'water' },
});
const ateToday = (r: Reminder, today: Day, now: Date) => r.target.open === 'meal' && r.target.day === dayId(now) && Boolean(today.eaten[r.target.meal]);

/** Os lembretes dos próximos dias. Hoje, só do que ainda falta; nos outros dias nada foi registrado ainda. */
export function remindersOf({ meals, today, waterMl }: Life, wanted: Wanted, now: Date): Reminder[] {
  const all: Reminder[] = [];
  for (let i = 0; i < DAYS; i++) {
    const date = addDays(now, i);
    if (wanted.meals) all.push(...mealsOn(date, meals).filter((r) => !ateToday(r, today, now)));
    const water = i === 0 ? today.water : 0;
    const body = waterText(water, waterMl);
    if (wanted.water && body) all.push(waterOn(date, meals, water, body));
  }
  return all.filter((r) => r.at > now).sort(byTime).slice(0, MOST);
}

/**
 * Os que já chegaram e ainda valem na ilha: a última refeição que passou da hora, se falta registrar, e a água de hoje até bater a meta.
 * A refeição seguinte toma o lugar da anterior. A da noite continua valendo depois da meia-noite.
 */
export function standingOf({ meals, today, waterMl }: Life, wanted: Wanted, now: Date): Reminder[] {
  const last = wanted.meals ? [...mealsOn(addDays(now, -1), meals), ...mealsOn(now, meals)].filter((r) => r.at <= now).sort(byTime).at(-1) : undefined;
  const water = waterOn(now, meals, today.water, '');
  const all = last && !ateToday(last, today, now) ? [last] : [];
  if (wanted.water && water.at <= now && !(waterMl && today.water >= waterMl)) all.push(water);
  return all;
}

/** O que a parte do iPhone recebe para marcar na Ilha Dinâmica. */
export type IslandItem = {
  id: string; at: number; water: boolean; title: string; body: string; side: string; url: string;
  /** De quem é e de que dia: volta com o toque nos botões da ilha. */
  owner: string;
  day: string;
  /** A refeição e a única comida dela. Sem uma só pronta, o Comi da ilha abre o app para a pessoa escolher. */
  meal: string;
  option: string;
  /** Só na água: o que já foi bebido no dia e a meta, zero sem ela. */
  ml: number;
  goalMl: number;
};
/** O iPhone aceita poucas ilhas marcadas. A parte nativa marca até ele recusar e completa com o resto da lista. */
const ISLANDS = 20;
export const islandOf = (list: Reminder[], { meals, today, waterMl }: Life, owner: string, now: Date): IslandItem[] =>
  list.slice(0, ISLANDS).map(({ id, at, title, body, side, target }) => {
    const day = dayId(at);
    const meal = target.open === 'meal' ? target.meal : '';
    const only = meal ? onlyOption(meals.find((m) => m.id === meal)) : undefined;
    const water = target.open === 'water';
    return { id, at: at.getTime(), water, title, body, side, url: linkOf(target), owner, day, meal, option: only?.id ?? '', ml: water && day === dayId(now) ? today.water : 0, goalMl: waterMl ?? 0 };
  });

/** A comida da refeição, quando só uma opção tem comida: aí o Comi não precisa perguntar qual. */
export function onlyOption(meal: Partial<Pick<Meal, 'options'>> | undefined): Option | undefined {
  const full = (meal?.options ?? []).filter((o) => o.items.length > 0);
  return full.length === 1 ? full[0] : undefined;
}

/** Um toque nos botões dos lembretes, com a hora em que aconteceu. */
export type FoodTap = { n: number; owner: string; at: number; day: string } & ({ what: 'ate'; meal: string; option: string } | { what: 'water'; ml: number });

// ---------- Quem começou a seguir ----------

export type Came = { id: string; at: number; pending: boolean };
/** Até onde este celular já avisou. `ids`: quem já foi avisado, para quem deixa de seguir e volta não avisar de novo. */
export type Told = { until: number; ids: string[] };
const KEEP = 200;

/** Quem é novo desde a última vez. Na primeira, ninguém é: quem já seguia não vira aviso. */
export function newcomers(list: Came[], told: Told | null): { fresh: Came[]; told: Told } {
  const known = list.filter((f) => f.at > 0);
  const until = known.reduce((most, f) => Math.max(most, f.at), told?.until ?? 0);
  if (!told) return { fresh: [], told: { until, ids: [] } };
  const fresh = known.filter((f) => f.at > told.until && !told.ids.includes(f.id)).sort((a, b) => a.at - b.at);
  return { fresh, told: { until, ids: [...told.ids, ...fresh.map((f) => f.id)].slice(-KEEP) } };
}

const EACH = 3;
/** Até três pessoas, um aviso para cada. Mais que isso vira um só, que abre a lista. */
export function followNotices(fresh: Came[], nameOf: (id: string) => string): Notice[] {
  const name = (f: Came) => nameOf(f.id) || 'Alguém';
  if (fresh.length > EACH) {
    const last = fresh.at(-1)!;
    const rest = fresh.length - 1;
    const asks = fresh.every((f) => f.pending);
    return [{ id: `seguir-${last.id}`, title: asks ? 'Pedidos para seguir' : 'Novos seguidores', body: `${name(last)} e mais ${rest} pessoas ${asks ? 'querem seguir' : 'seguiram'} você`, target: { open: 'requests' } }];
  }
  return fresh.map((f) =>
    f.pending
      ? { id: `seguir-${f.id}`, title: 'Pedido para seguir', body: `${name(f)} quer seguir você`, target: { open: 'requests' } }
      : { id: `seguir-${f.id}`, title: 'Novo seguidor', body: `${name(f)} seguiu você`, target: { open: 'person', id: f.id } },
  );
}
