/** O que o Monitoramento mede, os limites e os alertas, sem tela nem rede. */
export const GB = 1024 ** 3;
/** A cota grátis do Firestore: o espaço do banco e o uso por dia. */
export const FREE = { stored: GB, reads: 50_000, writes: 20_000, deletes: 20_000 };
/** A partir daqui, o uso pede atenção. */
export const NEAR = 0.8;
/** Fotos e vídeos não têm teto: este é só o aviso de que estão crescendo. */
const FILES_NOTICE = 10 * GB;
const ERRORS_NOTICE = 10;
const DENIED_NOTICE = 100;

const DB = 'resource.type="firestore.googleapis.com/Database"';
const metric = (name: string, resource: string, more = '') => `metric.type="${name}" AND ${resource}${more}`;
/** Falhas do lado do servidor, inclusive a cota que acabou. Pedido recusado pelas regras não é falha. */
const FAILURES = ' AND metric.labels.response_code=monitoring.regex.full_match("(?i)(unavailable|internal|deadline_exceeded|resource_exhausted|data_loss|unknown)")';
export const METRIC = {
  stored: metric('firestore.googleapis.com/storage/data_and_index_storage_bytes', DB),
  reads: metric('firestore.googleapis.com/document/read_ops_count', DB),
  writes: metric('firestore.googleapis.com/document/write_ops_count', DB),
  deletes: metric('firestore.googleapis.com/document/delete_ops_count', DB),
  errors: metric('firestore.googleapis.com/api/request_count', DB, FAILURES),
  denied: metric('firestore.googleapis.com/rules/evaluation_count', DB, ' AND metric.labels.result="DENY"'),
  latency: metric('firestore.googleapis.com/api/request_latencies', DB),
  files: metric('storage.googleapis.com/storage/total_bytes', 'resource.type="gcs_bucket"'),
};

/** Um documento que não existe, mas que as regras deixam procurar: "não encontrado" prova que o banco e as regras respondem. */
export const PROBE = `suspendedMarks/d_${'0'.repeat(64)}`;

/** O que é do painel no Google Cloud leva esta marca. O resto do projeto não é tocado. */
export const MARK = { painel: 'fitmeleon' };

type Condition = { name: string; filter: string; align: string; reduce: string; window: number; over: number; lasting?: number; group?: string[] };
type Alarm = { title: string; about: string; todo: string; severity: 'CRITICAL' | 'WARNING'; when: (check: string) => Condition[] };
const DAY_S = 86_400;
const sum = (name: string, filter: string, window: number, over: number): Condition => ({ name, filter, align: 'ALIGN_SUM', reduce: 'REDUCE_SUM', window, over });

export const ALARMS = {
  down: {
    title: 'Banco fora do ar', about: 'não responde por 10 minutos', severity: 'CRITICAL',
    todo: 'O banco de dados não respondeu, ou as regras de acesso publicadas não são as do app. Veja https://status.firebase.google.com e o Monitoramento no painel.',
    when: (check) => [{ name: 'Sem resposta', filter: `metric.type="monitoring.googleapis.com/uptime_check/check_passed" AND metric.label.check_id="${check}" AND resource.type="uptime_url"`, align: 'ALIGN_NEXT_OLDER', reduce: 'REDUCE_COUNT_FALSE', group: ['resource.label.*'], window: 1200, over: 1, lasting: 600 }],
  },
  errors: {
    title: 'Erros no banco', about: `mais de ${ERRORS_NOTICE} em 10 minutos`, severity: 'CRITICAL',
    todo: 'Pedidos do app estão falhando. Se a cota grátis do dia acabou, ela volta de madrugada, ou é preciso passar para o plano pago.',
    when: () => [sum('Pedidos com erro', METRIC.errors, 600, ERRORS_NOTICE)],
  },
  full: {
    title: 'Banco enchendo', about: '80% da cota grátis de espaço', severity: 'WARNING',
    todo: 'O banco passou de 80% de 1 GB. No plano grátis, ele para de gravar ao encher. No pago, o que passar é cobrado.',
    when: () => [{ name: 'Espaço usado', filter: METRIC.stored, align: 'ALIGN_MAX', reduce: 'REDUCE_SUM', window: 3600, over: FREE.stored * NEAR }],
  },
  usage: {
    title: 'Uso perto da cota do dia', about: '80% da cota grátis em 24 horas', severity: 'WARNING',
    todo: 'As leituras, gravações ou exclusões passaram de 80% da cota grátis do dia. No plano grátis, o app para ao chegar em 100%. No pago, o que passar é cobrado.',
    when: () => [sum('Leituras', METRIC.reads, DAY_S, FREE.reads * NEAR), sum('Gravações', METRIC.writes, DAY_S, FREE.writes * NEAR), sum('Exclusões', METRIC.deletes, DAY_S, FREE.deletes * NEAR)],
  },
  denied: {
    title: 'Muitos acessos recusados', about: `mais de ${DENIED_NOTICE} em uma hora`, severity: 'WARNING',
    todo: 'As regras do banco recusaram muitos pedidos. Pode ser alguém tentando abrir o que não pode, ou regras diferentes das que o app espera.',
    when: () => [sum('Recusados', METRIC.denied, 3600, DENIED_NOTICE)],
  },
  files: {
    title: 'Fotos e vídeos crescendo', about: 'passaram de 10 GB', severity: 'WARNING',
    todo: 'As fotos e os vídeos passaram de 10 GB. O espaço dos arquivos é cobrado pelo tamanho.',
    // Medido uma vez por dia.
    when: () => [{ name: 'Tamanho dos arquivos', filter: METRIC.files, align: 'ALIGN_MAX', reduce: 'REDUCE_SUM', window: DAY_S, over: FILES_NOTICE }],
  },
} satisfies Record<string, Alarm>;
export type AlarmId = keyof typeof ALARMS;
export const ALARM_IDS = Object.keys(ALARMS) as AlarmId[];

const policy = (id: string, a: Omit<Alarm, 'about' | 'when'>, conditions: Condition[], channels: string[]) => ({
  displayName: `Fitmeleon: ${a.title}`,
  userLabels: { ...MARK, alerta: id },
  combiner: 'OR',
  enabled: true,
  severity: a.severity,
  notificationChannels: channels,
  documentation: { subject: `Fitmeleon: ${a.title}`, content: a.todo, mimeType: 'text/markdown' },
  conditions: conditions.map((c) => ({
    displayName: c.name,
    conditionThreshold: {
      filter: c.filter, comparison: 'COMPARISON_GT', thresholdValue: c.over, duration: `${c.lasting ?? 0}s`, trigger: { count: 1 },
      aggregations: [{ alignmentPeriod: `${c.window}s`, perSeriesAligner: c.align, crossSeriesReducer: c.reduce, ...(c.group && { groupByFields: c.group }) }],
    },
  })),
});
export const policyOf = (id: AlarmId, check: string, channels: string[]) => policy(id, ALARMS[id], (ALARMS[id] as Alarm).when(check), channels);
/** Um alerta que é verdade sempre que há banco: dispara, manda o e-mail, e o painel o apaga depois. */
export const testPolicy = (channels: string[]) =>
  policy('teste', { title: 'Teste dos alertas', severity: 'WARNING', todo: 'Este é só um teste, pedido no painel. Os alertas estão chegando.' }, [{ name: 'Teste', filter: METRIC.stored, align: 'ALIGN_MAX', reduce: 'REDUCE_SUM', window: 300, over: 0 }], channels);

/** A cada 15 minutos, de três regiões do mundo, o Google procura o documento de prova. */
export const checkOf = (project: string) => ({
  displayName: 'Fitmeleon: banco de dados',
  userLabels: MARK,
  monitoredResource: { type: 'uptime_url', labels: { project_id: project, host: 'firestore.googleapis.com' } },
  httpCheck: { path: `/v1/projects/${project}/databases/(default)/documents/${PROBE}`, port: 443, useSsl: true, validateSsl: true, requestMethod: 'GET', acceptedResponseStatusCodes: [{ statusValue: 404 }] },
  period: '900s',
  timeout: '10s',
  selectedRegions: ['SOUTH_AMERICA', 'USA', 'EUROPE'],
});

export type Point = { from: Date; to: Date; value: number };
type Raw = { interval: { startTime?: string; endTime: string }; value: { int64Value?: string; doubleValue?: number } };
/** Os pontos de uma resposta do Cloud Monitoring, do mais antigo ao mais novo. */
export const pointsOf = (raw: Raw[] = []): Point[] =>
  raw.map((p) => ({ from: new Date(p.interval.startTime ?? p.interval.endTime), to: new Date(p.interval.endTime), value: Number(p.value.int64Value ?? p.value.doubleValue ?? 0) })).sort((a, b) => a.to.getTime() - b.to.getTime());

export const total = (points: Point[]) => points.reduce((all, p) => all + p.value, 0);

/** Um valor por dia, dos últimos `count` dias até hoje: a soma do dia ou, no que é tamanho, o último do dia. Dia sem medida repete o anterior. */
export function byDay(points: Point[], now: Date, count: number, how: 'sum' | 'last'): { from: Date; count: number }[] {
  let before = 0;
  return Array.from({ length: count }, (_, i) => {
    const day = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - count + 1 + i + n);
    const [from, to] = [day(0), day(1)];
    // O fim da medida é que diz de que dia ela é; a de meia-noite em ponto fecha o dia anterior.
    const mine = points.filter((p) => p.to > from && p.to <= to);
    if (how === 'last' && mine.length) before = mine[mine.length - 1].value;
    return { from, count: how === 'sum' ? total(mine) : before };
  });
}

/** Em quantos dias chega ao limite, no ritmo medido. `null` sem crescimento ou com menos de dois dias de medida. */
export function daysToFill(points: Point[], limit: number): number | null {
  if (points.length < 2) return null;
  const [a, b] = [points[0], points[points.length - 1]];
  const days = (b.to.getTime() - a.to.getTime()) / 86_400_000;
  const perDay = (b.value - a.value) / days;
  if (days < 2 || perDay <= 0) return null;
  return Math.max(0, Math.round((limit - b.value) / perDay));
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
/** A unidade em que o número fica fácil de ler. */
export function unitOf(bytes: number): { name: string; size: number } {
  const i = bytes < 1024 ? 0 : Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return { name: UNITS[i], size: 1024 ** i };
}
export function sizeText(bytes: number): string {
  const { name, size } = unitOf(bytes);
  return `${(bytes / size).toLocaleString('pt-BR', { maximumFractionDigits: bytes / size < 10 ? 1 : 0 })} ${name}`;
}
export function spanText(days: number): string {
  if (days < 1) return 'menos de um dia';
  if (days < 60) return `cerca de ${days} ${days === 1 ? 'dia' : 'dias'}`;
  return days < 730 ? `cerca de ${Math.round(days / 30)} meses` : 'mais de dois anos';
}
