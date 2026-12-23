/// <reference types="node" />
// Testes do registro de treino. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { activityLine, pace, relativeDay } from './describe.ts';
import { dayId, formProblem, hasContent, newForm, onlyDecimal, parseNumber, toActivity, type ManualModality, type WorkoutForm } from './form.ts';

const now = new Date(2026, 11, 22, 19, 30);
const form = (modality: ManualModality, patch: Partial<WorkoutForm> = {}): WorkoutForm => ({ ...newForm(modality, 'm1', now), minutes: '60', ...patch });
const gym = (name: string, ...sets: [string, string][]) => ({ name, sets: sets.map(([reps, kg]) => ({ reps, kg })) });
const saved = (id: string, f: WorkoutForm, previous: Activity[] = []): Activity => ({ id, ...toActivity(f, previous, now) });

test('número: vírgula, ponto, limite e lixo', () => {
  assert.equal(parseNumber('22,5', 999, 2), 22.5);
  assert.equal(parseNumber('22.5', 999, 2), 22.5);
  assert.equal(parseNumber('22,5', 999), null);
  assert.equal(parseNumber('1000', 999), null);
  assert.equal(parseNumber('', 999), null);
  assert.equal(onlyDecimal('2a2.5,3'), '22,53');
});

test('formulário novo não é rascunho', () => {
  assert.equal(hasContent(newForm('gym', 'x', now)), false);
  assert.equal(hasContent(form('gym')), true);
});

test('o que falta aparece em ordem', () => {
  assert.match(formProblem(form('gym', { minutes: '' })) ?? '', /durou/);
  assert.match(formProblem(form('gym', { minutes: '0' })) ?? '', /durou/);
  assert.match(formProblem(form('gym')) ?? '', /pelo menos um exercício/);
  assert.match(formProblem(form('gym', { exercises: [gym('', ['10', '40'])] })) ?? '', /nome/);
  assert.match(formProblem(form('gym', { exercises: [gym('Supino', ['', ''])] })) ?? '', /série em Supino/);
  assert.match(formProblem(form('gym', { exercises: [gym('Supino', ['', '40'])] })) ?? '', /repetições de Supino/);
  assert.equal(formProblem(form('gym', { exercises: [gym('Barra fixa', ['8', ''])] })), null);
  assert.match(formProblem(form('crossfit')) ?? '', /WOD/);
  assert.equal(formProblem(form('home')), null);
});

test('séries e exercícios vazios não são salvos', () => {
  const a = toActivity(form('gym', { exercises: [gym(' Supino ', ['10', '22,5'], ['', '']), gym('', ['', ''])] }), [], now);
  assert.deepEqual(a.sets, [{ exercise: 'Supino', reps: 10, weightKg: 22.5, record: false }]);
  assert.equal(a.title, 'Treino de musculação');
});

test('recorde: só acima do melhor anterior e só a série mais pesada', () => {
  const first = saved('a', form('gym', { day: '2026-12-20', exercises: [gym('Supino', ['10', '40'])] }));
  assert.equal(first.sets[0].record, false);
  const next = form('gym', { exercises: [gym('SUPINO', ['10', '40'], ['8', '45'], ['6', '50'], ['6', '50'])] });
  assert.deepEqual(toActivity(next, [first], now).sets.map((s) => s.record), [false, false, true, false]);
});

test('recorde não olha para treinos mais novos nem para o próprio treino', () => {
  const newer = saved('a', form('gym', { day: '2026-12-21', exercises: [gym('Supino', ['10', '80'])] }));
  const older = saved('b', form('gym', { day: '2026-12-15', exercises: [gym('Supino', ['10', '40'])] }));
  const f = form('gym', { day: '2026-12-18', exercises: [gym('Supino', ['10', '50'])] });
  assert.equal(toActivity(f, [newer, older], now).sets[0].record, true);
  const self = { ...older, id: 'm1', sets: [{ ...older.sets[0], weightKg: 99 }] };
  assert.equal(toActivity(f, [self, older], now).sets[0].record, true);
});

test('o treino fica sempre no dia escolhido', () => {
  assert.equal(toActivity(form('home'), [], now).startAt.getHours(), 18);
  const early = new Date(2026, 11, 22, 0, 20);
  assert.equal(dayId(toActivity(form('home'), [], early).startAt), '2026-12-22');
  assert.equal(dayId(toActivity(form('home', { day: '2026-12-19' }), [], now).startAt), '2026-12-19');
});

test('texto da lista por modalidade', () => {
  const g = saved('a', form('gym', { minutes: '58', exercises: [gym('Remada', ['10', '100'], ['10', '100'])] }));
  assert.equal(activityLine(g), '58min · 2.000 kg');
  assert.equal(activityLine(saved('b', form('gym', { exercises: [gym('Barra fixa', ['8', ''])] }))), '1h00 · 1 série');
  const wod = form('crossfit', { result: '8:42', moves: [{ name: 'Thruster', reps: '45' }, { name: 'Barra fixa', reps: '' }] });
  assert.equal(activityLine(saved('c', wod)), '8:42 · Thruster e Barra fixa · RX');
  assert.equal(activityLine(saved('d', form('home', { minutes: '25', calories: '210' }))), '25min · 210 kcal');
  assert.equal(pace(8200, 2706), `5'30"/km`);
});

test('dia relativo', () => {
  assert.equal(relativeDay(new Date(2026, 11, 22, 0, 1), now), 'Hoje');
  assert.equal(relativeDay(new Date(2026, 11, 21, 23, 59), now), 'Ontem');
  assert.equal(relativeDay(new Date(2026, 11, 19), now), 'Sábado');
  assert.equal(relativeDay(new Date(2026, 11, 15), now), '15 dez');
  assert.equal(relativeDay(new Date(2025, 11, 15), now), '15 dez de 2025');
});
