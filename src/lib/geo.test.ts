/// <reference types="node" />
// Testes das funções de percurso. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decodePolyline, distanceM, downsample, encodePolyline, fitRoute, kmPoints, mapboxStaticUrl, simplifyRoute, splitRoute } from './geo.ts';

/** Linha reta para o norte, com um ponto a cada ~11 m (0,0001° de latitude). */
const straightLine = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ lat: -23.58 + i * 0.0001, lng: -46.66 }));

test('distância entre dois pontos conhecidos', () => {
  // 0,001° de latitude ≈ 111,2 m
  const d = distanceM({ lat: -23.58, lng: -46.66 }, { lat: -23.579, lng: -46.66 });
  assert.ok(Math.abs(d - 111.2) < 0.5, `veio ${d}`);
});

test('simplificação mantém início e fim', () => {
  const route = straightLine(1000);
  const small = downsample(route, 100);
  assert.equal(small.length, 100);
  assert.deepEqual(small[0], route[0]);
  assert.deepEqual(small.at(-1), route.at(-1));
  assert.equal(downsample(route.slice(0, 10), 100).length, 10);
});

test('polyline no formato do exemplo oficial do Google', () => {
  const points = [
    { lat: 38.5, lng: -120.2 },
    { lat: 40.7, lng: -120.95 },
    { lat: 43.252, lng: -126.453 },
  ];
  assert.equal(encodePolyline(points), '_p~iF~ps|U_ulLnnqC_mqNvxq`@');
});

test('polyline volta a ser o mesmo percurso', () => {
  const route = straightLine(40);
  const back = decodePolyline(encodePolyline(route));
  assert.equal(back.length, route.length);
  back.forEach((p, i) => assert.ok(distanceM(p, route[i]) < 1.2));
  assert.deepEqual(decodePolyline(''), []);
  assert.ok(decodePolyline(encodePolyline(route).slice(0, -1)).length >= route.length - 1);
});

/** Caminho que nunca anda reto: o pior caso para guardar em poucos pontos. */
const messy = (count: number) => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let [lat, lng] = [-23.58, -46.66];
  return Array.from({ length: count }, () => ({ lat: (lat += (random() - 0.4) * 0.0004), lng: (lng += (random() - 0.5) * 0.0004) }));
};

test('tirar pontos mantém as esquinas e as pontas', () => {
  const corner = [...straightLine(200), ...Array.from({ length: 200 }, (_, i) => ({ lat: -23.58 + 199 * 0.0001, lng: -46.66 + (i + 1) * 0.0001 }))];
  const [small] = simplifyRoute([corner], 50);
  assert.deepEqual(small, [corner[0], corner[199], corner[399]]);
  assert.deepEqual(simplifyRoute([straightLine(5)]), [straightLine(5)]);
  assert.deepEqual(simplifyRoute([]), []);
  const [marathon] = simplifyRoute([messy(8400)]);
  assert.ok(marathon.length <= 300 && marathon.length > 40, `${marathon.length} pontos`);
});

test('o mapa só redesenha a ponta: os dois pedaços somam o percurso', () => {
  const [a, b] = [straightLine(150), messy(180)];
  const { settled, tip, count } = splitRoute([a, b], 100);
  assert.equal(count, 300);
  assert.deepEqual(settled, [a, b.slice(0, 150)]);
  assert.deepEqual(tip, [b.slice(149)]);
  assert.deepEqual(splitRoute([a], 200), { settled: [], tip: [a], count: 0 });
  assert.deepEqual(splitRoute([]), { settled: [], tip: [], count: 0 });
});

test('marcos de quilômetro', () => {
  const marks = kmPoints([straightLine(200)]); // ~2,2 km
  assert.deepEqual(marks.map((m) => m.km), [1, 2]);
  assert.ok(Math.abs(distanceM(straightLine(1)[0], marks[0]) - 1000) < 1);
});

test('endereço da imagem do mapa: estilo, cor, token e tamanho', () => {
  const size = { width: 302, height: 200, color: '#3d8bff' };
  const url = mapboxStaticUrl([encodePolyline(straightLine(5))], 'pk.teste', size);
  assert.match(url, /mapbox\/dark-v11\/static\/path-14\+3d8bff-0\.3\(.+\),path-5\+3d8bff-1\(.+\)\/auto\/302x200@2x/);
  assert.match(mapboxStaticUrl([encodePolyline(straightLine(5))], 'pk.teste', { ...size, dark: false }), /mapbox\/light-v11\/static/);
  // O crédito em texto o app escreve por cima, sem a tarja; a marca do Mapbox continua na imagem.
  assert.match(url, /attribution=false/);
  assert.doesNotMatch(url, /logo=false/);
  assert.match(url, /access_token=pk\.teste$/);
  // O Mapbox recusa endereço com mais de 8.192 letras. Os dois piores casos: maratona torta e vinte pausas.
  const token = `pk.${'x'.repeat(100)}`;
  for (const run of [[messy(8400)], Array.from({ length: 40 }, () => messy(210))]) {
    assert.ok(mapboxStaticUrl(simplifyRoute(run).map(encodePolyline), token, size).length < 8192);
  }
});

test('o enquadramento mostra o percurso inteiro, com folga', () => {
  const box = { width: 358, height: 240, pad: 34 };
  for (const run of [straightLine(400), messy(900), [{ lat: -23.58, lng: -46.7 }, { lat: -23.58, lng: -46.6 }]]) {
    const { center, zoom } = fitRoute(run, box);
    // Metros por ponto da tela naquela latitude, pela definição do Mapbox.
    const metersPerPoint = (40_075_016.686 * Math.cos((center.lat * Math.PI) / 180)) / (512 * 2 ** zoom);
    const off = run.map((p) => ({ x: distanceM({ lat: center.lat, lng: p.lng }, center) / metersPerPoint, y: distanceM({ lat: p.lat, lng: center.lng }, center) / metersPerPoint }));
    const [x, y] = [Math.max(...off.map((o) => o.x)), Math.max(...off.map((o) => o.y))];
    assert.ok(x <= 146 && y <= 87, `${x} × ${y}`);
    assert.ok(x > 143 || y > 84, `sobra demais: ${x} × ${y}`);
  }
  // Um ponto só não aproxima sem fim.
  assert.equal(fitRoute([{ lat: -23.58, lng: -46.66 }], box).zoom, 17);
});
