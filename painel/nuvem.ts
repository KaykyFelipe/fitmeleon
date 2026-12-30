import { deleteApp, initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, getAdditionalUserInfo, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signInWithPopup, signOut } from 'firebase/auth';

import { auth } from './banco.ts';
import { ALARM_IDS, checkOf, MARK, METRIC, pointsOf, policyOf, testPolicy, type AlarmId, type Point } from './limites.ts';

/**
 * O Cloud Monitoring do Google, chamado direto do navegador. A autorização é pedida à parte, só nesta aba, vale cerca de uma hora
 * e fica só na memória. Quem confere se a conta pode ver o projeto é o próprio Google.
 */
type Access = 'read' | 'write';
const SCOPE: Record<Access, string> = { read: 'https://www.googleapis.com/auth/monitoring.read', write: 'https://www.googleapis.com/auth/monitoring' };
let pass: { token: string; access: Access } | null = null;

export const project = () => String(auth.app.options.projectId);
export const connected = () => pass !== null;
export const canWrite = () => pass?.access === 'write';
export const disconnect = () => void (pass = null);

/** Abre a janela do Google. A conta do projeto pode não ser a do app: por isso é uma entrada à parte, que não troca quem está no painel. */
export async function connect(access: Access) {
  const app = initializeApp(auth.app.options, 'nuvem');
  try {
    const side = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
    side.languageCode = 'pt-BR';
    const google = new GoogleAuthProvider();
    google.addScope(SCOPE[access]);
    google.setCustomParameters({ prompt: 'select_account' });
    const entered = await signInWithPopup(side, google);
    const token = GoogleAuthProvider.credentialFromResult(entered)?.accessToken;
    // Só interessava a autorização: uma conta que nunca usou o app não fica cadastrada nele.
    if (getAdditionalUserInfo(entered)?.isNewUser) await entered.user.delete().catch(() => {});
    else await signOut(side);
    if (!token) throw new CloudError('scope');
    pass = { token, access };
  } finally {
    await deleteApp(app);
  }
}

export type CloudFault = 'expired' | 'scope' | 'off' | 'denied' | 'other';
export class CloudError extends Error {
  code: CloudFault;
  constructor(code: CloudFault, message: string = code) {
    super(message);
    this.code = code;
  }
}

type Failure = { error?: { message?: string; details?: { reason?: string }[] } };
async function call<T>(path: string, query: Record<string, string | string[]> = {}, method = 'GET', body?: unknown): Promise<T> {
  if (!pass) throw new CloudError('expired');
  const url = new URL(`https://monitoring.googleapis.com/v3/${path}`);
  for (const [k, v] of Object.entries(query)) [v].flat().forEach((one) => url.searchParams.append(k, one));
  const answer = await fetch(url, { method, headers: { Authorization: `Bearer ${pass.token}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await answer.json().catch(() => ({}));
  if (answer.ok) return data as T;
  const { error } = data as Failure;
  const why = error?.details?.map((d) => d.reason) ?? [];
  if (answer.status === 401) {
    disconnect();
    throw new CloudError('expired');
  }
  throw new CloudError(why.includes('SERVICE_DISABLED') ? 'off' : why.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ? 'scope' : answer.status === 403 ? 'denied' : 'other', error?.message);
}
const home = () => `projects/${project()}`;

// ---------- Números ----------

type Series = { metric?: { labels?: Record<string, string> }; points?: Parameters<typeof pointsOf>[0] };
async function read(filter: string, now: Date, days: number, step: number, align: string, reduce: string): Promise<Point[]> {
  const { timeSeries = [] } = await call<{ timeSeries?: Series[] }>(`${home()}/timeSeries`, {
    filter,
    'interval.startTime': new Date(now.getTime() - days * 86_400_000).toISOString(),
    'interval.endTime': now.toISOString(),
    'aggregation.alignmentPeriod': `${step}s`,
    'aggregation.perSeriesAligner': align,
    'aggregation.crossSeriesReducer': reduce,
  });
  return pointsOf(timeSeries[0]?.points);
}

export const DAYS = 15;
const HOUR_S = 3600;
const DAY_S = 86_400;
/** As medidas do banco. Cada uma falha sozinha; se a primeira falhar pela autorização, ninguém passa. */
export async function readNumbers(now: Date) {
  const recent = (filter: string) => read(filter, now, 1, HOUR_S, 'ALIGN_SUM', 'REDUCE_SUM');
  const stored = await read(METRIC.stored, now, DAYS, HOUR_S, 'ALIGN_MAX', 'REDUCE_SUM');
  const [reads, writes, deletes, errors, denied, latency, files] = (await Promise.allSettled([
    read(METRIC.reads, now, DAYS, HOUR_S, 'ALIGN_SUM', 'REDUCE_SUM'), recent(METRIC.writes), recent(METRIC.deletes), recent(METRIC.errors), recent(METRIC.denied),
    read(METRIC.latency, now, 1, DAY_S, 'ALIGN_DELTA', 'REDUCE_PERCENTILE_95'),
    // Medido uma vez por dia, com atraso.
    read(METRIC.files, now, DAYS, DAY_S, 'ALIGN_MAX', 'REDUCE_SUM'),
  ])).map((r) => {
    if (r.status === 'fulfilled') return r.value;
    console.error('nuvem', r.reason);
    return null;
  });
  return { stored, reads, writes, deletes, errors, denied, latency, files };
}
export type Numbers = Awaited<ReturnType<typeof readNumbers>>;

// ---------- Alertas ----------

type Policy = { name: string; userLabels?: Record<string, string>; creationRecord?: { mutateTime?: string } };
type Channel = { name: string; labels?: { email_address?: string }; verificationStatus?: string };
type Check = { name: string; userLabels?: Record<string, string> };
type Incident = { name: string; state?: string; openTime?: string; closeTime?: string; policy?: { displayName?: string; severity?: string; userLabels?: Record<string, string> } };

const OURS = `user_labels.painel="${MARK.painel}"`;
const idOf = (p: Policy) => p.userLabels?.alerta ?? '';
const TEST = 'teste';
/** Depois disso, o e-mail de teste já saiu, e o alerta dele pode ir embora. */
const TESTED_MS = 15 * 60_000;

const channels = async () => (await call<{ notificationChannels?: Channel[] }>(`${home()}/notificationChannels`, { filter: OURS, pageSize: '100' })).notificationChannels ?? [];
const policies = async () => (await call<{ alertPolicies?: Policy[] }>(`${home()}/alertPolicies`, { filter: OURS, pageSize: '100' })).alertPolicies ?? [];
const checks = async () => ((await call<{ uptimeCheckConfigs?: Check[] }>(`${home()}/uptimeCheckConfigs`, { pageSize: '100' })).uptimeCheckConfigs ?? []).filter((c) => c.userLabels?.painel === MARK.painel);

export type Alerts = {
  people: { id: string; email: string; waiting: boolean }[];
  on: AlarmId[];
  testing: boolean;
  /** Os últimos avisos, com os que ainda estão abertos na frente. */
  history: { title: string; serious: boolean; from: Date | null; to: Date | null }[];
};
export async function readAlerts(): Promise<Alerts> {
  const [people, rules, past] = await Promise.all([channels(), policies(), call<{ alerts?: Incident[] }>(`${home()}/alerts`, { pageSize: '50' })]);
  const date = (t: string | undefined) => (t ? new Date(t) : null);
  return {
    people: people.map((c) => ({ id: c.name, email: c.labels?.email_address ?? '', waiting: c.verificationStatus === 'UNVERIFIED' })),
    on: ALARM_IDS.filter((id) => rules.some((p) => idOf(p) === id)),
    testing: rules.some((p) => idOf(p) === TEST),
    history: (past.alerts ?? [])
      .filter((a) => a.policy?.userLabels?.painel === MARK.painel && a.policy.userLabels.alerta !== TEST)
      .map((a) => ({ title: (a.policy?.displayName ?? '').replace(/^Fitmeleon: /, ''), serious: a.policy?.severity === 'CRITICAL', from: date(a.openTime), to: a.state === 'OPEN' ? null : date(a.closeTime) }))
      .sort((a, b) => Number(b.to === null) - Number(a.to === null) || (b.from?.getTime() ?? 0) - (a.from?.getTime() ?? 0))
      .slice(0, 5),
  };
}

const remove = (name: string, query = {}) => call(name, query, 'DELETE');

/**
 * Deixa os alertas como têm de ser: um de cada, para todos os e-mails. Pode repetir sem duplicar, e conserta o que ficou pela metade.
 * Um de cada vez: o Google recusa mudanças ao mesmo tempo no mesmo projeto.
 */
async function arrange(to: string[]) {
  const check = (await checks())[0] ?? (await call<Check>(`${home()}/uptimeCheckConfigs`, {}, 'POST', checkOf(project())));
  const now = await policies();
  for (const id of ALARM_IDS) {
    const [mine, ...extra] = now.filter((p) => idOf(p) === id);
    const wanted = policyOf(id, check.name.split('/').pop()!, to);
    if (mine) await call(mine.name, {}, 'PATCH', { ...wanted, name: mine.name });
    else await call(`${home()}/alertPolicies`, {}, 'POST', wanted);
    for (const p of extra) await remove(p.name);
  }
}

export async function addEmail(email: string) {
  const all = await channels();
  if (!all.some((c) => c.labels?.email_address?.toLowerCase() === email.toLowerCase())) {
    all.push(await call<Channel>(`${home()}/notificationChannels`, {}, 'POST', { type: 'email', displayName: `Fitmeleon: ${email}`, labels: { email_address: email }, userLabels: MARK, enabled: true }));
  }
  await arrange(all.map((c) => c.name));
}

/** Sem ninguém para avisar, os alertas e a checagem também saem. */
export async function removeEmail(id: string) {
  const left = (await channels()).filter((c) => c.name !== id);
  if (left.length > 0) await arrange(left.map((c) => c.name));
  else {
    for (const p of await policies()) await remove(p.name);
    for (const c of await checks()) await remove(c.name);
  }
  await remove(id, { force: 'true' });
}

export async function sendTest() {
  for (const p of (await policies()).filter((p) => idOf(p) === TEST)) await remove(p.name);
  await call(`${home()}/alertPolicies`, {}, 'POST', testPolicy((await channels()).map((c) => c.name)));
}

/** O alerta de teste some sozinho na próxima vez que um dono abrir a aba. */
export async function sweepTest(now: Date) {
  for (const p of (await policies()).filter((p) => idOf(p) === TEST)) {
    if (now.getTime() - new Date(p.creationRecord?.mutateTime ?? 0).getTime() > TESTED_MS) await remove(p.name);
  }
}
