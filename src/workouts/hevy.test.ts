import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '@/profile/types';
import { findExercise } from './catalog.ts';
import { knownName, TARGETS } from './hevy-names.ts';
import { readCsv, readDate, readHevy, toImport } from './hevy.ts';

const HEAD = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe';
const line = (title: string, start: string, end: string, name: string, rest: { group?: string; type?: string; kg?: string; reps?: string; km?: string; s?: string } = {}) =>
  `"${title}","${start}","${end}","","${name}",${rest.group ?? ''},"",0,"${rest.type ?? 'normal'}",${rest.kg ?? ''},${rest.reps ?? ''},${rest.km ?? ''},${rest.s ?? ''},`;
const file = (...lines: string[]) => [HEAD, ...lines].join('\n');
const A = ['28 Mar 2025, 17:29', '28 Mar 2025, 18:31'] as const;
const B = ['30 Mar 2025, 08:00', '30 Mar 2025, 09:00'] as const;

test('todo nome conhecido aponta para um exercício do catálogo', () => {
  assert.deepEqual(TARGETS.filter((n) => findExercise(n)?.name !== n), []);
});

test('CSV: aspas, vírgula, quebra de linha dentro do campo e ponto e vírgula', () => {
  assert.deepEqual(readCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n\r\n'), [['a', 'b'], ['x, "y"', '1\n2']]);
  assert.deepEqual(readCsv('a;b\n1;2'), [['a', 'b'], ['1', '2']]);
});

test('datas em inglês, em português e no formato internacional', () => {
  const want = new Date(2025, 2, 28, 17, 29).getTime();
  for (const text of ['28 Mar 2025, 17:29', '28 de mar. de 2025, 17:29', '28 mar 2025 17:29', 'Mar 28, 2025, 5:29 PM', '2025-03-28 17:29:00', '2025-03-28T17:29'])
    assert.equal(readDate(text)?.getTime(), want, text);
  assert.equal(readDate('5 de dez. de 2025, 07:05')?.getTime(), new Date(2025, 11, 5, 7, 5).getTime());
  assert.equal(readDate('1 May 2025, 12:10 AM')?.getHours(), 0);
  for (const text of ['', 'ontem', '31 Feb 2025, 10:00', '28/03/2025']) assert.equal(readDate(text), null, text);
});

test('junta as linhas em treinos, com séries, bi-set, drop-set e cardio', () => {
  const read = readHevy(file(
    line('Peito', ...A, 'Bench Press (Barbell)', { type: 'warmup', kg: '20', reps: '15' }),
    line('Peito', ...A, 'Bench Press (Barbell)', { kg: '60', reps: '10' }),
    line('Peito', ...A, 'Bench Press (Barbell)', { type: 'dropset', kg: '42.5', reps: '8' }),
    line('Peito', ...A, 'Triceps Pushdown', { group: '1', kg: '30', reps: '12' }),
    line('Peito', ...A, 'Bicep Curl (Barbell)', { group: '1', kg: '25', reps: '12' }),
    line('Peito', ...A, 'Plank', { s: '60' }),
    line('Peito', ...A, 'Plank', { s: '45' }),
    line('Peito', ...A, 'Treadmill', { km: '2.5', s: '900' }),
  ));
  assert.ok(read);
  const [w] = read.workouts;
  assert.equal(read.workouts.length, 1);
  assert.equal(w.id, 'hevy_202503281729');
  assert.equal(w.durationS, 62 * 60);
  assert.deepEqual(w.sets.map((s) => [s.weightKg, s.reps, s.drop ?? false, s.joined ?? false]), [[60, 10, false, false], [42.5, 8, true, false], [30, 12, false, false], [25, 12, false, true]]);
  assert.deepEqual(w.cardio, [{ exercise: 'Plank', durationS: 105, distanceM: null, at: 4 }, { exercise: 'Treadmill', durationS: 900, distanceM: 2500, at: 4 }]);
});

test('libras viram quilos e milhas viram metros', () => {
  const text = file(line('A', ...A, 'Squat (Barbell)', { kg: '225', reps: '5' }), line('A', ...A, 'Running', { km: '1', s: '500' })).replace('weight_kg', 'weight_lbs').replace('distance_km', 'distance_miles');
  const [w] = readHevy(text)!.workouts;
  assert.equal(w.sets[0].weightKg, 102.06);
  assert.equal(w.cardio?.[0].distanceM, 1609);
});

test('nomes: inglês, português com o aparelho entre parênteses e o que não conhecemos', () => {
  assert.equal(knownName('Bench Press (Barbell)'), 'Supino reto');
  assert.equal(knownName('Supino Inclinado (Barra)'), 'Supino inclinado');
  assert.equal(knownName('Supino Inclinado (Halteres)'), 'Supino inclinado com halteres');
  assert.equal(knownName('Levantamento Terra (Smith)'), 'Levantamento terra no Smith');
  // O nosso "Supino inclinado" é com barra: na máquina é outro, e não pode ser trocado por ele.
  assert.equal(knownName('Supino Inclinado (Máquina)'), 'Supino inclinado na máquina');
  assert.equal(knownName('Rosca Marciana (Barra)'), null);
  assert.equal(knownName('Meu exercício'), null);
});

test('nomes do Hevy em português que são outros aqui', () => {
  const want: Record<string, string> = {
    'Voador (Pec Deck)': 'Crucifixo na máquina', 'Supino Iso-Lateral (Máquina)': 'Supino articulado', 'Puxada Alta (Cabo)': 'Puxada na frente',
    'Remada Sentada com Barra (Cabo)': 'Remada baixa', 'Remada Baixa Iso-Lateral': 'Remada articulada baixa', 'Agachamento Hack (Máquina)': 'Hack',
    'Leg Press 45º (Máquina)': 'Leg press', 'Leg Press 45° (Máquina)': 'Leg press', 'Panturrilha Sentado (Máquina)': 'Panturrilha sentada',
    'Extensão de Tríceps Acima da Cabeça (Cabo)': 'Tríceps francês na polia', 'Desenvolvimento de Ombros (Halter)': 'Desenvolvimento com halteres',
    'Rosca Direta (Cabo)': 'Rosca na polia', 'Rosca Direta (Halter)': 'Rosca simultânea com halteres', 'Rosca Direta (Barra)': 'Rosca direta',
  };
  for (const [theirs, ours] of Object.entries(want)) assert.equal(knownName(theirs), ours, theirs);
});

test('importar: usa o nosso nome ou o escolhido, marca recordes e pula o que já veio', () => {
  const read = readHevy(file(
    line('B', ...B, 'Bench Press (Barbell)', { kg: '70', reps: '5' }),
    line('A', ...A, 'Bench Press (Barbell)', { kg: '60', reps: '10' }),
    line('A', ...A, 'Meu exercício', { kg: '10', reps: '10' }),
  ))!;
  assert.deepEqual([...read.names].filter(([, ours]) => !ours).map(([n]) => n), ['Meu exercício']);
  const all = toImport(read, new Map([['Meu exercício', 'Rosca direta']]), [], new Set());
  assert.deepEqual(all.map((w) => w.sets.map((s) => [s.exercise, s.record])), [[['Supino reto', false], ['Rosca direta', false]], [['Supino reto', true]]]);
  // Um treino mais pesado, feito no app entre os dois, tira o recorde.
  const between = { id: 'x', startAt: new Date(2025, 2, 29), sets: [{ exercise: 'Supino reto', reps: 1, weightKg: 80, record: true }] } as unknown as Activity;
  const rest = toImport(read, new Map(), [between], new Set(['hevy_202503281729']));
  assert.deepEqual(rest.map((w) => [w.id, w.sets[0].record]), [['hevy_202503300800', false]]);
});

test('outro arquivo não é lido', () => {
  assert.equal(readHevy('nome,idade\nAna,30'), null);
  assert.equal(readHevy(HEAD), null);
  assert.equal(readHevy(''), null);
});

test('um histórico grande é lido depressa', () => {
  const lines = Array.from({ length: 20_000 }, (_, i) => {
    const day = new Date(2020, 0, 1 + Math.floor(i / 20));
    const at = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')} 08:00`;
    return line('Treino', at, at, 'Squat (Barbell)', { kg: '100', reps: '5' });
  });
  const start = performance.now();
  const read = readHevy(file(...lines))!;
  assert.equal(toImport(read, new Map(), [], new Set()).length, 1000);
  assert.ok(performance.now() - start < 3000);
});
