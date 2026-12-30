/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Attachment } from '../feed/post.ts';
import { encodePolyline } from '../lib/geo.ts';
import { INKED, longTime, parts, shareContent, SHARE_MODELS } from './content.ts';

const empty: Attachment = {
  modality: 'run', title: '', durationS: 0, kind: null, distanceM: 0, splits: [], route: [], volumeKg: 0, sets: 0, exercises: [], moves: [], rounds: null, wod: null,
};
const of = (patch: Partial<Attachment>) => shareContent({ ...empty, ...patch });
const run = { modality: 'run', kind: 'run', title: 'Corrida no parque', distanceM: 8240, durationS: 2814 } as const;

test('são oito modelos, e a Lista é a primeira', () => {
  assert.equal(SHARE_MODELS.length, 8);
  assert.equal(new Set(SHARE_MODELS.map((m) => m.id)).size, 8);
  assert.equal(SHARE_MODELS[0].id, 'list');
});

test('a cor da letra só se escolhe onde não há fundo próprio', () => {
  assert.deepEqual([...INKED].sort(), ['clean', 'list', 'numbers']);
});

test('tempo por extenso', () => {
  assert.equal(longTime(2814), '46min 54s');
  assert.equal(longTime(2700), '45min');
  assert.equal(longTime(3720), '1h 02min');
  assert.equal(longTime(42), '42s');
  assert.equal(longTime(3599.7), '1h 00min');
});

test('Lista de cada esporte, na ordem do desenho aprovado', () => {
  assert.deepEqual(of(run).lines, [['Distância', '8,24 km'], ['Ritmo', '5:42 /km'], ['Tempo', '46min 54s']]);
  assert.deepEqual(of({ modality: 'gym', volumeKg: 8460, sets: 18, durationS: 3720 }).lines, [['Carga', '8.460 kg'], ['Séries', '18'], ['Tempo', '1h 02min']]);
  assert.deepEqual(of({ modality: 'crossfit', durationS: 872, wod: { format: 'For Time', result: '14:32', rx: true } }).lines, [['Resultado', '14:32'], ['WOD', 'For Time'], ['Nível', 'RX']]);
  assert.deepEqual(of({ modality: 'home', durationS: 1930, rounds: 4, moves: ['15 Agachamento', '12 Flexão'] }).lines, [['Exercícios', '2'], ['Rounds', '4'], ['Tempo', '32min 10s']]);
});

test('pedalada mostra velocidade, e não ritmo', () => {
  assert.deepEqual(of({ ...run, kind: 'ride', distanceM: 25_000, durationS: 3600 }).lines[1], ['Velocidade', '25,0 km/h']);
});

test('o que não foi medido não aparece', () => {
  assert.deepEqual(of({ modality: 'run', kind: 'run', durationS: 600 }).lines, [['Tempo', '10min']]);
  assert.deepEqual(of({ modality: 'gym', sets: 9 }).lines, [['Séries', '9']]);
  assert.deepEqual(of({ modality: 'crossfit', durationS: 720, wod: { format: 'EMOM', result: '', rx: false } }).lines, [['Tempo', '12min'], ['WOD', 'EMOM'], ['Nível', 'Adaptado']]);
});

test('treino sem nome leva o nome do esporte', () => {
  assert.equal(of(run).title, 'Corrida no parque');
  assert.equal(of({ ...run, title: '  ' }).title, 'Corrida');
  assert.equal(of({ ...run, title: '', kind: 'walk' }).title, 'Caminhada');
  assert.equal(of({ modality: 'home' }).title, 'Treino em casa');
});

test('o número se separa da unidade, que sai menor', () => {
  assert.deepEqual(parts('8,2 km'), ['8,2', ' km']);
  assert.deepEqual(parts('47min'), ['47', 'min']);
  assert.deepEqual(parts('750 kg'), ['750', ' kg']);
  assert.deepEqual(parts('1h02'), ['1h02', '']);
  assert.deepEqual(parts('12 + 5'), ['12 + 5', '']);
});

test('Resumo: linha de números e uma linha por quilômetro', () => {
  const c = of({ ...run, splits: [351, 346] });
  assert.equal(c.summary, `8,2 km · 5'42" /km · 47min`);
  assert.deepEqual(c.rows, [['Quilômetro 1', `5'51"`], ['Quilômetro 2', `5'46"`]]);
  assert.equal(c.more, 0);
  assert.deepEqual(of({ ...run, kind: 'ride', splits: [180] }).rows, [['Quilômetro 1', '20,0 km/h']]);
});

test('Resumo dos outros esportes', () => {
  const gym = of({ modality: 'gym', volumeKg: 8460, sets: 18, durationS: 3720, exercises: [{ name: 'Remada curvada', sets: 4, reps: 10 }] });
  assert.equal(gym.summary, '8.460 kg · 1h02 · 18 séries');
  assert.deepEqual(gym.rows, [['Remada curvada', '4 × 10']]);
  const wod = of({ modality: 'crossfit', wod: { format: 'For Time', result: '8:42', rx: true }, moves: ['45 Thruster 40 kg', 'Corrida'] });
  assert.equal(wod.summary, '8:42 · For Time RX');
  assert.deepEqual(wod.rows, [['Thruster 40 kg', '45'], ['Corrida', '']]);
});

test('lista comprida é cortada, com quantos ficaram de fora', () => {
  const splits = (n: number) => of({ ...run, splits: Array.from({ length: n }, () => 330) });
  assert.equal(splits(9).rows.length, 9);
  assert.equal(splits(9).more, 0);
  assert.equal(splits(21).rows.length, 8);
  assert.equal(splits(21).more, 13);
});

test('o percurso chega como desenho, e corrida sem mapa fica sem ele', () => {
  const route = [encodePolyline([{ lat: -23.5, lng: -46.6 }, { lat: -23.49, lng: -46.6 }, { lat: -23.49, lng: -46.59 }])];
  assert.equal(of({ ...run, route }).shape.length, 1);
  assert.deepEqual(of(run).shape, []);
});

test('nada de peso do corpo, batimento ou calorias', () => {
  const text = JSON.stringify(of({ ...run, splits: [351] })).toLowerCase();
  for (const word of ['kcal', 'bpm', 'batimento', 'peso']) assert.ok(!text.includes(word), word);
});

test('outro esporte: a imagem leva o placar e o nome dele', () => {
  const text = JSON.stringify(of({ modality: 'sport', title: 'Futebol', durationS: 4800, sport: { id: 'futebol', nums: { us: 3, them: 2 }, picks: { kind: 'Society' } } }));
  for (const word of ['Futebol', '3', '2', 'Society']) assert.ok(text.includes(word), word);
});
