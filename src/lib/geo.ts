/** Funções de percurso: distância, corte de privacidade, simplificação e polyline para o Mapbox. */

export type Point = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distância em metros entre dois pontos (fórmula de haversine). */
export function distanceM(a: Point, b: Point): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Comprimento total do percurso, em metros. */
export function routeLengthM(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distanceM(points[i - 1], points[i]);
  return total;
}

/** Reduz o número de pontos mantendo início e fim, um a cada tantos. */
export function downsample(points: Point[], max = 250): Point[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}

/** Distância em metros de `p` até o trecho `a`–`b`. A Terra é plana nesse tamanho. */
function offLineM(p: Point, a: Point, b: Point): number {
  const k = Math.cos(toRad(a.lat));
  const flat = (q: Point) => ({ x: toRad(q.lng - a.lng) * k * EARTH_RADIUS_M, y: toRad(q.lat - a.lat) * EARTH_RADIUS_M });
  const [m, e] = [flat(p), flat(b)];
  const size = e.x ** 2 + e.y ** 2;
  const t = size === 0 ? 0 : Math.min(1, Math.max(0, (m.x * e.x + m.y * e.y) / size));
  return Math.hypot(m.x - e.x * t, m.y - e.y * t);
}

/** Tira os pontos que quase não mudam o caminho (Douglas-Peucker). As curvas ficam: no mapa, a linha não pode cortar a esquina. */
function simplify(points: Point[], toleranceM: number): Point[] {
  if (points.length < 3) return points;
  const keep = new Set([0, points.length - 1]);
  const open = [[0, points.length - 1]];
  for (let part = open.pop(); part; part = open.pop()) {
    const [from, to] = part;
    let [far, at] = [toleranceM, -1];
    for (let i = from + 1; i < to; i++) {
      const off = offLineM(points[i], points[from], points[to]);
      if (off > far) [far, at] = [off, i];
    }
    if (at < 0) continue;
    keep.add(at);
    open.push([from, at], [at, to]);
  }
  return points.filter((_, i) => keep.has(i));
}

const MAX_SEGMENTS = 20;

/** O percurso inteiro em até `max` pontos, para caber no endereço da imagem do mapa. */
export function simplifyRoute(segments: Point[][], max = 300): Point[][] {
  const size = (list: Point[][]) => list.reduce((n, s) => n + s.length, 0);
  // Com pausas demais, ficam os trechos mais compridos, na ordem em que foram feitos.
  const longest = new Set([...segments].sort((a, b) => b.length - a.length).slice(0, MAX_SEGMENTS));
  const kept = segments.filter((s) => s.length > 1 && longest.has(s));
  let found = kept;
  for (let tolerance = 2; size(found) > max && tolerance < 5000; tolerance *= 1.7) found = kept.map((s) => simplify(s, tolerance));
  return found;
}

/**
 * O percurso em dois pedaços: os blocos já fechados, que não mudam mais, e a ponta, que cresce com a corrida.
 * O mapa só redesenha a ponta a cada passo.
 */
export function splitRoute(segments: Point[][], block = 200): { settled: Point[][]; tip: Point[][]; count: number } {
  const total = segments.reduce((n, s) => n + s.length, 0);
  const count = Math.floor(total / block) * block;
  const [settled, tip]: [Point[][], Point[][]] = [[], []];
  let seen = 0;
  for (const s of segments) {
    const cut = Math.min(s.length, Math.max(0, count - seen));
    if (cut > 0) settled.push(s.slice(0, cut));
    // Repete o último ponto fechado, para os dois pedaços se encostarem.
    if (cut < s.length) tip.push(s.slice(Math.max(0, cut - 1)));
    seen += s.length;
  }
  return { settled, tip, count };
}

export type KmPoint = Point & { km: number };

/** De quantos em quantos quilômetros marcar, para os números não se amontoarem. */
const markEvery = (km: number) => (km <= 10 ? 1 : km <= 25 ? 5 : 10);

/** Onde cada quilômetro se completou. A pausa não conta: ninguém mediu aquele pedaço. */
export function kmPoints(segments: Point[][]): KmPoint[] {
  const marks: KmPoint[] = [];
  let walked = 0;
  for (const s of segments) {
    for (let i = 1; i < s.length; i++) {
      const [a, b] = [s[i - 1], s[i]];
      const step = distanceM(a, b);
      const km = Math.floor(walked / 1000) + 1;
      if (walked + step >= km * 1000) {
        const part = (km * 1000 - walked) / step;
        marks.push({ km, lat: a.lat + (b.lat - a.lat) * part, lng: a.lng + (b.lng - a.lng) * part });
      }
      walked += step;
    }
  }
  const every = markEvery(walked / 1000);
  return marks.filter((m) => m.km % every === 0);
}

/** Codifica os pontos no formato "encoded polyline" (precisão 5), usado pelo Mapbox. */
export function encodePolyline(points: Point[]): string {
  let lastLat = 0;
  let lastLng = 0;
  let out = '';
  const encode = (value: number) => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const p of points) {
    const lat = Math.round(p.lat * 1e5);
    const lng = Math.round(p.lng * 1e5);
    encode(lat - lastLat);
    encode(lng - lastLng);
    lastLat = lat;
    lastLng = lng;
  }
  return out;
}

/** O contrário de `encodePolyline`. Um texto cortado no meio perde só o fim. */
export function decodePolyline(text: string): Point[] {
  const points: Point[] = [];
  let [i, lat, lng] = [0, 0, 0];
  const next = (): number | null => {
    let [value, shift] = [0, 0];
    while (i < text.length) {
      const c = text.charCodeAt(i++) - 63;
      value |= (c & 0x1f) << shift;
      shift += 5;
      if (c < 0x20) return value & 1 ? ~(value >> 1) : value >> 1;
    }
    return null;
  };
  for (;;) {
    const [a, b] = [next(), next()];
    if (a === null || b === null) return points;
    lat += a;
    lng += b;
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
}

/** Altura de uma latitude no mapa (Mercator), de 0, no norte, a 1, no sul. */
const mercatorY = (lat: number) => (1 - Math.asinh(Math.tan(toRad(lat))) / Math.PI) / 2;

/**
 * Centro e zoom para o percurso caber no quadro. Conta feita aqui porque o mapa nativo erra a dele quando ainda não sabe
 * o próprio tamanho. `pad` é a folga de cada lado, em pontos.
 */
export function fitRoute(points: Point[], { width, height, pad, maxZoom = 17 }: { width: number; height: number; pad: number; maxZoom?: number }): { center: Point; zoom: number } {
  let [west, east, north, south] = [Infinity, -Infinity, -Infinity, Infinity];
  for (const { lat, lng } of points) [west, east, north, south] = [Math.min(west, lng), Math.max(east, lng), Math.max(north, lat), Math.min(south, lat)];
  const [top, bottom] = [mercatorY(north), mercatorY(south)];
  // No zoom 0, o mundo inteiro tem 512 pontos de lado.
  const room = (size: number, span: number) => Math.log2(Math.max(1, size - pad * 2) / (512 * Math.max(span, 1e-9)));
  const middle = Math.atan(Math.sinh(Math.PI * (1 - (top + bottom))));
  return {
    center: { lat: (middle * 180) / Math.PI, lng: (west + east) / 2 },
    zoom: Math.max(0, Math.min(maxZoom, room(width, (east - west) / 360), room(height, bottom - top))),
  };
}

/** Estilo do Mapbox em cada modo, o mesmo na tela da corrida e no feed. */
export const MAP_STYLE = { dark: 'mapbox/dark-v11', light: 'mapbox/light-v11' } as const;
/** Foto de satélite com o nome das ruas, para ver o que há em volta do percurso. */
export const SATELLITE_STYLE = 'mapbox/satellite-streets-v12';
/** Brilho largo e fraco embaixo, faixa cheia em cima. */
export const ROUTE_LINE = { glow: 14, glowOpacity: 0.3, line: 5 } as const;

/**
 * Endereço da imagem do mapa com o percurso em cima (docs/especificacao.md, seção 7).
 * `lines` são trechos em polyline; `width` e `height` em pontos, e a imagem vem em dobro (@2x).
 */
export function mapboxStaticUrl(lines: string[], token: string, { width, height, color, dark = true }: { width: number; height: number; color: string; dark?: boolean }): string {
  const hex = color.replace('#', '');
  const draw = (stroke: number, opacity: number) => lines.map((l) => `path-${stroke}+${hex}-${opacity}(${encodeURIComponent(l)})`);
  const overlay = [...draw(ROUTE_LINE.glow, ROUTE_LINE.glowOpacity), ...draw(ROUTE_LINE.line, 1)].join(',');
  const pad = Math.round(Math.min(width, height) * 0.13);
  return (
    `https://api.mapbox.com/styles/v1/${MAP_STYLE[dark ? 'dark' : 'light']}/static/${overlay}/auto/` +
    `${Math.round(width)}x${Math.round(height)}@2x?padding=${pad}&attribution=false&access_token=${encodeURIComponent(token)}`
  );
}
