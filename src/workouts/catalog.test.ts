/// <reference types="node" />
// Testes do catálogo, do manequim e da pintura do corpo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { bodyPaint, lastDays } from './body-paint.ts';
import { anchorOf, muscleAt } from './body-touch.ts';
import { EXERCISES, findExercise, searchExercises, variantsOf } from './catalog.ts';
import { suggestions } from './exercises.ts';
import { MUSCLE_IDS, sideOf } from './muscles.ts';

const now = new Date(2026, 11, 22, 19, 30);
const act = (patch: Partial<Activity>): Activity => ({
  id: 'x', modality: 'gym', title: '', startAt: new Date(2026, 11, 22, 8), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});
const sets = (exercise: string, n: number) => Array.from({ length: n }, () => ({ exercise, reps: 10, weightKg: 20, record: false }));

test('catálogo: sem nome repetido, e o principal não se repete nos ajudantes', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) assert.ok(!e.secondary.includes(e.primary), e.name);
  assert.equal(findExercise('  SUPINO   reto ')?.id, 'supino-reto');
  assert.equal(findExercise('Thruster 40 kg')?.name, 'Thruster');
  assert.equal(findExercise('Exercício que inventei'), undefined);
});

test('variações: mesmo músculo principal, um exercício por equipamento', () => {
  for (const e of EXERCISES) {
    const all = variantsOf(e.name);
    if (all.length === 0) continue;
    assert.ok(all.includes(e), e.name);
    assert.ok(all.every((v) => v.primary === e.primary), e.name);
    assert.equal(new Set(all.map((v) => v.equipment)).size, all.length, e.name);
  }
  assert.deepEqual(variantsOf('triceps na polia').map((e) => e.equipment), ['Polia', 'Halteres', 'Elástico', 'Máquina']);
  assert.deepEqual(variantsOf('Exercício que inventei'), []);
});

test('busca por nome, músculo e equipamento', () => {
  assert.equal(searchExercises({ text: 'triceps polia' })[0].name, 'Tríceps na polia');
  const chest = searchExercises({ muscle: 'chest' });
  const firstHelper = chest.findIndex((e) => e.primary !== 'chest');
  assert.ok(chest.slice(firstHelper).every((e) => e.primary !== 'chest'));
  assert.ok(searchExercises({ equipment: 'Polia' }).every((e) => e.equipment === 'Polia'));
  assert.equal(searchExercises({ text: 'zzz' }).length, 0);
  assert.ok(searchExercises({ text: 'bench press' }).every((e) => e.name.startsWith('Supino')));
  assert.ok(!searchExercises({ text: 'push up' }).some((e) => e.name === 'Flexão nórdica'));
  assert.equal(searchExercises({ text: 'TRX remada' })[0].name, 'Remada na fita');
  assert.equal(searchExercises({ text: ' supino  declinado ' })[0].name, 'Supino declinado');
});

test('sugestões: o que a pessoa já usou vem antes, e o músculo também encontra', () => {
  const history = [act({ sets: sets('Supino do João', 1) })];
  assert.equal(suggestions('gym', 'supino', history)[0], 'Supino do João');
  assert.equal(suggestions('gym', '', []).length, 6);
  const back = suggestions('gym', 'costas', []);
  assert.ok(back.length > 3 && back.every((n) => findExercise(n)?.primary === 'back'));
  assert.equal(findExercise(suggestions('moves', 'costas', [])[0])?.kind, 'functional');
  assert.deepEqual(suggestions('gym', 'Face pull', []), []);
});

test('manequim: todo exercício tem as imagens dele, e não sobra imagem sem exercício', () => {
  const dir = new URL('../../assets/moves/', import.meta.url);
  const files = new Set(readdirSync(dir));
  const index = readFileSync(new URL('./move-art.ts', import.meta.url), 'utf8');
  const used = new Set<string>();
  for (const e of EXERCISES) {
    const entry = index.split(`\n  '${e.id}': () => ({\n`)[1]?.split('\n  }),')[0];
    assert.ok(entry, `${e.id} no índice`);
    const images = [...entry.matchAll(/@\/assets\/moves\/([^']+)'/g)].map((m) => m[1]);
    // Cada imagem vem com a mancha do músculo. As folhas de quadros são de uma a três; a primeira pose e a parada, uma de cada.
    const bodies = images.filter((n) => !n.endsWith('-lit.webp')).map((n) => n.replace('.webp', ''));
    const base = bodies[0];
    assert.deepEqual(bodies, [base, `${base}-2`, `${base}-3`].slice(0, bodies.length - 2).concat(`${base}-first`, `${base}-still`), e.id);
    assert.deepEqual(images.filter((n) => n.endsWith('-lit.webp')), bodies.map((n) => `${n}-lit.webp`), e.id);
    // Quem faz o mesmo movimento, como a barra fixa negativa, usa as imagens do outro: os músculos têm que ser os mesmos.
    const owner = EXERCISES.find((o) => o.id === base);
    assert.deepEqual([e.primary, ...e.secondary], owner && [owner.primary, ...owner.secondary], e.id);
    for (const n of images) {
      assert.ok(files.has(n), n);
      used.add(n);
    }
    const loop = Number(entry.match(/loop: (\d+)/)?.[1] ?? 0);
    assert.equal(loop % (bodies.length - 2), 0, e.id);
    assert.equal(loop > 0, /turns: \d+/.test(entry), e.id);
  }
  for (const n of used) files.delete(n);
  assert.deepEqual([...files], []);
});

test('corpo: todo músculo tem onde tocar e onde a linha do nome encosta, no lado que mostra melhor', () => {
  for (const m of MUSCLE_IDS)
    for (const left of [true, false]) {
      const at = anchorOf(sideOf(m), m, left);
      assert.ok(at, m);
      assert.equal(muscleAt(sideOf(m), ...at), m);
    }
  assert.equal(muscleAt('front', 0, 0), null);
  assert.equal(muscleAt('front', 1, 1), null);
});

test('corpo: principal conta inteiro, ajudante conta metade', () => {
  const p = bodyPaint([act({ sets: [...sets('Supino reto', 6), ...sets('Inventado', 9)] })], now);
  assert.equal(p.get('chest')?.done, 6);
  assert.equal(p.get('chest')?.level, 0.5);
  assert.equal(p.get('triceps')?.done, 6);
  assert.equal(p.get('triceps')?.level, 0.25);
  assert.equal(p.has('quads'), false);
});

test('corpo: vale a modalidade que mais trabalhou o músculo', () => {
  const run = act({ modality: 'run', run: { distanceM: 3000, elevationM: null } });
  const gym = act({ sets: sets('Leg press', 12) });
  assert.equal(bodyPaint([run], now).get('quads')?.modality, 'run');
  assert.equal(bodyPaint([run, gym], now).get('quads')?.modality, 'gym');
  assert.equal(bodyPaint([run, gym], now).get('calves')?.modality, 'run');
});

test('corpo: três quilômetros de pedalada pesam como um de corrida', () => {
  const go = (kind: 'run' | 'ride', distanceM: number) => bodyPaint([act({ modality: 'run', run: { kind, distanceM, elevationM: null } })], now);
  assert.equal(go('ride', 9000).get('quads')?.level, go('run', 3000).get('quads')?.level);
  assert.equal(go('ride', 9000).get('quads')?.done, 9000);
  assert.ok((go('ride', 9000).get('calves')?.level ?? 0) < (go('ride', 9000).get('quads')?.level ?? 0));
});

test('corpo: WOD conta uma vez por treino, e só os últimos 7 dias', () => {
  const wod = (startAt: Date) => act({ modality: 'crossfit', startAt, moves: [{ name: 'Thruster', reps: 45 }, { name: 'Wall ball', reps: 50 }] });
  const p = bodyPaint([wod(new Date(2026, 11, 21, 9)), wod(new Date(2026, 11, 16, 0, 5)), wod(new Date(2026, 11, 15, 23, 50))], now);
  assert.equal(p.get('quads')?.done, 2);
  assert.equal(p.get('quads')?.level, 1);
  assert.equal(p.get('quads')?.last.getDate(), 21);
});

test('tempo por dia: soma por modalidade e compara com a semana anterior', () => {
  const { days, seconds, before } = lastDays(
    [act({}), act({ durationS: 600 }), act({ modality: 'run', durationS: 900 }), act({ startAt: new Date(2026, 11, 15, 9), durationS: 100 }), act({ startAt: new Date(2026, 11, 8, 9) })],
    now,
  );
  assert.equal(days.length, 7);
  assert.deepEqual(days[6].parts, [{ modality: 'gym', seconds: 4200 }, { modality: 'run', seconds: 900 }]);
  assert.equal(seconds, 5100);
  assert.equal(before, 100);
});
