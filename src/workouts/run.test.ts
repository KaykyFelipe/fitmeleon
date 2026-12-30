import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decodePolyline } from '../lib/geo.ts';
import type { Activity } from '../profile/types.ts';
import { estimate, kcalOf } from './calories.ts';
import {
  activeMs, averagePace, endRun, GAP_MS, interrupt, isFastestKm, isLongest, isPaused, kmPace, kmText, makeClock, newRun, paceText, pauseRun, record, reopen, resumeRun, routeLines, runActivity,
  segments, signalOf, splits, type Fix, type RunSession, type TrackPoint,
} from './run.ts';

const T0 = new Date(2026, 11, 23, 6, 18).getTime();
const DEGREE = 111_195;
/** Ponto a tantos metros ao norte da largada, tantos segundos depois dela. */
const at = (meters: number, seconds: number, extra: Partial<Fix> = {}): Fix => ({
  lat: -23.5 + meters / DEGREE, lng: -46.6, at: T0 + seconds * 1000, accuracy: 5, speed: 3, ...extra,
});
/** Um ponto por segundo, em ritmo constante. */
const steady = (seconds: number, speed: number, from = 1, meters = 0) => Array.from({ length: seconds }, (_, i) => at(meters + i * speed, from + i));

function play(s: RunSession, fixes: Fix[]): { session: RunSession; track: TrackPoint[] } {
  const { session, added } = record(s, fixes);
  return { session, track: added };
}

test('ritmo constante: distância, quilômetros e ritmo', () => {
  const { session: s } = play(newRun('a', T0, true), steady(1001, 3));
  assert.ok(Math.abs(s.distanceM - 3000) < 6, `veio ${s.distanceM}`);
  assert.equal(splits(s).length, 2);
  splits(s).forEach((k) => assert.ok(Math.abs(k - 333) <= 2, `veio ${k}`));
  assert.ok(Math.abs((averagePace(s, T0 + 1001_000) ?? 0) - 333) < 3);
  assert.ok(Math.abs((kmPace(s, T0 + 1001_000) ?? 0) - 333) < 4);
});

test('um ponto por vez ou em lotes dá a mesma corrida', () => {
  const fixes = steady(500, 2.7);
  const batch = play(newRun('a', T0, true), fixes).session;
  let one = newRun('a', T0, true);
  for (const f of fixes) one = record(one, [f]).session;
  assert.deepEqual(one, batch);
  // Um lote repetido não soma de novo.
  assert.deepEqual(record(batch, fixes.slice(-50)).session, batch);
});

test('parada no sinal: o tremor do GPS não vira distância', () => {
  const shake = Array.from({ length: 120 }, (_, i) => at(100 + Math.sin(i) * 4, 60 + i, { speed: 0.1 }));
  const { session: s } = play(newRun('a', T0, true), [...steady(35, 3), ...shake]);
  assert.ok(s.distanceM < 112, `veio ${s.distanceM}`);
});

test('salto e sinal ruim ficam de fora', () => {
  const s = play(newRun('a', T0, true), [...steady(60, 3), at(900, 61), at(183, 62), at(186, 63, { accuracy: 80 }), at(189, 64)]).session;
  assert.ok(Math.abs(s.distanceM - 189) < 6, `veio ${s.distanceM}`);
});

test('ponto antigo, guardado de antes da largada, não conta', () => {
  const s = play(newRun('a', T0, true), [at(-5000, -30), at(0, 1), at(6, 3)]).session;
  assert.ok(Math.abs(s.distanceM - 6) < 0.5);
});

test('túnel: sem sinal, liga os dois lados em linha reta', () => {
  const s = play(newRun('a', T0, true), [...steady(60, 3), at(600, 200)]).session;
  assert.ok(Math.abs(s.distanceM - 600) < 6);
  assert.equal(s.pauses.length, 0);
});

test('pausa: nem o tempo nem o caminho andado nela contam', () => {
  let { session: s, track } = play(newRun('a', T0, true), steady(101, 3));
  s = pauseRun(s, T0 + 101_000);
  assert.ok(isPaused(s));
  assert.equal(pauseRun(s, T0 + 150_000), s, 'pausar de novo não muda nada');
  const walking = record(s, [at(320, 120), at(400, 160)]);
  assert.equal(walking.added.length, 0);
  s = resumeRun(walking.session, T0 + 201_000);
  const after = record(s, steady(101, 3, 202, 400));
  s = after.session;
  track = [...track, ...after.added];
  assert.ok(Math.abs(s.distanceM - 600) < 8, `veio ${s.distanceM}`);
  assert.equal(activeMs(s, T0 + 302_000), 202_000);
  assert.equal(segments(track).length, 2, 'o desenho quebra na pausa');
  assert.equal(routeLines(track).length, 2);
});

test('lote que chega depois da pausa ainda traz o que veio antes dela', () => {
  const paused = pauseRun(play(newRun('a', T0, true), steady(50, 3)).session, T0 + 70_000);
  const s = record(paused, steady(40, 3, 51, 150)).session;
  assert.ok(Math.abs(s.distanceM - 205) < 8, `veio ${s.distanceM}`);
});

test('terminar: vale a hora da pausa, e pontos atrasados não esticam a corrida', () => {
  const s = endRun(pauseRun(play(newRun('a', T0, true), steady(101, 3)).session, T0 + 101_000), T0 + 500_000);
  assert.equal(s.endedAt, T0 + 101_000);
  assert.equal(activeMs(s, T0 + 999_000), 101_000);
  assert.equal(record(s, [at(900, 480)]).session.distanceM, s.distanceM);
  assert.equal(endRun(newRun('b', T0, true), T0 + 5000).endedAt, T0 + 5000);
});

test('app fechado no meio: volta pausado na última notícia do GPS', () => {
  const { session } = play(newRun('a', T0, true), steady(101, 3));
  assert.equal(reopen(session, session.seenAt + GAP_MS), session, 'um intervalo curto segue normal');
  const back = reopen(session, session.seenAt + 3_600_000);
  assert.ok(isPaused(back) && back.interrupted);
  assert.equal(activeMs(back, session.seenAt + 3_600_000), activeMs(session, session.seenAt));
  const ended = endRun(session, session.seenAt + 1000);
  assert.equal(reopen(ended, session.seenAt + 3_600_000), ended, 'corrida terminada não vira pausa');
});

test('a tela caiu: a corrida pausa mesmo com o GPS em dia, e continuar segue dali', () => {
  const { session } = play(newRun('a', T0, true), steady(101, 3));
  const back = interrupt(session);
  assert.ok(isPaused(back) && back.interrupted);
  assert.equal(back.distanceM, session.distanceM);
  assert.equal(interrupt(back), back);
  const again = resumeRun(back, session.seenAt + 60_000);
  assert.ok(!isPaused(again) && !again.interrupted);
  const early = interrupt(newRun('b', T0, true));
  assert.equal(activeMs(early, T0 + 60_000), 0, 'caiu na contagem: nenhum tempo correu');
});

test('atividade: título, tempo e quilômetros', () => {
  const s = endRun(play(newRun('a', T0, true), steady(1001, 3)).session, T0 + 1001_000);
  const a = runActivity(s);
  assert.equal(a.title, 'Corrida de quarta');
  assert.equal(a.durationS, 1001);
  assert.equal(a.run?.elevationM, null);
  assert.equal(a.run?.splits?.length, 2);
  assert.ok(Number.isInteger(a.run?.distanceM));
});

/** Sobe 1 m a cada 20 m, partindo de 736 m. */
const uphill = (seconds: number, from = 1, meters = 0) =>
  steady(seconds, 3, from, meters).map((f, i) => ({ ...f, height: { m: 736 + (meters + i * 3) / 20, error: 3 } }));

test('atividade: elevação ganha e elevação média, com a altura do GPS', () => {
  const s = endRun({ ...play(newRun('a', T0, true), uphill(1001)).session, sea: -4 }, T0 + 1001_000);
  const { run } = runActivity(s);
  assert.ok(Math.abs((run?.elevationM ?? 0) - 150) <= 6, `veio ${run?.elevationM}`);
  assert.ok(Math.abs((run?.altitudeM ?? 0) - 815) <= 3, `veio ${run?.altitudeM}`);
  assert.ok(Number.isInteger(run?.elevationM) && Number.isInteger(run?.altitudeM));
});

test('elevação: parada e pausa não somam, e o salto do GPS não vira morro', () => {
  const flat = steady(300, 3).map((f, i) => ({ ...f, height: { m: i === 150 ? 860 : 740, error: 3 } }));
  const still = Array.from({ length: 200 }, (_, i) => at(897 + Math.sin(i), 301 + i, { speed: 0, height: { m: 740 + i / 5, error: 3 } }));
  const { session } = play(newRun('a', T0, true), [...flat, ...still]);
  assert.equal(runActivity(session).run?.elevationM, 0);
  const paused = resumeRun(pauseRun(play(newRun('b', T0, true), flat).session, T0 + 301_000), T0 + 400_000);
  const after = record(paused, steady(300, 3, 401, 900).map((f) => ({ ...f, height: { m: 790, error: 3 } }))).session;
  assert.equal(runActivity(after).run?.elevationM, 0);
});

test('percurso vai e volta do banco', () => {
  const { track } = play(newRun('a', T0, true), steady(200, 3));
  const [line] = routeLines(track);
  assert.equal(decodePolyline(line).length, track.length);
});

test('textos', () => {
  assert.equal(kmText(4999), '4,99');
  assert.equal(kmText(0), '0,00');
  assert.equal(paceText(345), '5:45');
  assert.equal(paceText(359.7), '6:00');
  assert.equal(paceText(null), '--');
  assert.equal(averagePace(newRun('a', T0, true), T0 + 9000), null);
});

test('relógio do celular errado: acerta pela menor demora', () => {
  const right = makeClock();
  assert.deepEqual([right(T0 - 60_000, T0), right(T0, T0 + 200), right(T0 + 1000, T0 + 1100)], [T0 - 60_000, T0, T0 + 1000], 'relógio certo não muda nada');
  const ahead = makeClock();
  const five = 300_000;
  [0, 1000].forEach((ms) => ahead(T0 + ms, T0 + ms + five + 80));
  assert.equal(ahead(T0 + 2000, T0 + 2000 + five + 90), T0 + 2000 + five + 80);
});

test('sinal do GPS', () => {
  assert.equal(signalOf(null, 0), 'searching');
  assert.equal(signalOf(5, 20_000), 'searching');
  assert.equal(signalOf(60, 0), 'weak');
  assert.equal(signalOf(20, 0), 'good');
  assert.equal(signalOf(5, 0), 'strong');
});

test('km mais rápido: só com outra corrida para comparar', () => {
  const run = (splits?: number[]) => ({ modality: 'run', run: { distanceM: 3000, elevationM: null, splits } }) as Activity;
  assert.equal(isFastestKm('run', [300], [run()]), false);
  assert.equal(isFastestKm('run', [300, 310], [run([305, 320])]), true);
  assert.equal(isFastestKm('run', [305], [run([305])]), false);
  assert.equal(isFastestKm('run', [], [run([305])]), false);
});

test('mais longa: a primeira corrida não é recorde', () => {
  const run = (distanceM: number) => ({ modality: 'run', run: { distanceM, elevationM: null } }) as Activity;
  assert.equal(isLongest('run', 5000, []), false);
  assert.equal(isLongest('run', 5000, [run(4000)]), true);
  assert.equal(isLongest('run', 5000, [run(5000)]), false);
});

/** GPS de cidade: o ponto escorrega devagar em volta do lugar certo, como entre prédios. `speed` é o que o celular informa. */
function city(legs: [seconds: number, speed: number][], speedOf: (v: number, noise: number) => number | null, seed = 7): Fix[] {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const noise = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  let [meters, north, east, t] = [0, 0, 0, 0];
  return legs.flatMap(([seconds, v]) =>
    Array.from({ length: seconds }, () => {
      t++;
      meters += v;
      [north, east] = [north * 0.975 + noise() * 1.3, east * 0.975 + noise() * 1.3];
      return { ...at(meters + north, t, { accuracy: 8, speed: speedOf(v, Math.abs(noise())) }), lng: -46.6 + east / DEGREE };
    }),
  );
}
const measured = (v: number, noise: number) => v + noise * 0.15;
const walk = (fixes: Fix[]) => play(newRun('a', T0, true, 'walk'), fixes).session;

test('dez minutos parada: nenhuma distância, mesmo com o GPS escorregando', () => {
  for (const seed of [1, 2, 3, 4, 5]) assert.equal(walk(city([[600, 0]], measured, seed)).distanceM, 0);
  // iPhone parado: a velocidade vem negativa, "não sei". Depois de andar um pouco, isso já quer dizer parada.
  const s = walk(city([[120, 1.35], [600, 0]], (v) => v || -1));
  assert.ok(s.distanceM < 200, `veio ${s.distanceM}`);
});

test('anda, para e anda: o tempo parado não soma, e o ritmo médio piora enquanto a pessoa espera', () => {
  const fixes = city([[300, 1.35], [300, 0], [300, 1.35]], measured);
  const [walked, waited, all] = [walk(fixes.slice(0, 310)), walk(fixes.slice(0, 600)), walk(fixes)];
  assert.ok(waited.distanceM - walked.distanceM < 6, `parada, somou ${waited.distanceM - walked.distanceM}`);
  assert.ok((averagePace(waited, T0 + 600_000) ?? 0) > 1.8 * (averagePace(walked, T0 + 310_000) ?? Infinity));
  assert.ok(Math.abs(all.distanceM - 810) < 100, `veio ${all.distanceM}`);
});

test('celular que não informa a velocidade: a caminhada conta, e a parada quase não', () => {
  for (const none of [0, -1, null]) {
    const waited = walk(city([[600, 0]], () => none)).distanceM;
    assert.ok(waited < 110, `parada, veio ${waited}`);
    const walked = walk(city([[600, 1.35]], () => none)).distanceM;
    assert.ok(Math.abs(walked - 810) < 100, `andando, veio ${walked}`);
  }
});

test('trilha bem devagar ainda é andar', () => {
  const s = play(newRun('a', T0, true, 'hike'), city([[900, 0.5]], measured)).session;
  assert.ok(s.distanceM > 400, `veio ${s.distanceM}`);
});

test('calorias: somam por trecho, crescem com a velocidade e, parada, não somam', () => {
  const kcal = (s: RunSession) => kcalOf(s.effort, 80);
  const [slow, fast] = [play(newRun('a', T0, true), steady(1800, 2.5)).session, play(newRun('a', T0, true), steady(1800, 3.3)).session];
  // Meia hora com 80 kg a 9 km/h, gasto 9, menos 1 do repouso: a tabela dá 320.
  assert.ok(Math.abs(kcal(slow) - 319) < 8, `veio ${kcal(slow)}`);
  assert.ok(kcal(fast) > kcal(slow) * 1.15);
  const walked = walk(steady(600, 1.4));
  const waited = record(walked, Array.from({ length: 600 }, (_, i) => at(840, 601 + i, { speed: 0 }))).session;
  assert.ok(kcal(waited) - kcal(walked) < 1, `parada, veio ${kcal(waited) - kcal(walked)}`);
});

test('calorias de 260 metros andando: perto de 12 com 80 kg, esperando parada ou não, e com o GPS balançando', () => {
  const kcal = (fixes: Fix[]) => {
    const s = walk(fixes);
    return { kcal: kcalOf(s.effort, 80), km: s.distanceM / 1000 };
  };
  const direct = kcal(steady(201, 1.3));
  assert.ok(Math.abs(direct.kcal - 11.3) < 1.5, `veio ${direct.kcal}`);
  for (const seed of [1, 2, 3, 4, 5]) {
    const [walked, waited] = [kcal(city([[200, 1.3], [15, 0]], measured, seed)), kcal(city([[200, 1.3], [600, 0]], measured, seed))];
    assert.ok(waited.kcal - walked.kcal < 1.5, `a espera somou ${waited.kcal - walked.kcal}`);
    // De 0,5 a 0,65 kcal por quilo em cada quilômetro.
    const rate = waited.kcal / 80 / waited.km;
    assert.ok(rate > 0.48 && rate < 0.68, `veio ${rate}`);
  }
});

test('calorias: o ritmo médio segura a velocidade de um trecho só', () => {
  // Cinco minutos a 5 km/h e um trecho que o GPS diz ser a 7,9.
  const s = walk([...steady(300, 1.4), ...steady(15, 2.2, 301, 420)]);
  const before = walk(steady(300, 1.4));
  const alone = (moveKcal: number) => (moveKcal * 80 * 15) / 3600;
  // Sozinho, esse trecho gastaria 6,6 vezes o repouso além dele.
  assert.ok(kcalOf(s.effort - before.effort, 80) < alone(6.6) * 0.9);
});

test('a atividade salva leva o gasto médio, e o resumo repete as calorias da tela', () => {
  const s = endRun(play(newRun('a', T0, true), [...steady(600, 3), ...steady(600, 1.2, 601, 1800)]).session, T0 + 1200_000);
  const a: Activity = { id: 'a', ...runActivity(s) };
  assert.ok(Math.abs(estimate(a, 70) - kcalOf(s.effort, 70)) <= 3, `${estimate(a, 70)} e ${kcalOf(s.effort, 70)}`);
  assert.equal(runActivity(endRun(newRun('b', T0, true), T0)).run?.active, undefined);
});
