/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '@/profile/types';
import { decodePolyline, distanceM, encodePolyline } from '../lib/geo.ts';
import { attachmentOf, conversation, drawing, goesInPost, lastToPost, lineOf, musclesOf, numbersOf, postedActivities, publicRoute, readyToPost, safeRoute, stampOf, timeAgo, trimSegments } from './post.ts';

const now = new Date(2026, 11, 23, 18, 0);
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000);
const activity = (change: Partial<Activity>): Activity => ({
  id: 'a', modality: 'gym', title: 'Costas e bíceps', startAt: ago(2), durationS: 3120, calories: 400, run: null, sets: [], wod: null, moves: [], ...change,
});
const set = (exercise: string, reps: number, weightKg: number) => ({ exercise, reps, weightKg, record: false });
/** Reta para o norte, um ponto a cada 11 metros. */
const line = (from: number, points: number) => Array.from({ length: points }, (_, i) => ({ lat: -23.5 + (from + i) * 0.0001, lng: -46.6 }));

test('anexa o último treino do tipo, das últimas 24 horas e ainda não publicado', () => {
  const list = [activity({ id: 'corrida', modality: 'run' }), activity({ id: 'postado', postId: 'p1' }), activity({ id: 'certo', startAt: ago(5) }), activity({ id: 'antigo', startAt: ago(30) })];
  assert.equal(readyToPost(list, 'gym', now.getTime())?.id, 'certo');
  assert.equal(readyToPost(list, 'run', now.getTime())?.id, 'corrida');
  assert.equal(readyToPost(list, 'meal', now.getTime()), undefined);
  assert.equal(readyToPost([list[3]], 'gym', now.getTime()), undefined);
});

test('a pergunta é sobre o treino mais novo das últimas 24 horas que ainda não foi publicado', () => {
  const list = [activity({ id: 'postado', startAt: ago(1), postId: 'p1' }), activity({ id: 'corrida', modality: 'run', startAt: ago(3) }), activity({ id: 'outro', startAt: ago(6) })];
  assert.equal(lastToPost(list, now.getTime())?.id, 'corrida');
  assert.equal(lastToPost([activity({ id: 'antigo', startAt: ago(30) })], now.getTime()), undefined);
  assert.equal(lastToPost([list[0]], now.getTime()), undefined);
});

test('post normal nunca leva treino', () => {
  assert.equal(readyToPost([activity({ id: 'hoje' })], 'free', now.getTime()), undefined);
  assert.equal(readyToPost([activity({ id: 'hoje' })], 'free', now.getTime(), 'hoje'), undefined);
});

test('treino escolhido no perfil vai para o post, seja de quando for', () => {
  const list = [activity({ id: 'hoje' }), activity({ id: 'antigo', startAt: ago(24 * 90) }), activity({ id: 'corrida', modality: 'run', startAt: ago(24 * 90) })];
  assert.equal(readyToPost(list, 'gym', now.getTime(), 'antigo')?.id, 'antigo');
  assert.equal(readyToPost(list, 'run', now.getTime(), 'corrida')?.id, 'corrida');
});

test('com um treino escolhido, nenhum outro do mesmo tipo entra no lugar dele', () => {
  const posted = [activity({ id: 'hoje' }), activity({ id: 'antigo', startAt: ago(24 * 90), postId: 'p1' })];
  assert.equal(readyToPost(posted, 'gym', now.getTime(), 'antigo'), undefined);
  assert.equal(readyToPost(posted, 'gym', now.getTime(), 'apagado'), undefined);
});

test('quem troca a cor do post volta a ver a sugestão do tipo novo', () => {
  const list = [activity({ id: 'corrida', modality: 'run' }), activity({ id: 'antigo', startAt: ago(24 * 90) })];
  assert.equal(readyToPost(list, 'run', now.getTime(), 'antigo')?.id, 'corrida');
  assert.equal(readyToPost(list, 'meal', now.getTime(), 'antigo'), undefined);
});

test('o treino pronto entra no post sem ninguém pedir, e só sai se a pessoa tirar', () => {
  const today = activity({ id: 'hoje' });
  assert.equal(goesInPost(today, []), true);
  assert.equal(goesInPost(today, ['hoje']), false);
  assert.equal(goesInPost(undefined, []), false);
});

test('tirar um treino não tira o de outro tipo', () => {
  assert.equal(goesInPost(activity({ id: 'corrida', modality: 'run' }), ['hoje']), true);
  assert.equal(goesInPost(activity({ id: 'hoje' }), ['hoje', 'corrida']), false);
});

test('treino que atravessou o limite conta pelo fim', () => {
  assert.ok(readyToPost([activity({ startAt: ago(24.5), durationS: 3600 })], 'gym', now.getTime()));
});

test('o anexo não leva calorias, batimento nem o id do treino', () => {
  const a = { ...activity({ sets: [set('Remada', 10, 60), set('Remada', 8, 70)] }), avgHeartRate: 150 };
  const keys = Object.keys(attachmentOf(a)).sort();
  assert.deepEqual(keys, ['distanceM', 'durationS', 'exercises', 'kind', 'modality', 'moves', 'rounds', 'route', 'sets', 'splits', 'title', 'volumeKg', 'wod']);
  assert.deepEqual(attachmentOf(a).exercises, [{ name: 'Remada', sets: 2, reps: 10 }]);
});

test('números de cada tipo', () => {
  const sets = Array.from({ length: 8 }, () => set('Remada', 10, 60));
  assert.deepEqual(numbersOf(attachmentOf(activity({ sets }))).map((n) => n.value), ['4.800 kg', '52min', '8']);
  const run = activity({ modality: 'run', durationS: 2632, run: { distanceM: 8200, elevationM: null } });
  assert.deepEqual(numbersOf(attachmentOf(run)).map((n) => n.value).slice(0, 2), ['8,2 km', `5'21"`]);
  const ride = activity({ modality: 'run', durationS: 3600, run: { kind: 'ride', distanceM: 25_000, elevationM: null } });
  assert.deepEqual(numbersOf(attachmentOf(ride))[1], { value: '25,0', label: 'km/h' });
  const wod = activity({ modality: 'crossfit', wod: { name: 'Fran', format: 'For Time', result: '8:42', rx: true, record: false } });
  assert.deepEqual(numbersOf(attachmentOf(wod)).map((n) => n.value), ['8:42', 'RX']);
  assert.deepEqual(numbersOf(attachmentOf(activity({ durationS: 0 }))), []);
});

test('drop-set não conta como série, e o bi-set vai junto para quem copia', () => {
  const drop = { ...set('Rosca', 8, 16), drop: true, joined: true };
  const a = attachmentOf(activity({ sets: [set('Remada', 10, 60), { ...set('Rosca', 10, 20), joined: true }, drop] }));
  assert.equal(a.sets, 2);
  assert.equal(a.volumeKg, 600 + 200 + 128);
  assert.equal(a.exercises[1].joined, true);
  assert.deepEqual(a.exercises[1].drops, [1]);
});

test('o corte das pontas atravessa pausas e some com percurso curto', () => {
  const [first, second] = trimSegments([line(0, 12), line(100, 60)]);
  // O primeiro trecho tem 122 metros: some inteiro, e o segundo perde o resto dos 200.
  assert.equal(second, undefined);
  assert.ok(first.length < 60 && first[0].lat > line(100, 60)[0].lat);
  assert.deepEqual(trimSegments([line(0, 30)]), []);
  assert.deepEqual(publicRoute([line(0, 30)]), []);
  assert.deepEqual(drawing([]), []);
});

test('o percurso do post não chega perto da largada nem da chegada', () => {
  const run = line(0, 200);
  const points = publicRoute([run]).flatMap(decodePolyline);
  for (const p of points) {
    assert.ok(distanceM(p, run[0]) > 198, 'longe da largada');
    assert.ok(distanceM(p, run[199]) > 198, 'longe da chegada');
  }
  assert.match(drawing(publicRoute([run]))[0], /^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+$/);
});

test('percurso estranho no post de outra pessoa é ignorado', () => {
  const [good] = publicRoute([line(0, 200)]);
  assert.deepEqual(safeRoute([good, '', 'M0 0L9 9', 'javascript:alert(1)', encodePolyline([{ lat: 300, lng: 0 }, { lat: 301, lng: 0 }]), '?'.repeat(5000)]), [good]);
});

test('os músculos do post: o mais trabalhado com a cor cheia, e nada para exercício desconhecido', () => {
  const chest = musclesOf(attachmentOf(activity({ sets: [set('Supino reto', 10, 60), set('Supino reto', 10, 60), set('Inventado', 10, 0)] })));
  assert.equal(chest.get('chest'), 1);
  assert.ok([...chest.values()].every((v) => v > 0.3 && v <= 1));
  assert.equal(chest.has('calves'), false);
  assert.equal(musclesOf(attachmentOf(activity({ sets: [set('Inventado', 10, 0)] }))).size, 0);
  const ride = musclesOf(attachmentOf(activity({ modality: 'run', run: { distanceM: 3500, kind: 'ride' } } as Partial<Activity>)));
  assert.equal(ride.get('quads'), 1);
  assert.ok(ride.get('calves')! < 1);
});

test('há quanto tempo', () => {
  assert.equal(timeAgo(now, now), 'agora');
  assert.equal(timeAgo(ago(0.5), now), '30 min');
  assert.equal(timeAgo(ago(3), now), '3 h');
  assert.equal(timeAgo(ago(26), now), 'ontem');
  assert.equal(timeAgo(ago(24 * 20), now), '3 dez');
});

test('conversa: respostas ligadas a quem responderam, vistas do post e de um comentário', () => {
  const c = (id: string, parentId: string | null = null) => ({ id, authorId: id, name: id, text: id, at: now, parentId, likes: 0, replies: 0 });
  const list = [c('a'), c('b'), c('a1', 'a'), c('a2', 'a'), c('a1x', 'a1'), c('solta', 'apagado')];
  const ids = (x: { id: string }[]) => x.map((y) => y.id);
  const all = conversation(list, null);
  assert.deepEqual(all.replies.map((r) => [r.comment.id, r.next?.id ?? null, r.more, r.lost]), [['a', 'a1', 2, false], ['b', null, 0, false], ['solta', null, 0, true]]);
  const inside = conversation(list, 'a1x');
  assert.deepEqual([ids(inside.above), inside.focus?.id, inside.replies], [['a', 'a1'], 'a1x', []]);
  assert.deepEqual(conversation(list, 'a').replies.map((r) => [r.comment.id, r.next?.id ?? null, r.more]), [['a1', 'a1x', 0], ['a2', null, 0]]);
  // Comentário apagado, e um círculo que só um dado errado criaria.
  assert.deepEqual(conversation(list, 'apagado'), { above: [], focus: null, replies: [] });
  const loop = [c('x', 'y'), c('y', 'x')];
  assert.deepEqual(ids(conversation(loop, 'x').above), ['y']);
  assert.equal(conversation(loop, 'x').replies[0].more, 0);
});

test('outro esporte no post: o resultado e as escolhas vão, o esforço não', () => {
  const a = activity({ modality: 'sport', title: 'Futebol', durationS: 4800, sport: { id: 'futebol', nums: { us: 3, them: 2 }, picks: { kind: 'Society' }, effort: 4 } });
  assert.deepEqual(attachmentOf(a).sport, { id: 'futebol', nums: { us: 3, them: 2 }, picks: { kind: 'Society' } });
  assert.ok(!JSON.stringify(attachmentOf(a)).includes('effort'));
  assert.equal(attachmentOf(activity({})).sport, undefined);
});

test('o post aberto diz a hora e o dia em que saiu', () => {
  assert.equal(stampOf(new Date(2026, 11, 3, 9, 5)), '09:05 · 03/12/2026');
});

test('nas atividades de outra pessoa entram só os treinos postados, sem calorias', () => {
  const attachment = attachmentOf(activity({ modality: 'run', title: 'No parque', durationS: 1500, run: { distanceM: 5000, elevationM: 40 } }));
  const post = { id: 'p1', authorId: 'caio', name: 'Caio', type: 'run' as const, text: '', place: null, visibility: 'public' as const, attachment, photos: [], likes: 0, comments: 0, at: ago(3) };
  const list = postedActivities([post, { ...post, id: 'p2', attachment: null }]);
  assert.deepEqual(list.map((a) => a.id), ['p1']);
  assert.equal(list[0].title, 'No parque');
  assert.deepEqual(list[0].startAt, ago(3));
  assert.equal(list[0].calories, null);
  assert.equal(list[0].run?.elevationM, null);
  assert.match(lineOf(attachment), /^5 km · .* · 25min$/);
});
