import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';

import { BADGE_NAME, PLANS, type Badge, type Plan } from '../src/profile/badge.ts';
import { auth, goldSeals, isActive, isOwner, open, readLog, readOverview, readPeople, readSubscribers, removePlan, saveDownloads, setPlan, type Overview, type Person } from './banco.ts';
import { CYCLES, topOf, untilOf, type Cycle } from './contas.ts';

/** Sem mexer no painel por este tempo, ele sai da conta. */
const IDLE_MS = 15 * 60_000;

type Child = Node | string | number | null | false | undefined;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;
/** Tudo entra como texto, nunca como HTML: o nome das pessoas é escrito por elas. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else if (v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.filter((c): c is Node | string | number => c !== null && c !== false && c !== undefined).map((c) => (c instanceof Node ? c : String(c))));
  return el;
}

const root = document.getElementById('tela')!;
const notice = document.getElementById('aviso')!;
let quiet = 0;
function say(message: string) {
  notice.textContent = message;
  clearTimeout(quiet);
  quiet = window.setTimeout(() => (notice.textContent = ''), 4000);
}

const n = (v: number) => v.toLocaleString('pt-BR');
const day = (d: Date | null) => (d ? d.toLocaleDateString('pt-BR') : '');
const short = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');

const SVG = 'http://www.w3.org/2000/svg';
/** O mesmo selo do app, em cor chapada. */
function seal(badge: Badge) {
  const at = (i: number, r: number) => `${(12 + Math.cos((i * Math.PI) / 12 - Math.PI / 2) * r).toFixed(2)} ${(12 + Math.sin((i * Math.PI) / 12 - Math.PI / 2) * r).toFixed(2)}`;
  const svg = document.createElementNS(SVG, 'svg');
  const gold = badge === 'owner';
  const draw = (attrs: Record<string, string>) => {
    const path = document.createElementNS(SVG, 'path');
    Object.entries(attrs).forEach(([k, v]) => path.setAttribute(k, v));
    svg.append(path);
  };
  Object.entries({ viewBox: '0 0 24 24', class: 'selo', role: 'img', 'aria-label': BADGE_NAME[badge] }).forEach(([k, v]) => svg.setAttribute(k, v));
  draw({ d: `M${at(-1, 9.6)} ${Array.from({ length: 12 }, (_, i) => `Q${at(i * 2, 12.9)} ${at(i * 2 + 1, 9.6)}`).join(' ')} Z`, fill: gold ? '#f7a21b' : '#3d8bff' });
  draw({ d: 'M7.7 12.4 L10.7 15.3 L16.4 9.2', stroke: gold ? '#3a1c00' : '#fff', 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
  return svg;
}

// ---------- Entrada ----------

function door(message = '', uid = '') {
  const enter = h('button', { class: 'forte', click: () => void logIn() }, uid ? 'Entrar com outra conta' : 'Entrar com o Google');
  async function logIn() {
    enter.disabled = true;
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, google);
    } catch (e) {
      enter.disabled = false;
      if (!/popup-closed|cancelled-popup/.test(codeOf(e))) say('Não deu para entrar. Tente de novo.');
    }
  }
  root.replaceChildren(h('div', { class: 'porta' }, h('h1', {}, 'Painel do Fitmeleon'), message && h('p', {}, message), uid && h('code', {}, uid), enter));
}

let idle = 0;
let reason = '';
const leave = (why = '') => {
  reason = why;
  void signOut(auth);
};
function stir() {
  clearTimeout(idle);
  if (auth?.currentUser) idle = window.setTimeout(() => leave('Você saiu por ficar um tempo sem mexer.'), IDLE_MS);
}

/** Recusa do banco: ou a conta saiu da lista de donos ou a entrada passou de 12 horas. */
function failed(e: unknown) {
  if (codeOf(e) === 'permission-denied') return leave('Entre de novo para continuar.');
  console.error(codeOf(e) || e);
  return h('p', { class: 'espera' }, 'Não deu para carregar. Confira a internet.');
}

// ---------- Visão geral ----------

const tile = (label: string, value: number | string) => h('div', { class: 'numero' }, h('div', { class: 'valor' }, typeof value === 'number' ? n(value) : value), h('span', {}, label));

function chart(data: Overview['arrivals']) {
  const top = topOf(Math.max(...data.map((w) => w.count)));
  const tip = h('div', { class: 'dica', hidden: true });
  const span = (w: { from: Date; to: Date }) => `${short(w.from)} a ${short(new Date(w.to.getTime() - 1))}`;
  const box = h('div', { class: 'grafico' });
  const bars = data.map((w) => {
    const fill = h('i');
    fill.style.height = `${(w.count / top) * 100}%`;
    const show = () => {
      tip.replaceChildren(h('b', {}, n(w.count)), ` · ${span(w)}`);
      tip.hidden = false;
      const [b, all] = [fill.getBoundingClientRect(), box.getBoundingClientRect()];
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.max(half, Math.min(all.width - half, b.left + b.width / 2 - all.left))}px`;
      tip.style.top = `${b.top - all.top - 8}px`;
    };
    const hide = () => (tip.hidden = true);
    return h('button', { class: 'barra', type: 'button', 'aria-label': `${span(w)}: ${n(w.count)}`, mouseenter: show, mouseleave: hide, focus: show, blur: hide }, fill);
  });
  box.append(
    h('div', { class: 'eixo', 'aria-hidden': 'true' }, h('span', {}, n(top)), h('span', {}, n(top / 2)), h('span', {}, '0')),
    h('div', { class: 'barras' }, ...bars),
    h('div', { class: 'datas', 'aria-hidden': 'true' }, ...data.map((w) => h('span', {}, short(w.from)))),
    tip,
  );
  return h('div', {}, box, h('details', {}, h('summary', {}, 'Ver em tabela'), table(['Semana', 'Contas'], data.map((w) => [span(w), n(w.count)]))));
}

function table(head: string[], rows: Child[][], narrow: number[] = []) {
  const cls = (i: number) => (narrow.includes(i) ? 'so-largo' : undefined);
  return h('div', { class: 'rolar' }, h('table', {},
    h('thead', {}, h('tr', {}, ...head.map((t, i) => h('th', { scope: 'col', class: cls(i) }, t)))),
    h('tbody', {}, ...rows.map((r) => h('tr', {}, ...r.map((c, i) => h('td', { class: cls(i) }, c)))))));
}

async function overview(user: User) {
  const now = new Date();
  const [o, subs] = await Promise.all([readOverview(now), readSubscribers()]);
  const active = subs.filter((s) => s.subscription && isActive(s.subscription, now));
  const of = (plan: Plan) => active.filter((s) => s.subscription?.plan === plan).length;
  const d = o.downloads;
  return h('div', {},
    h('div', { class: 'numeros' }, tile('Ativos hoje', o.today), tile('Ativos em 7 dias', o.week), tile('Ativos em 30 dias', o.month), tile('Contas', o.accounts)),
    h('section', {}, h('div', { class: 'topo' }, h('h2', {}, 'Contas novas por semana')), chart(o.arrivals)),
    h('section', {}, h('div', { class: 'topo' }, h('h2', {}, 'Planos em dia')), h('div', { class: 'numeros' }, tile(PLANS.plus, of('plus')), tile(PLANS.pro, of('pro')))),
    h('section', {},
      h('div', { class: 'topo' }, h('h2', {}, 'Downloads'), h('button', { click: () => downloads(user, d) }, d ? 'Atualizar' : 'Preencher')),
      h('div', { class: 'numeros' }, tile('App Store', d?.ios ?? '–'), tile('Google Play', d?.android ?? '–')),
      h('p', { class: 'nota' }, d ? `Copiado das lojas em ${day(d.at)}.` : 'Copie das lojas quando o app for publicado.')),
    h('section', {}, h('div', { class: 'topo' }, h('h2', {}, 'No app')),
      h('div', { class: 'numeros' }, tile('Contas no iPhone', o.ios), tile('Contas no Android', o.android), tile('Posts públicos em 7 dias', o.posts), tile('Denúncias abertas', o.reports))),
  );
}

// ---------- Janelas ----------

function dialog(title: string, body: (close: () => void) => Child[], submit: () => Promise<string | void>) {
  const error = h('p', { class: 'erro', role: 'alert', hidden: true });
  const box = h('dialog', { close: () => box.remove() });
  const close = () => box.close();
  const form = h('form', {
    submit: (e) => {
      e.preventDefault();
      run(submit);
    },
  });
  async function run(work: () => Promise<string | void>) {
    const buttons = [...form.querySelectorAll('button')];
    buttons.forEach((b) => (b.disabled = true));
    let wrong: string | void;
    try {
      wrong = await work();
    } catch (e) {
      if (codeOf(e) === 'permission-denied') wrong = 'O banco recusou. Saia, entre de novo e tente outra vez.';
      else wrong = 'Não deu para salvar. Confira a internet.';
    }
    buttons.forEach((b) => (b.disabled = false));
    error.hidden = !wrong;
    error.textContent = wrong ?? '';
    if (!wrong) {
      close();
      void go();
    }
  }
  form.append(h('h2', {}, title), ...(body(close).filter(Boolean) as Node[]), error);
  form.addEventListener('retirar', (e) => void run((e as CustomEvent<() => Promise<void>>).detail));
  box.append(form);
  document.body.append(box);
  box.showModal();
  return form;
}

const foot = (close: () => void, ...left: Child[]) => h('div', { class: 'pe' }, ...left, h('button', { type: 'button', click: close }, 'Cancelar'), h('button', { class: 'forte' }, 'Salvar'));
const who = (user: User) => ({ uid: user.uid, name: user.displayName || user.email || 'Dono' });

function downloads(user: User, now: Overview['downloads']) {
  const field = (label: string, value = 0) => {
    const input = h('input', { type: 'number', min: '0', step: '1', required: true, inputmode: 'numeric', value: String(value) });
    return { input, row: h('label', { class: 'campo' }, label, input) };
  };
  const [ios, android] = [field('App Store', now?.ios), field('Google Play', now?.android)];
  dialog('Downloads', (close) => [ios.row, android.row, foot(close)], async () => {
    await saveDownloads(who(user), Math.trunc(Number(ios.input.value)), Math.trunc(Number(android.input.value)));
    say('Downloads atualizados');
  });
}

function planDialog(user: User, person: Person) {
  const had = person.subscription;
  const choose = <T extends string>(title: string, name: string, options: Record<T, string>, first: T) =>
    h('fieldset', {}, h('legend', {}, title), ...(Object.entries(options) as [T, string][]).map(([value, label]) => h('label', { class: 'opcao' }, h('input', { type: 'radio', name, value, checked: value === first }), h('span', {}, label))));
  const tomorrow = new Date(Date.now() + 86_400_000);
  const date = h('input', { type: 'date', name: 'dia', min: `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}` });
  const when = h('label', { class: 'campo', hidden: had?.cycle !== 'custom' }, 'Vale até', date);
  const time = choose<Cycle>('Tempo', 'tempo', CYCLES, had?.cycle ?? 'month');
  const end = h('p', { class: 'nota' });
  const chosen = () => {
    const data = new FormData(form);
    return { plan: data.get('plano') as Plan, cycle: data.get('tempo') as Cycle, until: untilOf(data.get('tempo') as Cycle, new Date(), String(data.get('dia') ?? '')) };
  };
  const refresh = () => {
    const { cycle, until } = chosen();
    when.hidden = cycle !== 'custom';
    end.textContent = until ? `Vale de hoje até ${day(until)}.` : until === null ? 'Vale para sempre, até alguém tirar.' : '';
  };
  const form = dialog(person.name, (close) => [
    choose<Plan>('Plano', 'plano', { plus: 'Plus', pro: 'PRO' }, had?.plan ?? 'plus'), time, when, end,
    foot(close, (had || person.badge === 'vip') && h('button', {
      type: 'button', class: 'perigo',
      click: () => form.dispatchEvent(new CustomEvent('retirar', { detail: async () => {
        await removePlan(who(user), person);
        say(`${person.name} ficou sem plano`);
      } })),
    }, 'Tirar plano')),
  ], async () => {
    const { plan, cycle, until } = chosen();
    if (until === undefined) return 'Escolha uma data a partir de hoje.';
    await setPlan(who(user), person, plan, cycle, until);
    say(`${person.name} agora tem o ${PLANS[plan]}`);
  });
  form.addEventListener('input', refresh);
  refresh();
}

// ---------- Listas ----------

const nameOf = (p: Person) => h('div', {}, h('span', {}, p.name), p.badge && seal(p.badge), p.username && h('small', {}, `@${p.username}`));
const ends = (p: Person) => {
  const s = p.subscription;
  if (!s) return '–';
  return h('div', {}, PLANS[s.plan], h('small', {}, s.until ? (isActive(s, new Date()) ? `até ${day(s.until)}` : `venceu em ${day(s.until)}`) : 'vitalício'));
};
const change = (user: User, p: Person) => h('button', { click: () => planDialog(user, p), 'aria-label': `${p.subscription ? 'Mudar o' : 'Dar um'} plano de ${p.name}` }, p.subscription ? 'Mudar' : 'Dar plano');

async function subscribers(user: User) {
  const all = await readSubscribers();
  if (all.length === 0) return h('p', { class: 'espera' }, 'Ninguém tem plano ainda.');
  return table(['Pessoa', 'Plano', 'Tempo', 'Desde', ''], all.map((p) => [nameOf(p), ends(p), CYCLES[p.subscription!.cycle], day(p.subscription!.startedAt), change(user, p)]), [2, 3]);
}

async function people(user: User) {
  const list = h('div');
  let turn = 0;
  const load = async (search: string) => {
    const mine = ++turn;
    try {
      const found = await readPeople(search);
      if (mine !== turn) return;
      list.replaceChildren(found.length === 0 ? h('p', { class: 'espera' }, 'Ninguém com esse nome ou @.') : table(['Pessoa', 'Plano', 'Último uso', ''], found.map((p) => [nameOf(p), ends(p), day(p.lastAt) || '–', change(user, p)]), [2]));
    } catch (e) {
      const shown = failed(e);
      if (shown) list.replaceChildren(shown);
    }
  };
  let wait = 0;
  const input = h('input', { type: 'search', placeholder: 'Nome ou @', 'aria-label': 'Buscar pessoa', autocomplete: 'off', input: () => {
    clearTimeout(wait);
    wait = window.setTimeout(() => void load(input.value), 300);
  } });
  await load('');
  return h('div', {}, input, h('p', { class: 'nota' }, 'Só aparece quem já salvou o perfil no app.'), list);
}

async function log() {
  const all = await readLog();
  if (all.length === 0) return h('p', { class: 'espera' }, 'Nada mudou ainda.');
  return table(['Quando', 'Quem', 'O que'], all.map((e) => [e.at ? e.at.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '', e.byName, h('div', {}, e.targetName || 'Downloads', h('small', {}, e.detail))]));
}

const TABS = { 'Visão geral': overview, Assinantes: subscribers, Pessoas: people, Registro: log };
let tab: keyof typeof TABS = 'Visão geral';
let visit = 0;
let current: User | null = null;

async function go(next = tab) {
  if (!current) return;
  const user = current;
  const moved = next !== tab || !document.querySelector('main');
  tab = next;
  const mine = ++visit;
  if (moved) {
    root.replaceChildren(
      h('header', {}, h('h1', {}, 'Fitmeleon'), h('button', { click: () => leave() }, 'Sair')),
      h('nav', { 'aria-label': 'Partes do painel' }, ...(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => h('button', { 'aria-current': t === tab && 'page', click: () => void go(t) }, t))),
      h('main', {}, h('p', { class: 'espera' }, 'Carregando')),
    );
  }
  const page = await TABS[next](user).catch(failed);
  if (page && mine === visit && current === user) document.querySelector('main')?.replaceChildren(page);
}

async function start() {
  await open();
  for (const kind of ['pointerdown', 'keydown', 'scroll']) addEventListener(kind, stir, { passive: true });
  onAuthStateChanged(auth, async (user) => {
    document.querySelectorAll('dialog').forEach((d) => d.remove());
    current = null;
    if (!user) {
      clearTimeout(idle);
      root.replaceChildren();
      door(reason);
      reason = '';
      return;
    }
    stir();
    root.replaceChildren(h('p', { class: 'espera' }, 'Conferindo o acesso'));
    try {
      if (!(await isOwner(user.uid))) return door('Esta conta não tem acesso. O código dela é:', user.uid);
      await goldSeals(user.uid).catch((e) => console.error(codeOf(e)));
    } catch {
      return door('Não deu para conferir o acesso. Confira a internet.');
    }
    if (auth.currentUser?.uid !== user.uid) return;
    current = user;
    tab = 'Visão geral';
    void go();
  });
}

start().catch(() => root.replaceChildren(h('p', { class: 'espera' }, 'O painel não abriu. Recarregue a página.')));
