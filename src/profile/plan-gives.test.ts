import assert from 'node:assert/strict';
import { test } from 'node:test';

import { settingsOf } from '../../ponte/ia.ts';
import { planGives, planHighlights } from './plan-gives.ts';

const titles = (list: { title: string }[]) => list.map((g) => g.title);

test('as fotos anunciadas são as que o servidor da IA libera de fábrica', () => {
  const { photosPlus, photosPro } = settingsOf(undefined);
  assert.ok(titles(planGives('plus')).includes(`${photosPlus} fotos do prato por mês`));
  assert.ok(titles(planGives('pro')).includes(`${photosPro} fotos do prato por mês`));
});

test('o cadastro mostra a dieta no Plus, e a dieta e o treino no PRO, com os números da pessoa', () => {
  const person = { meals: 4, days: 3, kcal: 2100 };
  assert.deepEqual(titles(planHighlights('plus', person)), ['Dieta montada pelo Leon', '20 fotos do prato por mês']);
  assert.deepEqual(titles(planHighlights('pro', person)), ['Dieta montada pelo Leon', 'Treino montado pelo Leon', '40 fotos do prato por mês']);
  assert.equal(planHighlights('pro', person)[0]!.text, 'Suas 4 refeições, dentro de 2.100 kcal');
  assert.equal(planHighlights('pro', person)[1]!.text, 'Para os seus 3 dias de treino');
});

test('o que ainda não existe fica marcado, e nenhum título se repete', () => {
  for (const plan of ['plus', 'pro'] as const) {
    const all = planGives(plan);
    assert.equal(new Set(titles(all)).size, all.length);
    assert.ok(all.some((g) => g.soon) && all.some((g) => !g.soon));
  }
  assert.equal(planGives('pro').find((g) => g.title === 'Treino montado pelo Leon')?.soon, true);
});
