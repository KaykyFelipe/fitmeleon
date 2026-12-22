/// <reference types="node" />
// Testes das regras do onboarding. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ageOn, answersToSave, canContinue, EMPTY_ANSWERS, formatHeight, formatWeight, isFullName, minHealthyKg, nextStep, paceRange, previousStep, progress,
  projection, targetRange, toggle, visibleSteps, type Answers,
} from './flow.ts';

const today = new Date(2026, 11, 22);
const answers = (patch: Partial<Answers>): Answers => ({ ...EMPTY_ANSWERS, ...patch });

test('nome precisa de sobrenome', () => {
  assert.equal(isFullName('Marina'), false);
  assert.equal(isFullName('Marina  '), false);
  assert.equal(isFullName(' Marina Alves '), true);
});

test('18 anos conta a partir do dia do aniversário', () => {
  assert.equal(ageOn({ day: 22, month: 12, year: 2008 }, today), 18);
  assert.equal(ageOn({ day: 23, month: 12, year: 2008 }, today), 17);
  assert.equal(canContinue('aniversario', answers({ birth: { day: 23, month: 12, year: 2008 } }), today), false);
});

test('sem o aceite, nenhuma pergunta de corpo aparece', () => {
  for (const bodyConsent of [null, false]) {
    const steps = visibleSteps(answers({ goal: 'perder', bodyConsent, targetKg: 65, paceKg: 0.5 }));
    for (const s of ['biotipo', 'altura', 'peso', 'meta', 'ritmo', 'projecao'] as const) assert.ok(!steps.includes(s), s);
  }
});

test('o aceite vem antes de qualquer pergunta de corpo', () => {
  const steps = visibleSteps(answers({ goal: 'perder', bodyConsent: true, targetKg: 65, paceKg: 0.5 }));
  assert.ok(steps.indexOf('corpo-aceite') < steps.indexOf('biotipo'));
  assert.equal(nextStep('peso', answers({ goal: 'perder', bodyConsent: true })), 'meta');
});

test('manter o peso não pede meta nem ritmo', () => {
  const steps = visibleSteps(answers({ goal: 'manter', bodyConsent: true }));
  assert.ok(steps.includes('peso'));
  assert.ok(!steps.includes('meta') && !steps.includes('ritmo') && !steps.includes('projecao'));
});

test('a meta nunca fica abaixo do peso saudável', () => {
  assert.equal(minHealthyKg(170), 53.5);
  assert.deepEqual(targetRange({ goal: 'perder', heightCm: 170, weightKg: 70 }), { min: 53.5, max: 69.5 });
  // Quem já está no limite não recebe meta de perda.
  assert.equal(targetRange({ goal: 'perder', heightCm: 170, weightKg: 53 }), null);
  assert.equal(targetRange({ goal: 'recomposicao', heightCm: 170, weightKg: 55 })?.min, 53.5);
});

test('ritmo de perda tem teto de 1% do peso e de 1 kg', () => {
  assert.equal(paceRange({ weightKg: 60, targetKg: 55 }).max, 0.6);
  assert.equal(paceRange({ weightKg: 140, targetKg: 100 }).max, 1);
  assert.equal(paceRange({ weightKg: 60, targetKg: 65 }).max, 0.5);
});

test('projeção em semanas e data', () => {
  const p = projection({ weightKg: 74, targetKg: 69, paceKg: 0.5 }, today);
  assert.equal(p?.weeks, 10);
  assert.deepEqual([p?.date.getDate(), p?.date.getMonth(), p?.date.getFullYear()], [2, 2, 2027]);
  assert.equal(projection({ weightKg: 70, targetKg: 69.7, paceKg: 0.1 }, today)?.weeks, 3);
  assert.equal(projection({ weightKg: 70, targetKg: 70, paceKg: 0.5 }, today), null);
});

test('só corrida pula a tela de músculos', () => {
  assert.ok(!visibleSteps(answers({ modalities: ['run'] })).includes('musculos'));
  assert.ok(visibleSteps(answers({ modalities: ['run', 'gym'] })).includes('musculos'));
});

test('voltar pula os capítulos', () => {
  assert.equal(previousStep('objetivo', EMPTY_ANSWERS), 'comunidade');
  assert.equal(previousStep('nome', EMPTY_ANSWERS), null);
});

test('progresso só cresce e termina em 100%', () => {
  const a = answers({ goal: 'perder', bodyConsent: true, targetKg: 65, paceKg: 0.5, modalities: ['gym'] });
  const values = visibleSteps(a).filter((s) => !s.startsWith('cap-')).map((s) => progress(s, a));
  assert.ok(values.every((v, i) => i === 0 || v > values[i - 1]!));
  assert.equal(values.at(-1), 1);
});

test('no máximo três músculos', () => {
  assert.deepEqual(toggle(['peito', 'costas', 'pernas'], 'ombros', 3), ['peito', 'costas', 'pernas']);
  assert.deepEqual(toggle(['peito', 'costas', 'pernas'], 'costas', 3), ['peito', 'pernas']);
});

test('unidades', () => {
  assert.equal(formatWeight(67.5, 'kg'), '67,5');
  assert.equal(formatWeight(67.5, 'lb'), '149');
  assert.equal(formatHeight(170, 'cm'), '170');
  assert.equal(formatHeight(170, 'ft'), `5'7"`);
  assert.equal(formatHeight(182, 'ft'), `6'0"`);
});

test('dados do corpo só vão para a conta com o aceite', () => {
  const a = answers({ name: ' Marina  Alves ', goal: 'perder', targetKg: 65, paceKg: 0.5, allergies: ['ovo'] });
  assert.equal(answersToSave({ ...a, bodyConsent: false }).body, null);
  const general = JSON.stringify(answersToSave({ ...a, bodyConsent: true }).general);
  for (const field of ['weightKg', 'heightCm', 'allergies', 'targetKg']) assert.ok(!general.includes(field), field);
  assert.equal(answersToSave({ ...a, bodyConsent: true }).body?.targetKg, 65);
  assert.equal(answersToSave(a).general.name, 'Marina Alves');
});

test('meta antiga não é salva se o objetivo mudou', () => {
  const body = answersToSave(answers({ goal: 'manter', bodyConsent: true, targetKg: 65, paceKg: 0.5 })).body;
  assert.equal(body?.targetKg, null);
  assert.equal(body?.paceKg, null);
});
