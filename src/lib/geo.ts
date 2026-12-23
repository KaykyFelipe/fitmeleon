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

/**
 * Esconde os primeiros e os últimos `trimM` metros do percurso, para não revelar onde a pessoa mora
 * (especificação, seção 9). Percursos curtos demais para o corte viram uma lista vazia.
 */
export function trimRouteEnds(points: Point[], trimM = 200): Point[] {
  if (points.length < 2 || routeLengthM(points) <= trimM * 2) return [];

  const cumulative = [0];
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + distanceM(points[i - 1], points[i]));
  const total = cumulative[cumulative.length - 1];

  return points.filter((_, i) => cumulative[i] >= trimM && cumulative[i] <= total - trimM);
}

/** Reduz o número de pontos mantendo início e fim, para caber na URL da imagem do mapa. */
export function downsample(points: Point[], max = 250): Point[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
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

/**
 * URL da imagem estática do Mapbox no estilo escuro, com o percurso na cor da corrida
 * (especificação, seção 7). `width` e `height` em pontos; a imagem vem em dobro (@2x).
 */
export function mapboxStaticUrl(points: Point[], token: string, width = 358, height = 220): string {
  const polyline = encodeURIComponent(encodePolyline(downsample(points)));
  const overlay = `path-4+3d8bff-1(${polyline})`;
  return (
    `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/${overlay}/auto/` +
    `${Math.round(width)}x${Math.round(height)}@2x?padding=24&access_token=${encodeURIComponent(token)}`
  );
}
