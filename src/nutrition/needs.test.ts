import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EMPTY_ANSWERS, type Answers } from '../onboarding/flow.ts';
import { cups, dailyNeeds, needsFromAnswers, type Person } from './needs.ts';

const person = (patch: Partial<Person> = {}): Person => ({
  sex: 'masculino', age: 24, heightCm: 175, weightKg: 78, goal: 'perder', targetKg: 72, paceKg: 0.5, modalities: ['gym'], trainingDays: 4, minutes: 60,
  activity: 'sentado', dietStyle: 'flexivel', ...patch,
});
const fromMacros = (n: ReturnType<typeof dailyNeeds>) => n.proteinG * 4 + n.carbsG * 4 + n.fatG * 9;

test('conta feita à mão: homem de 24 anos, 1,75 m e 78 kg, que quer chegar a 72 kg', () => {
  // Repouso 780 + 1093,75 − 120 + 5 = 1758,75. Rotina × 1,4 = 2462,25. Treino (3,5 − 1) × 78 × 4 / 7 = 111,4. Ritmo 0,5 × 7700 / 7 = 550.
  const n = dailyNeeds(person());
  assert.equal(n.spentKcal, 2574);
  assert.equal(n.kcal, 2024);
  assert.equal(n.proteinG, 140);
  assert.equal(n.fatG, 70);
  assert.equal(n.carbsG, 209);
  assert.equal(n.fiberG, 28);
  // Água: 2960 × 1758,75 / 1691 = 3078,6, mais 500 × 4 / 7 = 285,7 do treino.
  assert.equal(n.waterMl, 3400);
  assert.equal(cups(n.waterMl), 11);
  assert.equal(n.weeks, 12);
  assert.equal(n.slowed, false);
});

test('o sexo muda só o repouso, e quem não diz fica no meio', () => {
  const kcal = (sex: Person['sex']) => dailyNeeds(person({ sex, targetKg: null, paceKg: null })).spentKcal;
  assert.ok(kcal('masculino') > kcal('outro') && kcal('outro') > kcal('feminino'));
  assert.equal(kcal('nao_dizer'), kcal(null));
});

test('treinar mais, mexer-se mais e pesar mais pedem mais energia', () => {
  const kcal = (patch: Partial<Person>) => dailyNeeds(person({ targetKg: null, paceKg: null, ...patch })).kcal;
  assert.ok(kcal({ trainingDays: 6 }) > kcal({ trainingDays: 2 }));
  assert.ok(kcal({ minutes: 90 }) > kcal({ minutes: 30 }));
  assert.ok(kcal({ activity: 'em_pe' }) > kcal({ activity: 'misto' }));
  assert.ok(kcal({ modalities: ['crossfit'] }) > kcal({ modalities: ['gym'] }));
  assert.ok(kcal({ weightKg: 90 }) > kcal({ weightKg: 70 }));
});

test('ganhar soma, perder tira e manter fica no gasto', () => {
  assert.equal(dailyNeeds(person({ goal: 'manter', targetKg: null, paceKg: null })).kcal, 2574);
  assert.equal(dailyNeeds(person({ goal: 'ganhar', targetKg: 82, paceKg: 0.3 })).kcal, 2904);
});

test('o ritmo não passa do piso, e o prazo acompanha', () => {
  const n = dailyNeeds(person({ sex: 'feminino', age: 60, heightCm: 150, weightKg: 60, targetKg: 50, paceKg: 0.6, trainingDays: 1, minutes: 30 }));
  assert.equal(n.kcal, 1200);
  assert.ok(n.slowed);
  assert.ok(n.weeks! > Math.ceil(10 / 0.6));
});

test('quem já gasta menos que o piso não recebe conta para perder', () => {
  const n = dailyNeeds(person({ age: 90, heightCm: 145, weightKg: 45, targetKg: 40, paceKg: 0.4, trainingDays: 0 }));
  assert.equal(n.kcal, n.spentKcal);
  assert.equal(n.weeks, null);
});

test('peso muito alto não infla a proteína, e mais peso nunca dá menos', () => {
  assert.ok(dailyNeeds(person({ weightKg: 160 })).proteinG <= 200);
  for (const heightCm of [150, 175, 200])
    for (let weightKg = 40; weightKg < 250; weightKg += 0.5) {
      const [a, b] = [weightKg, weightKg + 0.5].map((w) => dailyNeeds(person({ heightCm, weightKg: w, targetKg: null, paceKg: null })));
      assert.ok(b!.proteinG >= a!.proteinG && b!.waterMl >= a!.waterMl && b!.kcal >= a!.kcal, `${heightCm} cm, ${weightKg} kg`);
    }
});

test('um quilo a mais já aparece em proteína e calorias', () => {
  const [a, b] = [78, 79].map((weightKg) => dailyNeeds(person({ weightKg })));
  assert.ok(b!.proteinG > a!.proteinG && b!.kcal > a!.kcal);
});

test('sem treinar, o corpo de referência bebe perto de 3 L (homem) e 2,2 L (mulher)', () => {
  const rest = { trainingDays: 0, targetKg: null, paceKg: null };
  assert.equal(dailyNeeds(person({ ...rest, heightCm: 177, weightKg: 70 })).waterMl, 3000);
  assert.equal(dailyNeeds(person({ ...rest, sex: 'feminino', heightCm: 163, weightKg: 57 })).waterMl, 2200);
});

test('peso, altura, idade, sexo e treino mudam a água', () => {
  const water = (patch: Partial<Person>) => dailyNeeds(person(patch)).waterMl;
  const same = water({});
  assert.ok(water({ weightKg: 88 }) > same && water({ heightCm: 190 }) > same && water({ age: 40 }) < same && water({ sex: 'feminino' }) < same);
  assert.ok(water({ trainingDays: 6 }) > same);
});

test('a proteína sobe com o treino, sempre entre 1,4 e 2 g por quilo', () => {
  const perKg = (patch: Partial<Person>) => dailyNeeds(person({ targetKg: null, paceKg: null, ...patch })).proteinG / 78;
  assert.ok(perKg({ trainingDays: 6 }) > perKg({ trainingDays: 2 }));
  assert.ok(perKg({ goal: 'manter', trainingDays: 0 }) > 1.39 && perKg({ trainingDays: 7, minutes: 180 }) < 2.01);
});

test('a conta aberta soma as calorias', () => {
  for (const weightKg of [45, 78, 140]) {
    const { parts, kcal } = dailyNeeds(person({ weightKg, targetKg: weightKg - 4 }));
    assert.equal(parts.resting + parts.routine + parts.training + parts.goal, kcal);
  }
});

test('sono por idade', () => {
  assert.deepEqual([18, 64, 65].map((age) => dailyNeeds(person({ age })).sleepH[1]), [9, 9, 8]);
});

test('para qualquer pessoa, os macros somam as calorias e ficam em faixas seguras', () => {
  for (const sex of ['masculino', 'feminino', 'outro'] as const)
    for (const age of [18, 40, 70, 100])
      for (const heightCm of [120, 150, 175, 220])
        for (const weightKg of [35, 60, 95, 250])
          for (const goal of ['perder', 'ganhar', 'recomposicao', 'manter'] as const)
            for (const dietStyle of ['flexivel', 'low_carb']) {
              const change = goal === 'perder' ? -5 : goal === 'ganhar' ? 5 : 0;
              const n = dailyNeeds(person({ sex, age, heightCm, weightKg, goal, dietStyle, targetKg: change ? weightKg + change : null, paceKg: change ? 0.5 : null }));
              const who = JSON.stringify({ sex, age, heightCm, weightKg, goal, dietStyle, n });
              assert.ok(Object.values({ ...n, parts: null }).flat().every((v) => v === null || typeof v === 'boolean' || (Number.isFinite(v) && v > 0)), who);
              assert.ok(Math.abs(fromMacros(n) - n.kcal) <= 3, who);
              if (goal === 'perder') assert.ok(n.kcal <= n.spentKcal && n.kcal >= Math.min(1200, n.spentKcal), who);
              if (dietStyle === 'flexivel') assert.ok(n.fatG * 9 >= 0.19 * n.kcal && n.fatG * 9 <= 0.36 * n.kcal, who);
              else assert.ok(n.carbsG * 4 <= 0.27 * n.kcal, who);
            }
});

const answers = (patch: Partial<Answers>): Answers => ({ ...EMPTY_ANSWERS, sex: 'masculino', modalities: ['gym'], days: [0, 2, 4], activity: 'misto', ...patch });
const today = new Date(2026, 11, 31);

test('sem autorização para o corpo não há números', () => {
  assert.equal(needsFromAnswers(answers({ bodyConsent: false }), today), null);
  assert.equal(needsFromAnswers(answers({ bodyConsent: null }), today), null);
});

test('a meta de um objetivo trocado não entra na conta', () => {
  const old = needsFromAnswers(answers({ bodyConsent: true, goal: 'manter', targetKg: 60, paceKg: 0.5 }), today)!;
  assert.equal(old.kcal, old.spentKcal);
  assert.equal(old.weeks, null);
});

test('com menos de 18 anos: repouso da FAO/OMS, perda de até meio quilo e nunca abaixo do repouso', () => {
  const teen = (patch: Partial<Person>) => dailyNeeds(person({ age: 16, ...patch }));
  assert.equal(teen({ weightKg: 70 }).parts.resting, Math.round(17.686 * 70 + 658.2));
  assert.equal(teen({ sex: 'feminino', weightKg: 60 }).parts.resting, Math.round(13.384 * 60 + 692.6));
  const fast = teen({ weightKg: 95, targetKg: 80, paceKg: 1 });
  assert.equal(fast.kcal, teen({ weightKg: 95, targetKg: 80, paceKg: 0.5 }).kcal);
  assert.equal(fast.weeks, 30);
  const still = teen({ sex: 'feminino', weightKg: 80, targetKg: 65, paceKg: 0.5, activity: 'sentado', trainingDays: 0 });
  assert.ok(still.kcal >= still.parts.resting);
  assert.deepEqual(still.sleepH, [8, 10]);
});
