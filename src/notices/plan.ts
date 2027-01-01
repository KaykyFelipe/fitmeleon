/**
 * O que o app avisa e quando: a hora de cada refeição, a água e quem começou a seguir. Lógica pura, com testes em plan.test.ts.
 *
 * Os lembretes ficam marcados no próprio celular, para alguns dias à frente. Quem passa esses dias sem abrir o app para de receber.
 */
import { addDays } from '../profile/stats.ts';
import { formatNumber } from '../lib/format.ts';
import { theMeal, type Day, type Meal } from '../nutrition/diet.ts';
import type { Planned } from '../nutrition/routine.ts';
import { dayId } from '../workouts/form.ts';

export type Kind = 'follows' | 'meals' | 'water';
export type Wanted = Record<Kind, boolean>;
export const KINDS: Kind[] = ['follows', 'meals', 'water'];

/** O que o toque abre. Vai junto com o aviso e volta de fora do app: por isso é conferido em `toTarget`. */
export type Target = { open: 'person'; id: string } | { open: 'requests' } | { open: 'meal'; meal: string; day: string } | { open: 'water' };
export type Notice = { id: string; title: string; body: string; target: Target };
export type Reminder = Notice & { at: Date };

const isText = (v: unknown): v is string => typeof v === 'string' && v !== '' && !v.includes('/');
export function toTarget(data: unknown): Target | null {
  const d = (data ?? {}) as Record<string, unknown>;
  if (d.open === 'requests' || d.open === 'water') return { open: d.open };
  if (d.open === 'person' && isText(d.id)) return { open: 'person', id: d.id };
  if (d.open === 'meal' && typeof d.meal === 'string' && !d.meal.includes('/') && typeof d.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.day)) return { open: 'meal', meal: d.meal, day: d.day };
  return null;
}

// ---------- Refeições e água ----------

/** Só os lembretes que este arquivo marca têm este começo: os outros avisos ninguém apaga. */
export const REMINDER = 'lembrete-';
const DAYS = 6;
/** O iPhone guarda no máximo 64 avisos marcados por app. */
const MOST = 60;
const WATER_TIMES = ['10:30', '14:30', '17:30', '20:30'];
/** A água não chega colada na refeição: são dois assuntos. */
const APART = 20;

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
function waterTimes(meals: readonly Planned[]): number[] {
  const busy = meals.map((m) => minutes(m.time));
  return WATER_TIMES.map(minutes).map((at) => [0, 20, 40, -20, -40, 60].map((by) => at + by).find((t) => busy.every((b) => Math.abs(b - t) >= APART)) ?? at);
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

type Life = { meals: (Planned & Partial<Pick<Meal, 'id'>>)[]; today: Day; waterMl: number | null };
/** Os lembretes dos próximos dias. Hoje, só do que ainda falta; nos outros dias nada foi registrado ainda. */
export function remindersOf({ meals, today, waterMl }: Life, wanted: Wanted, now: Date): Reminder[] {
  const all: Reminder[] = [];
  const times = waterTimes(meals);
  for (let i = 0; i < DAYS; i++) {
    const date = addDays(now, i);
    const day = dayId(date);
    const at = (minute: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minute / 60), minute % 60);
    if (wanted.meals)
      meals.forEach((m, k) => {
        if (i === 0 && m.id && today.eaten[m.id]) return;
        all.push({ id: `${REMINDER}${day}-refeicao-${m.id ?? k}`, at: at(minutes(m.time)), title: mealTitle(m), body: 'Registre a refeição.', target: { open: 'meal', meal: m.id ?? '', day } });
      });
    const body = waterText(i === 0 ? today.water : 0, waterMl);
    if (wanted.water && body) times.forEach((t, k) => all.push({ id: `${REMINDER}${day}-agua-${k}`, at: at(t), title: 'Água', body, target: { open: 'water' } }));
  }
  return all.filter((r) => r.at > now).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MOST);
}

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
