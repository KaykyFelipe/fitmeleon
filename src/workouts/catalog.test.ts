/// <reference types="node" />
// Testes do catálogo, do boneco e da pintura do corpo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { bodyPaint, lastDays } from './body-paint.ts';
import { EXERCISES, findExercise, searchExercises, variantsOf } from './catalog.ts';
import { suggestions } from './exercises.ts';
import { BONES, FIGURE_BOX, figureFrame, moveBox, MOVES, type MoveId, type MoveShape } from './figure.ts';
import { BODY, MUSCLE_IDS, MUSCLES } from './muscles.ts';

const now = new Date(2026, 11, 22, 19, 30);
const act = (patch: Partial<Activity>): Activity => ({
  id: 'x', modality: 'gym', title: '', startAt: new Date(2026, 11, 22, 8), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});
const sets = (exercise: string, n: number) => Array.from({ length: n }, () => ({ exercise, reps: 10, weightKg: 20, record: false }));

test('catálogo: sem nome repetido, e todo músculo tem desenho e exercício principal', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) assert.ok(!e.secondary.includes(e.primary), e.name);
  for (const m of MUSCLE_IDS) assert.ok(BODY.front[m] || BODY.back[m], m);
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
  assert.deepEqual(variantsOf('triceps na polia').map((e) => e.equipment), ['Polia', 'Halteres']);
  assert.deepEqual(variantsOf('Exercício que inventei'), []);
});

test('busca por nome, músculo e equipamento', () => {
  assert.equal(searchExercises({ text: 'triceps polia' }, MUSCLES)[0].name, 'Tríceps na polia');
  const chest = searchExercises({ muscle: 'chest' }, MUSCLES);
  const firstHelper = chest.findIndex((e) => e.primary !== 'chest');
  assert.ok(chest.slice(firstHelper).every((e) => e.primary !== 'chest'));
  assert.ok(searchExercises({ equipment: 'Polia' }, MUSCLES).every((e) => e.equipment === 'Polia'));
  assert.equal(searchExercises({ text: 'zzz' }, MUSCLES).length, 0);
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

test('boneco: ossos não esticam e nada sai do quadro', () => {
  const right = FIGURE_BOX.x + FIGURE_BOX.width;
  const bottom = FIGURE_BOX.y + FIGURE_BOX.height;
  for (const [id, move] of Object.entries(MOVES) as [string, MoveShape][])
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const f = figureFrame(move, t, 'chest');
      for (const d of [f.leg, f.leg2, f.torso, f.upper, f.fore, f.lit]) {
        assert.ok(!/NaN|Infinity/.test(d), id);
        for (const [, x, y] of d.matchAll(/([\d.-]+) ([\d.-]+)/g))
          assert.ok(Number(x) >= FIGURE_BOX.x && Number(x) <= right && Number(y) >= FIGURE_BOX.y && Number(y) <= bottom, `${id} em ${t}: ${x} ${y}`);
      }
      const size = (d: string) => {
        const [a, b] = [...d.matchAll(/([\d.-]+) ([\d.-]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
      };
      assert.ok(Math.abs(size(f.upper) - BONES.upper) < 3, `braço de ${id} em ${t}: ${size(f.upper)}`);
      assert.ok(size(f.fore) < BONES.fore + 6, `antebraço de ${id} em ${t}: ${size(f.fore)}`);
    }
});

test('quadro do boneco: todo movimento tem um, dentro de medidas razoáveis', () => {
  for (const id of Object.keys(MOVES) as MoveId[]) {
    const b = moveBox(id);
    assert.ok(b.width > 40 && b.width < 200 && b.height > 60 && b.height < 230, `${id}: ${JSON.stringify(b)}`);
  }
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
