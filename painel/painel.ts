import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';

import { alive, CLI_EFFORTS, CLI_MODELS, type CliEffort, type CliModel } from '../ponte/cli.ts';
import { PLANS, type Plan } from '../src/profile/badge.ts';
import {
  auth, dismiss, isActive, isOwner, linkBridge, open, ownerSeals, readAi, readAiState, readBridge, readCase, readCases, readLog, readOverview, readPeople, readSubscribers, readSuspended, removePlan, noteAlerts, restore, saveAi, saveCli, saveDownloads, testAi,
  setPlan, suspend, testServices, unlinkBridge, type Bridge, type Case, type Downloads, type Entry, type Group, type Overview, type Person, type Who,
} from './banco.ts';
import { CYCLES, termEnd, TERMS, topOf, untilOf, type Cycle, type Term } from './contas.ts';
import { changes, dollars, EFFORTS, JOB_IDS, JOBS, MODELS, MOST, perThousand, PROMPT_MAX, type Effort, type Job, type Model, type Settings } from '../ponte/ia.ts';
import { ALARM_IDS, ALARMS, byDay, daysToFill, FREE, NEAR, sizeText, spanText, total, unitOf, type Point } from './limites.ts';
import { addEmail, canWrite, CloudError, connect, connected, DAYS, disconnect, project, readAlerts, readNumbers, removeEmail, sendTest, sweepTest, type Alerts, type CloudFault, type Numbers } from './nuvem.ts';
import { codeOf, day, dayTime, face, h, icon, n, say, seal, short, type Child, type Icon } from './ui.ts';

/** Sem mexer no painel por este tempo, ele sai da conta. */
const IDLE_MS = 15 * 60_000;
const SOON_MS = 30 * 86_400_000;

const root = document.getElementById('tela')!;
let current: User | null = null;
const me = (): Who => ({ uid: current!.uid, name: current!.displayName || current!.email || 'Dono' });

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
  root.replaceChildren(h('div', { class: 'porta' }, h('img', { src: '/logo.png', alt: 'Fitmeleon' }), h('h1', {}, 'Painel dos donos'), message && h('p', {}, message), uid && h('code', {}, uid), enter));
}

let idle = 0;
let reason = '';
const leave = (why = '') => {
  reason = why;
  void signOut(auth);
};
function stir() {
  clearTimeout(idle);
  if (current) idle = window.setTimeout(() => leave('Você saiu por ficar um tempo sem mexer.'), IDLE_MS);
}

// ---------- Peças ----------

const empty = (text: string) => h('p', { class: 'vazio' }, text);
/** Uma parte da tela, com título e, se houver, um botão na ponta. */
const panel = (title: string, right: Child, ...inside: Child[]) => h('section', { class: 'parte' }, h('div', { class: 'topo' }, h('h2', {}, title), right), ...inside);
const value = (v: number | null) => (v === null ? '–' : n(v));
const link = (label: string, click: () => void) => h('button', { class: 'liso', click }, label);

const planText = (p: Person) => {
  const s = p.subscription;
  if (!s) return '';
  return `${s.plan === 'pro' ? 'PRO' : 'Plus'}${s.until ? (isActive(s, new Date()) ? ` até ${day(s.until)}` : `, venceu em ${day(s.until)}`) : ' vitalício'}`;
};
const nameLine = (p: Person) => h('span', { class: 'nome' }, h('span', {}, p.name), p.badge && seal(p.badge));

/** A linha de uma pessoa. Tocar abre a ficha dela. */
function row(p: Person, right: Child = null) {
  return h('button', { class: 'pessoa', click: () => sheet(p), 'aria-label': `Abrir ${p.name}` },
    face(p.name, p.photo),
    h('span', { class: 'quem' }, nameLine(p), h('small', {}, p.username ? `@${p.username}` : 'Sem @')),
    right && h('span', { class: 'ponta' }, right));
}

type Bar = { count: number; span: string; tick: string };
const byWeek = (all: NonNullable<Overview['arrivals']>): Bar[] => all.map((w) => ({ count: w.count, span: `${short(w.from)} a ${short(new Date(w.to.getTime() - 1))}`, tick: short(w.from) }));

/** `label` escreve o número da dica, quando a barra está em outra unidade. */
function chart(data: Bar[], label: (v: number) => string = n) {
  const top = topOf(Math.max(...data.map((w) => w.count)));
  const tip = h('div', { class: 'dica', hidden: true });
  const box = h('div', { class: 'grafico' });
  const bars = data.map((w) => {
    const fill = h('i');
    fill.style.height = `${(w.count / top) * 100}%`;
    const show = () => {
      tip.replaceChildren(h('b', {}, label(w.count)), ` · ${w.span}`);
      tip.hidden = false;
      const [b, all] = [fill.getBoundingClientRect(), box.getBoundingClientRect()];
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.max(half, Math.min(all.width - half, b.left + b.width / 2 - all.left))}px`;
      tip.style.top = `${b.top - all.top - 8}px`;
    };
    const hide = () => (tip.hidden = true);
    return h('button', { class: 'barra', type: 'button', 'aria-label': `${w.span}: ${label(w.count)}`, mouseenter: show, mouseleave: hide, focus: show, blur: hide }, fill);
  });
  box.append(
    h('div', { class: 'eixo', 'aria-hidden': 'true' }, h('span', {}, n(top)), h('span', {}, n(top / 2)), h('span', {}, '0')),
    h('div', { class: 'barras' }, ...bars),
    h('div', { class: 'datas', 'aria-hidden': 'true' }, ...data.map((w) => h('span', {}, w.tick))),
    tip,
  );
  return box;
}

/** Com cota, chegar perto do fim é aviso; sem ela, é só a parte de um total. */
function track(v: number | null, all: number | null, quota: boolean) {
  const fill = h('i', { class: quota && v && all && v >= all * NEAR ? 'cheio' : undefined });
  fill.style.width = `${v && all ? Math.min(100, (v / all) * 100) : 0}%`;
  return h('div', { class: 'trilho', 'aria-hidden': 'true' }, fill);
}

/** Quantos de um total, com a barra. */
function meter(label: string, v: number | null, all: number | null, quota = '') {
  return h('div', { class: 'medida' }, h('span', {}, label), h('b', {}, quota || value(v)), track(v, all, quota !== ''));
}

// ---------- Início ----------

async function home() {
  const now = new Date();
  const o = await readOverview(now);
  // Nada passou: a conta saiu da lista de donos ou a entrada venceu.
  if (o.failed.length > 0 && o.profiles === null && o.newest === null) throw o.failed[0];
  o.failed.forEach((e) => console.error('painel', codeOf(e) || e));
  const active = (o.subscribers ?? []).filter((p) => p.subscription && isActive(p.subscription, now));
  const of = (plan: Plan) => (o.subscribers ? active.filter((p) => p.subscription?.plan === plan).length : null);
  const soon = active.filter((p) => p.subscription?.until && p.subscription.until.getTime() - now.getTime() < SOON_MS);
  const d = o.downloads === 'none' ? null : o.downloads;
  const fresh = o.arrivals?.reduce((all, w) => all + w.count, 0) ?? null;

  return [
    o.failed.length > 0 && h('div', { class: 'faixa' }, h('p', {}, 'Parte dos números não carregou.'), h('button', { click: () => void go() }, 'Tentar de novo')),
    h('div', { class: 'grade' },
      h('div', { class: 'coluna larga' },
        panel('Contas', h('span', { class: 'nota' }, 'últimas 12 semanas'),
          h('div', { class: 'destaque' }, h('strong', {}, value(o.profiles)), h('span', {}, fresh === null ? '' : `${n(fresh)} ${fresh === 1 ? 'nova' : 'novas'} no período`)),
          o.arrivals ? chart(byWeek(o.arrivals)) : empty('Não carregou.')),
        panel('Chegaram por último', link('Ver todas', () => void go('Pessoas')), o.newest?.length ? h('div', { class: 'lista' }, ...o.newest.map((p) => row(p, day(p.since)))) : empty(o.newest ? 'Ninguém ainda.' : 'Não carregou.'))),
      h('div', { class: 'coluna' },
        panel('Quem está usando', null,
          meter('Hoje', o.today, o.seen), meter('Em 7 dias', o.week, o.seen), meter('Em 30 dias', o.month, o.seen),
          h('p', { class: 'nota' }, o.seen === 0 ? 'Começa a contar quando as pessoas abrirem a versão nova do app.' : `${value(o.ios)} no iPhone, ${value(o.android)} no Android`)),
        panel('Planos', link('Ver', () => void go('Planos')),
          h('div', { class: 'par' }, h('div', {}, h('strong', {}, value(of('plus'))), h('span', {}, 'Plus')), h('div', {}, h('strong', {}, value(of('pro'))), h('span', {}, 'PRO'))),
          soon.length > 0 && h('p', { class: 'nota' }, `${soon.length === 1 ? '1 vence' : `${n(soon.length)} vencem`} nos próximos 30 dias`)),
        panel('Downloads', link(d ? 'Atualizar' : 'Preencher', () => downloads(d)),
          h('div', { class: 'par' }, h('div', {}, h('strong', {}, d ? n(d.ios) : '–'), h('span', {}, 'App Store')), h('div', {}, h('strong', {}, d ? n(d.android) : '–'), h('span', {}, 'Google Play'))),
          h('p', { class: 'nota' }, d ? `Digitado em ${day(d.at)}` : 'Copie das lojas quando o app for publicado.')),
        panel('Conteúdo', link('Ver denúncias', () => void go('Denúncias')), h('div', { class: 'par' }, h('div', {}, h('strong', {}, value(o.posts)), h('span', {}, 'Posts em 7 dias')), h('div', {}, h('strong', {}, value(o.reports)), h('span', {}, 'Denúncias abertas')))))),
  ];
}

// ---------- Pessoas ----------

async function people() {
  const GROUPS: Record<Group, string> = { recent: 'Recentes', plan: 'Com plano', owner: 'Donos' };
  let group: Group = 'recent';
  let turn = 0;
  const list = h('div', { class: 'lista' });
  const load = async () => {
    const mine = ++turn;
    const found = await readPeople(group, input.value).catch((e) => {
      if (mine === turn) list.replaceChildren(empty(wrong(e)));
    });
    if (!found || mine !== turn) return;
    const none = input.value.trim() ? 'Ninguém com esse nome ou @.' : 'Ninguém neste grupo.';
    list.replaceChildren(...(found.length === 0 ? [empty(none)] : found.map((p) => row(p, (p.suspension && 'Suspensa') || planText(p) || (p.lastAt ? `usou em ${day(p.lastAt)}` : `desde ${day(p.since)}`)))));
  };
  let wait = 0;
  const input = h('input', { type: 'search', placeholder: 'Nome ou @', 'aria-label': 'Buscar pessoa', autocomplete: 'off', input: () => {
    clearTimeout(wait);
    chips.hidden = input.value.trim() !== '';
    wait = window.setTimeout(() => void load(), 250);
  } });
  const chips = h('div', { class: 'fichas', role: 'group', 'aria-label': 'Mostrar' }, ...(Object.entries(GROUPS) as [Group, string][]).map(([id, label]) =>
    h('button', { 'aria-pressed': String(id === group), click: (e) => {
      group = id;
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      void load();
    } }, label)));
  await load();
  return [
    h('div', { class: 'busca' }, icon('search'), input), chips, h('section', { class: 'parte junta' }, list), h('p', { class: 'nota' }, 'Só aparece quem já salvou o perfil no app.'),
  ];
}

// ---------- Denúncias ----------

const many = (c: number, one: string, more: string) => `${n(c)} ${c === 1 ? one : more}`;
const reasonsOf = (c: Case) => [...new Set(c.reports.map((r) => r.reason))].join(', ');

async function reported() {
  const TABS = { open: 'Abertas', closed: 'Resolvidas', suspended: 'Contas suspensas' };
  let tab: keyof typeof TABS = 'open';
  let turn = 0;
  const list = h('div', { class: 'lista' });
  const card = (c: Case) => {
    const photo = c.content?.media[0]?.url;
    const outcome = c.reports[0].outcome;
    return h('button', { class: 'pessoa caso', click: () => void caseSheet(c), 'aria-label': `Abrir a denúncia contra ${c.author.name}` },
      face(c.author.name, c.author.photo),
      h('span', { class: 'quem' }, nameLine(c.author), h('span', { class: 'motivo' }, reasonsOf(c)), h('small', {}, c.content ? `${c.content.type}: ${c.content.text || 'sem texto'}` : 'Já foi apagado')),
      photo && h('img', { class: 'mini', src: photo, alt: '', loading: 'lazy' }),
      h('span', { class: 'ponta' }, outcome ? h('b', {}, outcome === 'suspended' ? 'Suspensa' : 'Arquivada') : c.reports.length > 1 && h('b', {}, many(c.reports.length, 'denúncia', 'denúncias')), h('small', {}, day(c.reports[0].at))));
  };
  const load = async () => {
    const mine = ++turn;
    const rows = await (tab === 'suspended'
      ? readSuspended().then((all) => all.map((p) => row(p, p.suspension!.until ? `até ${day(p.suspension!.until)}` : 'sem prazo')))
      : readCases(tab === 'open').then((all) => all.map(card))
    ).catch((e) => [empty(wrong(e))]);
    if (mine === turn) list.replaceChildren(...(rows.length ? rows : [empty({ open: 'Nenhuma denúncia aberta.', closed: 'Nenhuma resolvida ainda.', suspended: 'Nenhuma conta suspensa.' }[tab])]));
  };
  const chips = h('div', { class: 'fichas', role: 'group', 'aria-label': 'Mostrar' }, ...(Object.entries(TABS) as [keyof typeof TABS, string][]).map(([id, label]) =>
    h('button', { 'aria-pressed': String(id === tab), click: (e) => {
      tab = id;
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      list.replaceChildren(empty('Carregando'));
      void load();
    } }, label)));
  await load();
  return [chips, h('section', { class: 'parte junta' }, list)];
}

/** A denúncia inteira: o que foi publicado, quem denunciou e o que já houve com a conta. */
async function caseSheet(c: Case) {
  const more = await readCase(c).catch((e) => {
    say(wrong(e) || 'Não deu para abrir.');
    return null;
  });
  if (!more) return;
  const { content, author } = c;
  dialog(`Denúncia contra ${author.name}`, true, (work) => [
    h('div', { class: 'cabeca' }, h('div', {}, h('h2', {}, many(c.reports.length, 'denúncia', 'denúncias')), h('small', {}, reasonsOf(c)))),
    h('section', { class: 'publicado' },
      row(author, content?.at ? dayTime(content.at) : null),
      content
        ? h('p', { class: 'texto' }, content.text || 'Sem texto')
        : h('p', { class: 'nota' }, 'A pessoa já apagou o que foi denunciado.'),
      content && content.media.length > 0 && h('div', { class: 'midias' }, ...content.media.map((m) => h('a', { href: m.video || m.url, target: '_blank', rel: 'noreferrer', class: m.video ? 'video' : undefined, 'aria-label': m.video ? 'Abrir o vídeo' : 'Abrir a foto' }, h('img', { src: m.url, alt: '' })))),
      content && h('small', {}, [content.type, content.place, content.followersOnly && 'Só seguidores'].filter(Boolean).join(' · '))),
    h('section', {}, h('h3', {}, 'Quem denunciou'), h('ul', { class: 'linhas' }, ...c.reports.map((r) => {
      const who = more.reporters.get(r.reporterId);
      return h('li', {}, h('div', {}, h('b', {}, who?.name ?? 'Conta'), who?.username && h('small', {}, `@${who.username}`), h('span', {}, r.reason)), h('time', {}, dayTime(r.at)));
    }))),
    h('section', {}, h('h3', {}, 'Sobre a conta'), h('dl', {}, fact('No app desde', day(author.since)), fact('Último uso', day(author.lastAt)), fact('Denúncias recebidas', n(more.received)), fact('Situação', stateOf(author))),
      more.past.length > 0 && h('ul', { class: 'linhas' }, ...more.past.map((e) => h('li', {}, h('div', {}, h('span', {}, e.detail), h('small', {}, `por ${e.byName}`)), h('time', {}, day(e.at)))))),
    h('div', { class: 'acoes' },
      author.badge !== 'owner' && h('button', { class: 'forte vermelho', click: () => suspendSheet(author, c.reports[0].reason) }, author.suspension ? 'Mudar a suspensão' : 'Suspender a conta'),
      !c.reports[0].outcome && h('button', { click: () => work(async () => {
        await dismiss(me(), c);
        say('Denúncia arquivada');
      }) }, 'Arquivar, está tudo certo')),
  ]);
}

const stateOf = (p: Person) => (p.suspension ? `Suspensa ${p.suspension.until ? `até ${day(p.suspension.until)}` : 'sem prazo'}` : 'Ativa');

/** Por quanto tempo, se pode criar outra conta e o motivo, que a pessoa lê no app. */
function suspendSheet(p: Person, reason = '') {
  const had = p.suspension;
  const pickers = { term: options<Term>('Por quanto tempo', 'prazo', TERMS, had ? (had.until ? 'custom' : 'never') : 'week'), again: options('Conta nova', 'outra', { yes: 'Pode criar outra', no: 'Não pode criar outra' }, had?.again === false ? 'no' : 'yes') };
  const date = dateField();
  if (had?.until) date.input.value = isoDay(had.until);
  const why = h('textarea', { name: 'motivo', maxlength: '300', rows: '3', required: true });
  why.value = had?.reason || reason;
  const end = h('p', { class: 'nota' });
  dialog(`Suspender ${p.name}`, false, (work) => {
    const form = h('form', { submit: (e) => {
      e.preventDefault();
      const { until, again } = chosen();
      work(async () => {
        if (until === undefined) return 'Escolha uma data a partir de amanhã.';
        if (!why.value.trim()) return 'Escreva o motivo.';
        await suspend(me(), p, { until, again, reason: why.value.trim() });
        say(`A conta de ${p.name} foi suspensa`);
      });
    } }, pickers.term, date.row, pickers.again, h('label', { class: 'campo' }, 'Motivo, que a pessoa vai ler', why), end, h('button', { class: 'forte vermelho' }, had ? 'Salvar' : 'Suspender a conta'));
    function chosen() {
      const data = new FormData(form);
      const term = data.get('prazo') as Term;
      return { term, again: data.get('outra') === 'yes', until: termEnd(term, new Date(), date.input.value) };
    }
    const refresh = () => {
      const { term, again } = chosen();
      date.row.hidden = term !== 'custom';
      end.textContent = again
        ? 'A conta não abre, e os posts dela somem para os outros.'
        : 'A conta não abre, e os posts dela somem para os outros. O e-mail e o celular dela não criam outra enquanto durar.';
    };
    form.addEventListener('input', refresh);
    refresh();
    return [h('h2', {}, `Suspender ${p.name}`), form];
  });
}

// ---------- Planos ----------

async function plans() {
  const now = new Date();
  const all = await readSubscribers();
  const live = all.filter((p) => isActive(p.subscription!, now));
  const over = all.filter((p) => !isActive(p.subscription!, now));
  const line = (p: Person) => row(p, h('span', {}, h('b', {}, p.subscription!.plan === 'pro' ? 'PRO' : 'Plus'), h('small', {}, p.subscription!.until ? `${isActive(p.subscription!, now) ? 'até' : 'venceu em'} ${day(p.subscription!.until)}` : 'vitalício')));
  const group = (plan: Plan) => {
    const list = live.filter((p) => p.subscription!.plan === plan);
    return panel(PLANS[plan], h('span', { class: 'conta' }, n(list.length)), list.length ? h('div', { class: 'lista' }, ...list.map(line)) : empty('Ninguém ainda.'));
  };
  return [
    h('div', { class: 'metades' }, group('plus'), group('pro')),
    over.length > 0 && panel('Vencidos', h('span', { class: 'conta' }, n(over.length)), h('div', { class: 'lista' }, ...over.map(line))),
    h('p', { class: 'nota' }, 'Para dar um plano, abra a pessoa em Pessoas.'),
  ];
}

// ---------- Monitoramento ----------

const CLOUD: Record<CloudFault, string> = {
  expired: 'A autorização do Google venceu. Conecte de novo.',
  scope: 'Faltou marcar a permissão de monitoramento na janela do Google. Conecte de novo e marque a caixa.',
  off: 'O monitoramento está desligado neste projeto do Google. Ligue uma vez, espere um minuto e conecte de novo.',
  denied: 'Esta conta do Google não tem acesso ao projeto. Conecte com a conta que criou o projeto no Firebase.',
  other: 'O Google não respondeu como devia. Tente de novo.',
};
const cloudWrong = (e: unknown) => {
  console.error('nuvem', e);
  return CLOUD[e instanceof CloudError ? e.code : 'other'];
};
const share = (v: number, of: number) => `${n(v)} de ${n(of)}`;

async function link2cloud(access: 'read' | 'write') {
  try {
    await connect(access);
    return true;
  } catch (e) {
    if (!/popup-closed|cancelled-popup/.test(codeOf(e))) say(/popup-blocked/.test(codeOf(e)) ? 'O navegador bloqueou a janela do Google. Libere e tente de novo.' : cloudWrong(e));
    return false;
  }
}

async function monitor() {
  const now = new Date();
  const [services, cloud] = await Promise.all([testServices(), connected() ? readCloud(now) : null]);
  const numbers = cloud && !('fault' in cloud) ? cloud.numbers : null;
  const alerts = cloud && !('fault' in cloud) ? cloud.alerts : null;
  const down = services.filter((s) => !s.ok);
  const used = numbers?.stored.at(-1)?.value ?? null;
  const lately = (points: Point[] | null | undefined) => (points ? total(points.filter((p) => p.to.getTime() > now.getTime() - 86_400_000)) : null);
  const day24 = { reads: lately(numbers?.reads), writes: lately(numbers?.writes), deletes: lately(numbers?.deletes), errors: lately(numbers?.errors), denied: lately(numbers?.denied) };

  const open = alerts?.history.filter((a) => a.to === null) ?? [];
  const bad = [...down.map((s) => `${s.name} sem resposta`), ...open.filter((a) => a.serious).map((a) => a.title)];
  const watch = [
    ...open.filter((a) => !a.serious).map((a) => a.title),
    used !== null && used >= FREE.stored * NEAR && ALARMS.full.title,
    (['reads', 'writes', 'deletes'] as const).some((k) => (day24[k] ?? 0) >= FREE[k] * NEAR) && ALARMS.usage.title,
    (day24.errors ?? 0) > 0 && many(day24.errors!, 'pedido com erro em 24 horas', 'pedidos com erro em 24 horas'),
  ].filter((t) => t !== false);
  const state = bad.length ? 'mal' : watch.length ? 'atencao' : 'bem';
  const all = [...new Set([...bad, ...watch])];

  return [
    h('div', { class: `estado ${state}`, role: 'status' }, icon(state === 'bem' ? 'check' : 'alert'), h('div', {}, h('h2', {}, state === 'bem' ? (numbers ? 'Tudo funcionando' : 'Os serviços estão respondendo') : state === 'mal' ? 'Algo está com problema' : 'Funcionando, com atenção'), all.length > 0 && h('p', {}, all.join(' · '))), h('small', {}, `às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`)),
    h('div', { class: 'grade' },
      h('div', { class: 'coluna larga' }, ...(numbers ? numberPanels(numbers, now, used) : [cloudDoor(cloud && 'fault' in cloud ? cloud.fault : null)]), alerts && alertPanel(alerts)),
      h('div', { class: 'coluna' },
        panel('Agora', null, h('ul', { class: 'linhas' }, ...services.map((s) => h('li', {}, h('div', { class: s.ok ? 'sinal' : 'sinal mal' }, icon(s.ok ? 'check' : 'alert'), s.name), h('time', {}, s.ok ? `${n(s.ms)} ms` : 'Sem resposta'))))),
        numbers && panel('Uso em 24 horas', h('span', { class: 'nota' }, 'da cota grátis'),
          ...([['Leituras', 'reads'], ['Gravações', 'writes'], ['Exclusões', 'deletes']] as const).map(([label, k]) => { const v = day24[k]; return meter(label, v, FREE[k], v === null ? '–' : share(v, FREE[k])); })),
        numbers && panel('Saúde do banco', h('span', { class: 'nota' }, '24 horas'),
          h('dl', {}, fact('Pedidos com erro', value(day24.errors)), fact('Acessos recusados', value(day24.denied)), fact('Resposta do banco', numbers.latency?.length ? `${n(Math.round(numbers.latency.at(-1)!.value * 1000))} ms` : ''), fact('Fotos e vídeos', numbers.files?.length ? sizeText(numbers.files.at(-1)!.value) : ''))))),
  ];
}

async function readCloud(now: Date): Promise<{ numbers: Numbers; alerts: Alerts } | { fault: CloudFault }> {
  try {
    if (canWrite()) await sweepTest(now);
    const [numbers, alerts] = await Promise.all([readNumbers(now), readAlerts()]);
    return { numbers, alerts };
  } catch (e) {
    console.error('nuvem', e);
    const fault = e instanceof CloudError ? e.code : 'other';
    // Com outra conta ou com a permissão marcada, a próxima tentativa pode passar.
    if (fault !== 'other') disconnect();
    return { fault };
  }
}

/** Antes de conectar, ou quando a conexão não serve. */
function cloudDoor(fault: CloudFault | null) {
  const enter = h('button', { class: 'forte', click: async () => {
    enter.disabled = true;
    if (fault === 'other' || (await link2cloud('read'))) void go();
    enter.disabled = false;
  } }, fault === 'other' ? 'Tentar de novo' : 'Conectar com o Google');
  return panel('Números do banco', null, h('div', { class: 'convite' },
    h('p', {}, fault ? CLOUD[fault] : 'O espaço usado, os acessos, os erros e os alertas ficam no Google. Conecte com a conta que criou o projeto no Firebase.'),
    h('div', {}, fault === 'off' && h('a', { class: 'botao', href: `https://console.cloud.google.com/apis/library/monitoring.googleapis.com?project=${encodeURIComponent(project())}`, target: '_blank', rel: 'noreferrer' }, 'Ligar no Google'), enter)));
}

function numberPanels(numbers: Numbers, now: Date, used: number | null) {
  const sizes = byDay(numbers.stored, now, DAYS, 'last');
  const unit = unitOf(Math.max(1, ...sizes.map((d) => d.count)));
  const bars = (days: { from: Date; count: number }[], size = 1): Bar[] => days.map((d, i) => ({ count: d.count / size, span: short(d.from), tick: i % 2 ? '' : short(d.from) }));
  const fill = daysToFill(numbers.stored, FREE.stored);
  return [
    panel('Espaço do banco', h('span', { class: 'nota' }, `últimos ${DAYS} dias`),
      used === null
        ? empty('O Google ainda não mediu. Volte em alguns minutos.')
        : h('div', { class: 'medidas' },
            h('div', { class: 'destaque' }, h('strong', {}, sizeText(used)), h('span', {}, `${(used / FREE.stored).toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 })} da cota grátis de 1 GB`)),
            track(used, FREE.stored, true),
            chart(bars(sizes, unit.size), (v) => sizeText(v * unit.size)),
            h('p', { class: 'nota' }, `Em ${unit.name}. ${used >= FREE.stored ? 'A cota grátis acabou.' : fill === null ? 'Sem crescimento que dê para medir.' : `No ritmo destes dias, enche a cota em ${spanText(fill)}.`} No plano grátis do Firebase, o banco para de gravar ao encher. No pago, o que passar é cobrado.`))),
    panel('Leituras por dia', h('span', { class: 'nota' }, `cota grátis: ${n(FREE.reads)}`), numbers.reads ? chart(bars(byDay(numbers.reads, now, DAYS, 'sum'))) : empty('Não carregou.')),
  ];
}

const DOING = 'Mexendo nos alertas. Pode levar alguns segundos.';
/** Quem recebe, o que avisa e o que já avisou. Mudar pede uma autorização maior, na hora. */
function alertPanel(alerts: Alerts) {
  const live = alerts.people.length > 0;
  const change = (done: string, detail: string, job: () => Promise<void>) => async (e: Event) => {
    e.preventDefault();
    if (!canWrite() && !(await link2cloud('write'))) return;
    const buttons = [...box.querySelectorAll<HTMLButtonElement>('button')];
    buttons.forEach((b) => (b.disabled = true));
    say(DOING);
    try {
      await job();
      say(done);
      await noteAlerts(me(), detail).catch((x) => console.error('painel', codeOf(x)));
    } catch (x) {
      say(cloudWrong(x));
    }
    void go();
  };
  const input = h('input', { type: 'email', required: true, autocomplete: 'email', maxlength: '120', 'aria-label': 'E-mail que recebe os alertas', placeholder: live ? 'Outro e-mail' : 'Seu e-mail' });
  if (!alerts.people.some((p) => p.email === current?.email)) input.value = current?.email ?? '';
  const add = h('form', { class: 'junto', submit: (e) => void change('Alertas ligados para este e-mail', 'E-mail incluído nos alertas', () => addEmail(input.value.trim()))(e) }, input, h('button', { class: live ? undefined : 'forte' }, live ? 'Incluir' : 'Ligar'));
  const missing = live && alerts.on.length < ALARM_IDS.length;
  const box: HTMLElement = panel('Alertas por e-mail', live && h('span', { class: 'conta' }, 'Ligados'),
    live && h('ul', { class: 'linhas pessoas' }, ...alerts.people.map((p) => h('li', {}, h('div', { class: 'email' }, p.email, p.waiting && h('span', {}, 'O Google pede para confirmar este e-mail')), h('button', { class: 'liso', 'aria-label': `Tirar ${p.email}`, click: (e) => void change('E-mail retirado', 'E-mail retirado dos alertas', () => removeEmail(p.id))(e) }, 'Tirar')))),
    add,
    h('ul', { class: 'avisos' }, ...ALARM_IDS.map((id) => h('li', {}, h('b', {}, ALARMS[id].title), h('span', {}, ALARMS[id].about)))),
    missing && h('button', { class: 'forte', click: (e) => void change('Alertas completos', 'Alertas refeitos', () => addEmail(alerts.people[0].email))(e) }, 'Completar os alertas'),
    live && h('button', { disabled: alerts.testing, click: (e) => void change('Pedido. Chega em até 10 minutos; veja também o spam.', 'E-mail de teste dos alertas', sendTest)(e) }, alerts.testing ? 'Teste pedido' : 'Enviar um e-mail de teste'),
    alerts.history.length > 0 && h('div', {}, h('h3', {}, 'Últimos avisos'), h('ul', { class: 'linhas' }, ...alerts.history.map((a) => h('li', {}, h('div', {}, a.title, a.to === null && h('span', {}, 'Ainda aberto')), h('time', {}, dayTime(a.from)))))));
  box.classList.add('alertas');
  return box;
}

// ---------- IA ----------

const choice = <T extends string>(name: string, label: string, all: Record<T, string>, now: T) =>
  h('select', { name, 'aria-label': label }, ...(Object.entries(all) as [T, string][]).map(([v, text]) => h('option', { value: v, selected: v === now }, text)));

/** Faz uma mudança a partir da página, com o botão parado. Não recarrega a página: o outro formulário pode ter algo por salvar. */
async function act(button: HTMLButtonElement, done: string, job: () => Promise<unknown>) {
  button.disabled = true;
  try {
    await job();
    say(done);
  } catch (e) {
    console.error('painel', codeOf(e) || e);
    button.disabled = false;
    say(codeOf(e) === 'permission-denied' ? 'O banco recusou. Publique as regras e entre de novo.' : 'Não deu para salvar. Confira a internet.');
  }
}

const INSTALL = 'curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/ponte/instalar.sh | bash';
const LOOK_MS = 5000;
const keysLink = () => h('a', { href: 'https://platform.claude.com/settings/keys', target: '_blank', rel: 'noreferrer' }, 'Crie a chave na Anthropic');
const copyRow = (label: string, v: string) => h('div', { class: 'copiar' }, h('span', {}, label), h('code', {}, v),
  h('button', { type: 'button', 'aria-label': `Copiar: ${label}`, click: () => void navigator.clipboard.writeText(v).then(() => say('Copiado'), () => say('Selecione e copie à mão.')) }, 'Copiar'));
/** A chave vai direto para a VPS: o painel nunca a vê. */
const keySheet = () => dialog('Chave da API', false, () => [h('h2', {}, 'Colocar a chave da API'), h('p', {}, '1. ', keysLink(), ' e copie.'), copyRow('2. No terminal da VPS, cole o comando', INSTALL),
  h('p', {}, '3. Quando ele pedir o código do painel, só aperte Enter. Quando pedir a chave, cole a chave.'), h('p', { class: 'nota' }, 'A chave fica só na VPS. Não mande para ninguém.')]);

/** O código aparece só aqui. A janela espera a VPS dar o primeiro sinal e se fecha. */
function linkSheet(code: string, linked: (b: Bridge) => void) {
  const state = h('p', { class: 'nota', role: 'status' }, 'Esperando a VPS');
  dialog('Conectar a VPS', false, () => [h('h2', {}, 'Conectar a VPS'), copyRow('1. No terminal da VPS, cole o comando', INSTALL), copyRow('2. Quando ele pedir, cole o código', code), h('p', {}, '3. Depois ele pede a chave da API. ', keysLink(), ' e cole lá.'), h('p', { class: 'nota' }, 'O código só aparece agora. Não mande o código nem a chave para ninguém.'), state]);
  const look = async () => {
    if (!state.isConnected || !current) return;
    const seen = await readBridge().catch(() => null);
    if (!state.isConnected) return;
    if (!seen?.at) return void setTimeout(() => void look(), LOOK_MS);
    document.querySelectorAll('dialog').forEach((d) => d.close());
    say('VPS conectada');
    linked(seen);
  };
  setTimeout(() => void look(), LOOK_MS);
}

function vps(first: Bridge) {
  const box = h('div');
  const show = (b: Bridge): void => box.replaceChildren(vpsPanel(b, show, async () => show(await readBridge())));
  show(first);
  return box;
}

function vpsPanel(b: Bridge, show: (b: Bridge) => void, again: () => Promise<void>) {
  const up = alive(b.at, new Date());
  const link = (label: string, strong: boolean) => h('button', { type: 'button', class: strong ? 'forte' : undefined, click: (e) => void act(e.currentTarget as HTMLButtonElement, '', async () => {
    linkSheet(await linkBridge(me()), show);
    await again();
  }) }, label);
  const sign = (ok: boolean, text: string) => h('p', { class: ok ? 'sinal' : 'sinal mal' }, icon(ok ? 'check' : 'alert'), text);
  if (!b.linked) return panel('Claude CLI na VPS', null, h('div', { class: 'convite' }, h('p', {}, 'Conecte a VPS para ver se ela está ligada e escolher o modelo da CLI.'), h('div', {}, link('Conectar a VPS', true))));

  const applied = (v: Bridge) => v.now.model === v.choice.model && v.now.effort === v.choice.effort;
  const hint = h('small', {}, !up || applied(b) ? 'Só para vocês programarem' : 'Esperando a VPS aplicar');
  const look = async () => {
    if (!hint.isConnected || !current) return;
    const seen = await readBridge().catch(() => null);
    if (seen && applied(seen)) hint.textContent = 'Só para vocês programarem';
    else setTimeout(() => void look(), LOOK_MS);
  };
  if (up && !applied(b)) setTimeout(() => void look(), LOOK_MS);
  const save = h('button', { class: 'forte', disabled: true }, 'Salvar');
  const chosen = () => ({ model: model.value as CliModel, effort: effort.value as CliEffort });
  const model = choice<CliModel>('cli-modelo', 'Modelo da CLI', CLI_MODELS, b.choice.model);
  const effort = choice<CliEffort>('cli-esforco', 'Esforço da CLI', CLI_EFFORTS, b.choice.effort);
  const form = h('form', { input: () => (save.disabled = chosen().model === b.choice.model && chosen().effort === b.choice.effort), submit: (e) => {
    e.preventDefault();
    void act(save, 'Salvo. Vale nas próximas conversas da CLI.', () => saveCli(me(), chosen()).then(again));
  } }, h('div', { class: 'funcao' }, h('div', {}, h('b', {}, 'Modelo e esforço'), hint), model, effort), save);
  return panel('Claude CLI na VPS', null, h('div', { class: 'ligacao' },
    h('div', { class: 'sinais' }, sign(up, up ? 'VPS conectada' : b.at ? `VPS sem sinal desde ${dayTime(b.at)}` : 'A VPS ainda não deu sinal'), up && sign(b.on, b.on ? `CLI ligada${b.version && `, versão ${b.version}`}` : 'CLI desligada')),
    form,
    h('div', { class: 'junto' }, link('Gerar outro código', false), h('button', { type: 'button', class: 'perigo', click: (e) => void act(e.currentTarget as HTMLButtonElement, 'VPS desligada do painel', () => unlinkBridge(me()).then(again)) }, 'Desconectar'))));
}

/** Se a IA pode responder agora e, se não pode, o que fazer. */
function aiStatus(s: Awaited<ReturnType<typeof readAiState>>, link: Bridge, cap: number) {
  const card = (kind: 'bem' | 'atencao' | 'mal', title: string, about: string, key = false) =>
    h('div', { class: `estado ${kind}` }, icon(kind === 'bem' ? 'check' : 'alert'), h('div', {}, h('h2', {}, title), h('p', {}, about)), key && h('button', { type: 'button', click: keySheet }, 'Colocar a chave'));
  if (!link.linked) return card('atencao', 'A IA ainda não está conectada', 'Toque em Conectar a VPS, no fim desta página.');
  if (!s.at) return card('atencao', 'Falta ligar a IA na VPS', 'Rode a instalação de novo e cole a chave da API.', true);
  if (!alive(s.at, new Date())) return card('mal', 'A IA está sem sinal', `Desde ${dayTime(s.at)}. Veja se a VPS está ligada.`);
  if (s.key === 'sem-chave') return card('atencao', 'Falta a chave da API', 'A VPS está ligada e esperando a chave.', true);
  if (s.key === 'recusada') return card('mal', 'A Anthropic recusou a chave', 'Crie outra e coloque na VPS.', true);
  if (s.key === 'sem-rede') return card('mal', 'A VPS não alcança a Anthropic', 'Ela tenta de novo sozinha a cada 10 minutos.');
  return card('bem', 'IA conectada', `${dollars(s.spent / 1_000_000)} de ${dollars(cap)} neste mês.`);
}

const WAIT_MS = 115_000;
/** Uma pergunta de verdade, com o modelo e o esforço salvos da função escolhida. */
function aiTest() {
  const out = h('div', { class: 'resposta', role: 'status' });
  const send = h('button', { class: 'forte' }, 'Perguntar');
  const prompt = h('textarea', { name: 'pergunta', rows: '2', maxlength: String(PROMPT_MAX), required: true, 'aria-label': 'Pergunta', placeholder: 'Pergunte algo ao Leon' });
  const job = choice<Job>('teste-funcao', 'Testar com o modelo de', JOBS, 'photo');
  return panel('Testar a IA', null, h('form', { class: 'teste', submit: (e) => {
    e.preventDefault();
    send.disabled = true;
    out.replaceChildren(h('p', { class: 'nota' }, 'O Leon está pensando'));
    testAi(me(), job.value as Job, prompt.value.trim(), WAIT_MS).then((a) => {
      if (!a) return out.replaceChildren(h('p', { class: 'erro' }, 'A VPS não respondeu. Confira se ela está ligada.'));
      const cents = `US$ ${(a.cost / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`;
      out.replaceChildren(h('p', { class: a.fail ? 'erro' : 'fala' }, a.fail || a.text), a.model && h('p', { class: 'nota' }, `${a.model}, ${cents}, ${(a.ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`) || '');
    }, (x) => {
      console.error('painel', codeOf(x) || x);
      out.replaceChildren(h('p', { class: 'erro' }, codeOf(x) === 'permission-denied' ? 'O banco recusou. Publique as regras e entre de novo.' : 'Não deu para perguntar. Confira a internet.'));
    }).finally(() => (send.disabled = false));
  } }, prompt, h('div', { class: 'junto' }, job, send), out));
}

async function ai() {
  const [first, link, state] = await Promise.all([readAi(), readBridge(), readAiState()]);
  let saved = first;
  const amount = (name: string, label: string, v: number, most: number) =>
    h('label', { class: 'campo' }, label, h('input', { type: 'number', name, min: '0', max: String(most), step: '1', required: true, inputmode: 'numeric', value: String(v) }));
  const costs = Object.fromEntries(JOB_IDS.map((id) => [id, h('small')])) as Record<Job, HTMLElement>;
  const save = h('button', { class: 'forte' }, 'Salvar');
  const form = h('form', { class: 'ia', submit: (e) => {
    e.preventDefault();
    const to = chosen();
    void act(save, 'Configurações da IA salvas', async () => {
      await saveAi(me(), to, changes(saved, to));
      saved = to;
    }).then(refresh);
  } },
  panel('IA do aplicativo', null,
    h('div', { class: 'funcoes' }, ...JOB_IDS.map((id) => h('div', { class: 'funcao' }, h('div', {}, h('b', {}, JOBS[id]), costs[id]),
      choice<Model>(`${id}-modelo`, `Modelo: ${JOBS[id]}`, MODELS, saved[id].model), choice<Effort>(`${id}-esforco`, `Esforço: ${JOBS[id]}`, EFFORTS, saved[id].effort)))),
    h('p', { class: 'nota' }, 'Custo estimado no esforço médio. Um esforço maior custa mais.')),
  panel('Limites', null, h('div', { class: 'limites' }, amount('plus', 'Fotos por mês no Plus', saved.photosPlus, MOST.photos), amount('pro', 'Fotos por mês no PRO', saved.photosPro, MOST.photos), amount('dietas', 'Dietas novas por mês, por pessoa', saved.diets, MOST.diets), amount('teto', 'Teto de gasto por mês, em US$', saved.cap, MOST.cap))),
  save);
  function chosen(): Settings {
    const data = new FormData(form);
    const job = (id: Job) => ({ model: data.get(`${id}-modelo`) as Model, effort: data.get(`${id}-esforco`) as Effort });
    return { photo: job('photo'), diet: job('diet'), training: job('training'), photosPlus: Number(data.get('plus')), photosPro: Number(data.get('pro')), diets: Number(data.get('dietas')), cap: Number(data.get('teto')) };
  }
  const refresh = () => {
    const now = chosen();
    JOB_IDS.forEach((id) => (costs[id].textContent = `${dollars(perThousand(id, now[id].model))} a cada mil`));
    save.disabled = changes(saved, now) === '';
  };
  form.addEventListener('input', refresh);
  refresh();
  return [aiStatus(state, link, saved.cap), link.linked && alive(state.at, new Date()) && state.key === 'ok' && aiTest(), form, vps(link)];
}

// ---------- Registro ----------

async function log() {
  const all = await readLog();
  if (all.length === 0) return [empty('Nada mudou ainda.')];
  const days = new Map<string, Entry[]>();
  all.forEach((e) => days.set(day(e.at), [...(days.get(day(e.at)) ?? []), e]));
  return [...days].map(([date, entries]) => panel(date || 'Agora', null, h('ul', { class: 'registro' }, ...entries.map((e) => h('li', {},
    h('time', {}, e.at?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) ?? ''),
    h('div', {}, h('b', {}, e.targetName || 'Downloads'), h('span', {}, e.detail)),
    h('small', {}, `por ${e.byName}`))))));
}

// ---------- Janelas ----------

/** Uma janela: `side` abre a ficha na lateral. `work` faz a mudança, com os botões parados, e diz o que deu errado. */
function dialog(title: string, side: boolean, build: (work: (job: () => Promise<string | void>) => void) => Child[]) {
  const error = h('p', { class: 'erro', role: 'alert', hidden: true });
  const box: HTMLDialogElement = h('dialog', { class: side ? 'lado' : 'centro', 'aria-label': title, close: () => box.remove(), click: (e) => e.target === box && box.close() });
  const work = async (job: () => Promise<string | void>) => {
    const buttons = [...box.querySelectorAll('button')];
    buttons.forEach((b) => (b.disabled = true));
    let bad: string | void;
    try {
      bad = await job();
    } catch (e) {
      console.error('painel', codeOf(e) || e);
      bad = codeOf(e) === 'permission-denied' ? 'O banco recusou. Saia, entre de novo e tente outra vez.' : 'Não deu para salvar. Confira a internet.';
    }
    buttons.forEach((b) => (b.disabled = false));
    error.hidden = !bad;
    error.textContent = bad ?? '';
    if (bad) return;
    // Uma janela pode ter aberto a outra: com a mudança feita, todas mostrariam o que já não vale.
    document.querySelectorAll('dialog').forEach((d) => d.close());
    void go();
  };
  box.append(h('div', { class: 'dentro' }, h('button', { class: 'fechar', type: 'button', 'aria-label': 'Fechar', click: () => box.close() }, icon('close')), ...build((job) => void work(job)).filter((c): c is HTMLElement => c instanceof Node), error));
  document.body.append(box);
  box.showModal();
}

function downloads(now: Downloads | null) {
  const field = (label: string, v = 0) => {
    const input = h('input', { type: 'number', min: '0', step: '1', required: true, inputmode: 'numeric', value: String(v) });
    return { input, row: h('label', { class: 'campo' }, label, input) };
  };
  const [ios, android] = [field('App Store', now?.ios), field('Google Play', now?.android)];
  dialog('Downloads', false, (work) => [
    h('h2', {}, 'Downloads'),
    h('form', { submit: (e) => {
      e.preventDefault();
      work(async () => {
        await saveDownloads(me(), Math.trunc(Number(ios.input.value)), Math.trunc(Number(android.input.value)));
        say('Downloads atualizados');
      });
    } }, ios.row, android.row, h('button', { class: 'forte' }, 'Salvar')),
  ]);
}

const fact = (label: string, v: string) => h('div', {}, h('dt', {}, label), h('dd', {}, v || '–'));

const options = <T extends string>(title: string, name: string, all: Record<T, string>, first: T) =>
  h('fieldset', {}, h('legend', {}, title), ...(Object.entries(all) as [T, string][]).map(([v, label]) => h('label', { class: 'opcao' }, h('input', { type: 'radio', name, value: v, checked: v === first }), h('span', {}, label))));
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dateField() {
  const input = h('input', { type: 'date', name: 'dia', min: isoDay(new Date(Date.now() + 86_400_000)) });
  return { input, row: h('label', { class: 'campo' }, 'Vale até', input) };
}

/** A ficha da pessoa: quem é, o uso, o plano e a suspensão. */
function sheet(p: Person) {
  const had = p.subscription;
  const when = dateField();
  const end = h('p', { class: 'nota' });
  dialog(p.name, true, (work) => {
    const form = h('form', { submit: (e) => {
      e.preventDefault();
      const { plan, cycle, until } = chosen();
      work(async () => {
        if (until === undefined) return 'Escolha uma data a partir de amanhã.';
        await setPlan(me(), p, plan, cycle, until);
        say(`${p.name} agora tem o ${PLANS[plan]}`);
      });
    } },
    options<Plan>('Plano', 'plano', { plus: 'Plus', pro: 'PRO' }, had?.plan ?? 'plus'), options<Cycle>('Tempo', 'tempo', CYCLES, had?.cycle ?? 'month'), when.row, end,
    h('button', { class: 'forte' }, had ? 'Salvar plano' : 'Dar plano'),
    (had || p.badge === 'vip') && h('button', { type: 'button', class: 'perigo', click: () => work(async () => {
      await removePlan(me(), p);
      say(`${p.name} ficou sem plano`);
    }) }, 'Tirar plano'));
    function chosen() {
      const data = new FormData(form);
      const cycle = data.get('tempo') as Cycle;
      return { plan: data.get('plano') as Plan, cycle, until: untilOf(cycle, new Date(), String(data.get('dia') ?? '')) };
    }
    const refresh = () => {
      const { cycle, until } = chosen();
      when.row.hidden = cycle !== 'custom';
      end.textContent = until ? `A partir de hoje, até ${day(until)}.` : until === null ? 'Para sempre, até alguém tirar.' : '';
    };
    form.addEventListener('input', refresh);
    refresh();
    return [
      h('div', { class: 'cabeca' }, face(p.name, p.photo, true), h('div', {}, h('h2', {}, nameLine(p)), h('small', {}, p.username ? `@${p.username}` : 'Sem @'))),
      h('dl', {}, fact('No app desde', day(p.since)), fact('Último uso', day(p.lastAt)), fact('Celular', p.device), fact('Plano', planText(p) || 'Nenhum'), p.suspension && fact('Situação', stateOf(p)), p.suspension && fact('Conta nova', p.suspension.again ? 'Pode criar' : 'Não pode criar')),
      p.suspension && h('p', { class: 'nota' }, `Motivo: ${p.suspension.reason}`),
      form,
      p.badge !== 'owner' && h('div', { class: 'acoes risco' },
        p.suspension && h('button', { click: () => work(async () => {
          await restore(me(), p);
          say(`${p.name} pode usar o app de novo`);
        }) }, 'Reativar a conta'),
        h('button', { class: 'perigo', click: () => suspendSheet(p) }, p.suspension ? 'Mudar a suspensão' : 'Suspender a conta')),
    ];
  });
}

// ---------- Moldura ----------

const PAGES = { Início: { icon: 'home', show: home }, Pessoas: { icon: 'people', show: people }, Denúncias: { icon: 'flag', show: reported }, Planos: { icon: 'plans', show: plans }, IA: { icon: 'spark', show: ai }, Monitoramento: { icon: 'pulse', show: monitor }, Registro: { icon: 'log', show: log } } satisfies Record<string, { icon: Icon; show: () => Promise<Child[]> }>;
type Page = keyof typeof PAGES;
let page: Page = 'Início';
let visit = 0;

const nodes = (list: Child[]) => list.filter((c): c is Node => c instanceof Node);

function wrong(e: unknown) {
  console.error('painel', codeOf(e) || e);
  if (codeOf(e) === 'permission-denied') {
    leave('Entre de novo para continuar. Se repetir, publique as regras do banco.');
    return '';
  }
  return 'Não deu para carregar. Confira a internet e tente de novo.';
}

function frame(user: User) {
  const name = user.displayName || user.email || 'Dono';
  root.replaceChildren(h('div', { class: 'moldura' },
    h('aside', {},
      h('img', { class: 'logo', src: '/logo.png', alt: 'Fitmeleon' }),
      h('nav', { 'aria-label': 'Partes do painel' }, ...(Object.keys(PAGES) as Page[]).map((p) => h('button', { 'data-pagina': p, click: () => void go(p) }, icon(PAGES[p].icon), h('span', {}, p)))),
      h('div', { class: 'conta-aberta' }, h('div', {}, h('b', {}, name), h('small', {}, user.email ?? '')), h('button', { class: 'liso', 'aria-label': 'Sair', title: 'Sair', click: () => leave() }, icon('out')))),
    h('main', {}, h('header', {}, h('h1', {}), h('button', { class: 'liso', 'aria-label': 'Atualizar', title: 'Atualizar', click: () => void go() }, icon('again'))), h('div', { id: 'pagina' }))));
}

async function go(next = page) {
  if (!current) return;
  const user = current;
  const box = document.getElementById('pagina')!;
  const mine = ++visit;
  if (next !== page || !box.hasChildNodes()) {
    box.replaceChildren(empty('Carregando'));
    scrollTo(0, 0);
  }
  page = next;
  document.querySelector('main h1')!.textContent = page;
  document.querySelectorAll<HTMLElement>('nav button').forEach((b) => (b.dataset.pagina === page ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  const shown = await PAGES[next].show().catch((e): Child[] => [empty(wrong(e))]);
  if (mine === visit && current === user) box.replaceChildren(...nodes(shown));
}

async function start() {
  await open();
  for (const kind of ['pointerdown', 'keydown', 'scroll']) addEventListener(kind, stir, { passive: true });
  onAuthStateChanged(auth, async (user) => {
    document.querySelectorAll('dialog').forEach((d) => d.remove());
    current = null;
    if (!user) {
      clearTimeout(idle);
      disconnect();
      door(reason);
      reason = '';
      return;
    }
    root.replaceChildren(h('p', { class: 'espera' }, 'Conferindo o acesso'));
    try {
      if (!(await isOwner(user.uid))) return door('Esta conta não tem acesso. O código dela é:', user.uid);
    } catch {
      return door('Não deu para conferir o acesso. Confira a internet.');
    }
    await ownerSeals(user.uid).catch((e) => console.error('painel', codeOf(e)));
    if (auth.currentUser?.uid !== user.uid) return;
    current = user;
    page = 'Início';
    stir();
    frame(user);
    void go();
  });
}

start().catch(() => root.replaceChildren(h('p', { class: 'espera' }, 'O painel não abriu. Recarregue a página.')));
