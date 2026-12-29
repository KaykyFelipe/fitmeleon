import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { SPORT_COLORS, MODALITY_COLORS } from '../theme/modalities.ts';
import { findSports, heroOf, mainNumber, MORE_SPORTS, newSport, rowPace, sportData, sportLines, sportMet, SPORT_IDS, toSport, type Nums, type Picks, type SportId } from './more-sports.ts';

const done = (id: SportId, nums: Nums = {}, picks: Picks = {}) => sportData(id, { ...newSport(id), nums: { ...newSport(id).nums, ...nums }, picks });

test('são 17 esportes, cada um com a sua cor, diferente também das quatro principais', () => {
  assert.equal(SPORT_IDS.length, 17);
  for (const mode of ['dark', 'light'] as const) {
    const main = MODALITY_COLORS[mode];
    const all = [...SPORT_IDS.map((id) => SPORT_COLORS[mode][id]), main.gym, main.run, main.crossfit, main.home];
    assert.ok(all.every((c) => /^#[0-9a-f]{6}$/.test(c)));
    assert.equal(new Set(all).size, 21);
  }
});

test('0 x 0 só vira resultado se a pessoa mexeu no placar', () => {
  assert.deepEqual(done('futebol').nums, {});
  assert.deepEqual(done('futebol', { us: 0, them: 0 }).nums, { us: 0, them: 0 });
  assert.equal(mainNumber(done('futebol', { us: 3 }))?.value, '3 x 0');
  assert.equal(mainNumber(done('futebol')), null);
});

test('caratê só tem pontos no kumite', () => {
  assert.equal(heroOf('carate', {}).kind, 'time');
  assert.equal(heroOf('carate', { training: 'Kata' }).kind, 'time');
  assert.equal(heroOf('carate', { training: 'Kumite' }).kind, 'versus');
  assert.deepEqual(done('carate', { us: 5, them: 3 }, { training: 'Kata' }).nums, {});
  assert.equal(mainNumber(done('carate', { us: 5, them: 3 }, { training: 'Kumite' }))?.value, '5 x 3');
});

test('natação multiplica a piscina, e sem piscinas nadadas não guarda o tamanho', () => {
  assert.equal(mainNumber(done('natacao', { laps: 60 }))?.value, '1.500 m');
  assert.deepEqual(done('natacao').nums, {});
});

test('tênis: sets jogados, quem levou cada um e o terceiro que não houve', () => {
  const s = done('tenis', { s1us: 6, s1them: 4, s2us: 3, s2them: 6, s3us: 7, s3them: 5 });
  assert.deepEqual(mainNumber(s), { value: '2 x 1', label: 'sets' });
  assert.deepEqual(sportLines(s, 3600).slice(0, 3), [['1º set', '6 x 4'], ['2º set', '3 x 6'], ['3º set', '7 x 5']]);
  assert.deepEqual(sportLines(done('tenis', { s1us: 6, s1them: 0, s2us: 6, s2them: 0 }), 3600), [['1º set', '6 x 0'], ['2º set', '6 x 0']]);
});

test('remo: o ritmo de 500 m sai da distância e do tempo', () => {
  assert.equal(rowPace(5000, 1320), '2:12 /500 m');
  assert.equal(rowPace(0, 1320), null);
  assert.deepEqual(sportLines(done('remo', { meters: 5000, spm: 24 }, { place: 'Ergômetro' }), 1320), [['Distância', '5.000 m'], ['Onde', 'Ergômetro'], ['Remadas por minuto', '24'], ['Ritmo', '2:12 /500 m']]);
});

test('rounds: o tempo de cada um e o descanso só entram com eles', () => {
  assert.deepEqual(done('boxe').nums, {});
  assert.deepEqual(sportLines(done('boxe', { rounds: 3 }), 3000), [['Rounds', '3'], ['Cada round', '3 min'], ['Descanso', '1 min']]);
  assert.equal(done('muay-thai', { rounds: 1, restS: 0 }).nums.restS, 0);
});

test('o registro novo repete as escolhas do último, não os números do dia', () => {
  const sport = { ...done('natacao', { laps: 40, pool: 50 }, { style: 'Peito' }), effort: 4 as const };
  assert.deepEqual(newSport('natacao', { sport, durationS: 2705 }), { nums: { pool: 50 }, picks: { style: 'Peito' }, effort: null, durationS: 2700 });
  assert.equal(newSport('ioga').durationS, 3600);
});

test('o que vem do banco passa por uma peneira', () => {
  assert.equal(toSport({ id: 'xadrez' }), null);
  assert.equal(toSport(null), null);
  assert.deepEqual(toSport({ id: 'futebol', nums: { us: 3, them: -1, goals: '2', outra: 9 }, picks: { kind: 'Society', board: 'Fish' }, effort: 9 }), { id: 'futebol', nums: { us: 3 }, picks: { kind: 'Society' }, effort: null });
});

test('gasto: do muito leve ao máximo, nunca desce, e sem esforço vale o médio', () => {
  for (const id of SPORT_IDS) {
    const list = ([0, 1, 2, 3, 4] as const).map((effort) => sportMet({ id, effort }));
    assert.ok(list.every((m, i) => i === 0 || m >= list[i - 1]), id);
    assert.equal(sportMet({ id, effort: null }), MORE_SPORTS[id].met[1]);
  }
});

test('busca sem acento', () => {
  assert.deepEqual(findSports('volei'), ['volei']);
  assert.deepEqual(findSports('TÊNIS'), ['tenis', 'tenis-de-mesa']);
  assert.equal(findSports('').length, 17);
});

/** O índice importa imagens, que o Node não abre: aqui ele é lido como texto. */
const ART = readFileSync(new URL('./sport-art.ts', import.meta.url), 'utf8');
test('todo esporte tem imagens, e o ritmo passa por todos os quadros, sem saltos e sem travar', () => {
  const arts = [...ART.matchAll(/loop: (\d+),\s+turns: (\d+),[^]*?pace: '([^']+)'/g)];
  assert.equal(arts.length, SPORT_IDS.length);
  SPORT_IDS.forEach((id) => {
    const start = ART.search(new RegExp(`^  '?${id}'?: `, 'm'));
    const art = arts.find((a) => a.index > start);
    assert.ok(start >= 0 && art, id);
    const [loop, turns] = [Number(art[1]), Number(art[2])];
    const files = [...ART.matchAll(new RegExp(`@/(assets/sports/${id}(?:-\\d|-first|-still)?(?:-lit)?\\.webp)`, 'g'))].map((m) => m[1]);
    // Folhas de 16, mais a primeira pose e a parada, cada uma com a imagem do corpo e a do músculo.
    assert.equal(new Set(files).size, (loop / 16 + 2) * 2, id);
    for (const f of files) assert.ok(existsSync(new URL(`../../${f}`, import.meta.url)), f);
    const pace = JSON.parse(`"${art[3]}"`) as string;
    const frames = [...pace].map((c) => c.charCodeAt(0) - 48);
    assert.ok(Math.max(...frames) === loop - 1 && Math.min(...frames) === 0, id);
    // Do último quadro para o primeiro também é um passo.
    assert.ok(frames.every((f, i) => (frames[(i + 1) % frames.length] - f + loop) % loop <= loop / 16), id);
    const seconds = 14 / turns;
    assert.ok(Math.abs(pace.length - Math.round(seconds * 60)) <= 1, id);
    // Só o gesto lento, de mais de 4 segundos, pode ter menos de 20 quadros por segundo.
    assert.ok(loop / seconds >= (seconds > 4 ? 13 : 20), id);
  });
});
