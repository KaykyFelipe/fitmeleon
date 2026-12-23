/// <reference types="node" />
// Testes das funções de percurso. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decodePolyline, distanceM, downsample, encodePolyline, mapboxStaticUrl, routeLengthM, trimRouteEnds } from './geo.ts';

/** Linha reta para o norte, com um ponto a cada ~11 m (0,0001° de latitude). */
const straightLine = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ lat: -23.58 + i * 0.0001, lng: -46.66 }));

test('distância entre dois pontos conhecidos', () => {
  // 0,001° de latitude ≈ 111,2 m
  const d = distanceM({ lat: -23.58, lng: -46.66 }, { lat: -23.579, lng: -46.66 });
  assert.ok(Math.abs(d - 111.2) < 0.5, `veio ${d}`);
});

test('corte de 200 m nas duas pontas', () => {
  const route = straightLine(101); // ~1.112 m
  const trimmed = trimRouteEnds(route, 200);
  assert.ok(trimmed.length > 0);
  assert.ok(distanceM(route[0], trimmed[0]) >= 200, 'o início visível fica a pelo menos 200 m da partida');
  assert.ok(distanceM(route.at(-1)!, trimmed.at(-1)!) >= 200, 'o fim visível fica a pelo menos 200 m da chegada');
  assert.ok(routeLengthM(trimmed) < routeLengthM(route) - 380);
});

test('percurso curto demais some por inteiro', () => {
  assert.deepEqual(trimRouteEnds(straightLine(30), 200), []); // ~320 m
  assert.deepEqual(trimRouteEnds([], 200), []);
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

test('URL do Mapbox usa estilo escuro, cor da corrida e o token', () => {
  const url = mapboxStaticUrl(straightLine(5), 'pk.teste');
  assert.match(url, /mapbox\/dark-v11\/static\/path-4\+3d8bff-1\(/);
  assert.match(url, /access_token=pk\.teste$/);
});
