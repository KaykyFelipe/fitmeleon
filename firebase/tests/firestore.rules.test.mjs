// Testes das regras do Firestore. Rode com: npm run test:rules
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';

import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { PROBE } from '../../painel/limites.ts';
import { Bytes, collectionGroup, deleteDoc, deleteField, doc, getDoc, getDocs, collection, increment, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, orderBy, limit, getCountFromServer, Timestamp } from 'firebase/firestore';

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-fitmeleon',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8') },
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const db = (uid) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

/** Grava dados iniciais sem passar pelas regras (como o servidor faria). */
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

const profile = (privateAccount = false) => ({
  username: null, name: 'X', bio: '', photoUrl: null, timeZone: 'America/Sao_Paulo',
  privateAccount, defaultPostVisibility: null, counts: { activities: 0, followers: 0, following: 0 },
});

const post = (authorId, visibility) => ({
  authorId, author: { name: authorId }, type: 'run', text: 'oi',
  place: null, visibility, attachment: null, media: [], likeCount: 0, commentCount: 0, lastComment: null,
});
const attachment = {
  modality: 'run', title: 'Longão', durationS: 2600, kind: 'run', distanceM: 8200, splits: [320], route: ['_p~iF~ps|U_ulLnnqC'], volumeKg: 0, sets: 0,
  exercises: [], moves: [], rounds: null, wod: null,
};
const photo = (uid, id) => ({
  url: 'https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg', path: `users/${uid}/posts/${id}/0.jpg`, width: 10, height: 10,
});

/** Como o app faz: a curtida e o contador entram juntos. `by` é quanto o contador anda. */
const like = (uid, id, by = 1, as = uid) => {
  const mine = db(uid);
  const batch = writeBatch(mine);
  batch.set(doc(mine, `posts/${id}/likes/${as}`), { createdAt: serverTimestamp() });
  if (by) batch.update(doc(mine, `posts/${id}`), { likeCount: increment(by) });
  return batch.commit();
};
const unlike = (uid, id, by = -1) => {
  const mine = db(uid);
  const batch = writeBatch(mine);
  batch.delete(doc(mine, `posts/${id}/likes/${uid}`));
  if (by) batch.update(doc(mine, `posts/${id}`), { likeCount: increment(by) });
  return batch.commit();
};
const comment = (uid, id, commentId, change = {}, count = { commentCount: increment(1), lastComment: commentId }) => {
  const mine = db(uid);
  const batch = writeBatch(mine);
  batch.set(doc(mine, `posts/${id}/comments/${commentId}`), { authorId: uid, name: uid, text: 'boa!', createdAt: serverTimestamp(), ...change });
  if (count) batch.update(doc(mine, `posts/${id}`), count);
  return batch.commit();
};
const uncomment = (uid, id, commentId, by = -1) => {
  const mine = db(uid);
  const batch = writeBatch(mine);
  batch.delete(doc(mine, `posts/${id}/comments/${commentId}`));
  if (by) batch.update(doc(mine, `posts/${id}`), { commentCount: increment(by), lastComment: commentId });
  return batch.commit();
};

describe('perfis', () => {
  test('a pessoa cria o próprio perfil com contadores zerados', async () => {
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana'), profile()));
  });
  test('não dá para criar perfil de outra pessoa', async () => {
    await assertFails(setDoc(doc(db('ana'), 'users/bia'), profile()));
  });
  test('não dá para alterar os próprios contadores', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile()));
    await assertFails(updateDoc(doc(db('ana'), 'users/ana'), { 'counts.followers': 999 }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana'), { activityCount: 12 }));
    await assertFails(updateDoc(doc(db('ana'), 'users/ana'), { activityCount: -1 }));
    await assertFails(updateDoc(doc(db('ana'), 'users/ana'), { activityCount: 'muitas' }));
    await assertFails(updateDoc(doc(db('bia'), 'users/ana'), { activityCount: 3 }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana'), { bio: 'corredora' }));
  });
  test('a bio cabe em 300 letras', async () => {
    await assertFails(setDoc(doc(db('ana'), 'users/ana'), { ...profile(), bio: 'a'.repeat(301) }));
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana'), { ...profile(), bio: 'a'.repeat(300) }));
    await assertFails(updateDoc(doc(db('ana'), 'users/ana'), { bio: 'a'.repeat(301) }));
  });
  test('ninguém se dá o selo de VIP, nem ao criar o perfil nem depois; quem tem continua editando o resto', async () => {
    await assertFails(setDoc(doc(db('ana'), 'users/ana'), { ...profile(), vip: true }));
    await setDoc(doc(db('ana'), 'users/ana'), profile());
    await assertFails(updateDoc(doc(db('ana'), 'users/ana'), { vip: true }));
    await seed((s) => updateDoc(doc(s, 'users/ana'), { vip: true }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana'), { bio: 'oi' }));
    await assertFails(updateDoc(doc(db('bia'), 'users/ana'), { vip: false }));
  });
  test('sem login não se lê nada', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile()));
    await assertFails(getDoc(doc(db(null), 'users/ana')));
  });
});

/** Como o app faz: o @ novo entra, o antigo sai e o perfil muda, tudo junto. */
const rename = (uid, name, before = null, created = false) => {
  const mine = db(uid);
  const batch = writeBatch(mine);
  if (name) batch.set(doc(mine, `usernames/${name}`), { uid, at: serverTimestamp() });
  if (before) batch.delete(doc(mine, `usernames/${before}`));
  if (created) batch.set(doc(mine, `users/${uid}`), { ...profile(), username: name });
  else batch.update(doc(mine, `users/${uid}`), { username: name });
  return batch.commit();
};

describe('@ de cada pessoa', () => {
  test('nasce com o perfil, um só por pessoa, e ninguém pega o de outra', async () => {
    await assertSucceeds(rename('ana', 'ana.souza', null, true));
    await assertFails(rename('bia', 'ana.souza', null, true));
    await assertSucceeds(rename('bia', 'bia', null, true));
    // Um segundo @ sem soltar o primeiro, ou só no perfil, ou só na lista.
    await assertFails(rename('bia', 'bia2'));
    await assertFails(updateDoc(doc(db('bia'), 'users/bia'), { username: 'ana.souza' }));
    await assertFails(updateDoc(doc(db('bia'), 'users/bia'), { username: 'livre' }));
    await assertFails(setDoc(doc(db('bia'), 'usernames/livre'), { uid: 'bia', at: serverTimestamp() }));
    await assertFails(setDoc(doc(db('bia'), 'usernames/livre'), { uid: 'ana', at: serverTimestamp() }));
  });
  test('trocar solta o antigo, e outra pessoa pode usar', async () => {
    await rename('ana', 'ana', null, true);
    await assertSucceeds(rename('ana', 'ana.corre', 'ana'));
    await assertSucceeds(rename('bia', 'ana', null, true));
    // Ninguém solta o @ de outra pessoa, nem o próprio enquanto está no perfil.
    await assertFails(deleteDoc(doc(db('bia'), 'usernames/ana.corre')));
    await assertFails(deleteDoc(doc(db('ana'), 'usernames/ana.corre')));
    // O resto do perfil muda sem mexer no @.
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana'), { bio: 'oi' }));
  });
  test('formato e nomes reservados', async () => {
    await setDoc(doc(db('ana'), 'users/ana'), profile());
    for (const bad of ['an', 'Ana', '.ana', '_ana', 'ana.', 'a..b', 'ana-b', 'a'.repeat(21), 'suporte', 'fitmeleon', 'fitmeleon.oficial']) await assertFails(rename('ana', bad));
    await assertSucceeds(rename('ana', 'a'.repeat(20)));
  });
  test('sem conta dá para saber se um @ está livre, mas ninguém lê a lista', async () => {
    await rename('ana', 'ana', null, true);
    await assertSucceeds(getDoc(doc(db(null), 'usernames/ana')));
    await assertFails(getDocs(collection(db('ana'), 'usernames')));
    await assertFails(getDocs(collection(db(null), 'usernames')));
  });
});

describe('excluir a conta', () => {
  const erase = (uid, name) => {
    const mine = db(uid);
    const batch = writeBatch(mine);
    if (name) batch.delete(doc(mine, `usernames/${name}`));
    batch.delete(doc(mine, `users/${uid}`));
    return batch.commit();
  };
  test('o perfil sai junto com o @, e só pela própria pessoa', async () => {
    await rename('ana', 'ana', null, true);
    await assertFails(deleteDoc(doc(db('bia'), 'users/ana')));
    await assertFails(erase('ana', null));
    await assertSucceeds(erase('ana', 'ana'));
    await assertSucceeds(rename('bia', 'ana', null, true));
  });
  test('os consentimentos só saem depois do perfil e das respostas', async () => {
    const consent = doc(db('ana'), 'users/ana/consents/c1');
    await setDoc(doc(db('ana'), 'users/ana'), profile());
    await setDoc(doc(db('ana'), 'users/ana/private/onboarding'), { name: 'Ana' });
    await setDoc(doc(db('ana'), 'users/ana/private/body'), { heightCm: 170 });
    await setDoc(consent, { purpose: 'termos', textVersion: '1', withdrawnAt: null });
    await assertFails(deleteDoc(consent));
    await deleteDoc(doc(db('ana'), 'users/ana'));
    await assertFails(deleteDoc(consent));
    await deleteDoc(doc(db('ana'), 'users/ana/private/onboarding'));
    await assertFails(deleteDoc(consent));
    await deleteDoc(doc(db('ana'), 'users/ana/private/body'));
    await assertFails(deleteDoc(doc(db('bia'), 'users/ana/consents/c1')));
    await assertSucceeds(deleteDoc(consent));
  });
  test('cada pessoa acha só os próprios comentários e curtidas, em qualquer post', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('bia', 'public')));
    await comment('ana', 'p1', 'c1');
    await comment('bia', 'p1', 'c2');
    const mine = (uid, who, group, field) => getDocs(query(collectionGroup(db(uid), group), where(field, '==', who)));
    await assertSucceeds(mine('ana', 'ana', 'comments', 'authorId'));
    await assertFails(mine('ana', 'bia', 'comments', 'authorId'));
    await assertSucceeds(mine('ana', 'ana', 'likes', 'by'));
    await assertFails(mine('ana', 'bia', 'likes', 'by'));
    await assertFails(getDocs(collectionGroup(db('ana'), 'likes')));
  });
  test('a curtida e o comentário saem mesmo de um post que a pessoa já não vê, ou que já não existe', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('bia', 'public')));
    await like('ana', 'p1');
    await comment('ana', 'p1', 'c1');
    await seed((s) => setDoc(doc(s, 'blocks/bia_ana'), { blockerId: 'bia', blockedId: 'ana' }));
    await assertSucceeds(unlike('ana', 'p1'));
    // Voltar a curtir continua proibido.
    await assertFails(like('ana', 'p1'));
    const mine = db('ana');
    const batch = writeBatch(mine);
    batch.delete(doc(mine, 'posts/p1/comments/c1'));
    batch.update(doc(mine, 'posts/p1'), { commentCount: increment(-1), lastComment: 'c1' });
    await assertSucceeds(batch.commit());
    await seed((s) => setDoc(doc(s, 'posts/sumiu/likes/ana'), { by: 'ana' }));
    await seed((s) => setDoc(doc(s, 'posts/sumiu/comments/c9'), { authorId: 'ana', text: 'oi' }));
    await assertFails(deleteDoc(doc(db('bia'), 'posts/sumiu/likes/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'posts/sumiu/likes/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'posts/sumiu/comments/c9')));
  });
  test('a curtida diz de quem é, e não pode dizer outra pessoa', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('bia', 'public')));
    const as = (by) => {
      const mine = db('ana');
      const batch = writeBatch(mine);
      batch.set(doc(mine, 'posts/p1/likes/ana'), { createdAt: serverTimestamp(), by });
      batch.update(doc(mine, 'posts/p1'), { likeCount: increment(1) });
      return batch.commit();
    };
    await assertFails(as('bia'));
    await assertSucceeds(as('ana'));
  });
});

describe('dados privados', () => {
  test('atividades, percurso e refeições só o dono lê', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'users/ana/activities/a1'), { modality: 'run', avgHeartRate: 150 });
      await setDoc(doc(s, 'users/ana/activities/a1/route/full'), { points: [] });
      await setDoc(doc(s, 'users/ana/meals/m1'), { kcal: 500 });
    });
    await assertSucceeds(getDoc(doc(db('ana'), 'users/ana/activities/a1')));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/activities/a1')));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/activities/a1/route/full')));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/meals/m1')));
  });
  test('fichas de treino: só o dono lê, grava e apaga, com letra e exercícios válidos', async () => {
    const plan = { letter: 'A', name: 'Peito e tríceps', modality: 'gym', exercises: [{ name: 'Supino reto', sets: 4, reps: 10 }] };
    const mine = doc(db('ana'), 'users/ana/plans/p1');
    await assertSucceeds(setDoc(mine, plan));
    await assertSucceeds(updateDoc(mine, { name: 'Peito' }));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/plans/p1')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/plans/p2'), plan));
    await assertFails(deleteDoc(doc(db('bia'), 'users/ana/plans/p1')));
    await assertFails(updateDoc(mine, { letter: 'Z' }));
    await assertSucceeds(updateDoc(mine, { modality: 'run' }));
    await assertFails(updateDoc(mine, { modality: 'natação' }));
    await assertFails(updateDoc(mine, { name: '' }));
    await assertFails(updateDoc(mine, { exercises: [] }));
    await assertFails(updateDoc(mine, { exercises: Array.from({ length: 21 }, () => plan.exercises[0]) }));
    await assertSucceeds(getDocs(collection(db('ana'), 'users/ana/plans')));
    await assertSucceeds(deleteDoc(mine));
  });
  test('respostas do onboarding e dados do corpo só o dono lê e grava', async () => {
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana/private/body'), { weightKg: 70 }));
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana/private/onboarding'), { goal: 'manter' }));
    await assertSucceeds(getDoc(doc(db('ana'), 'users/ana/private/body')));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/private/body')));
    await assertFails(getDoc(doc(db(null), 'users/ana/private/onboarding')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/private/body'), { weightKg: 1 }));
    await assertFails(setDoc(doc(db('ana'), 'users/ana/private/outro'), { x: 1 }));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'users/ana/private/body')));
  });
  test('último tipo de treino: só o dono lê e grava, e só com um tipo conhecido', async () => {
    const mine = doc(db('ana'), 'users/ana/private/settings');
    await assertSucceeds(setDoc(mine, { sport: 'gym', sportAt: new Date() }, { merge: true }));
    await assertSucceeds(setDoc(mine, { sport: 'run', sportAt: new Date() }, { merge: true }));
    await assertSucceeds(getDoc(mine));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/private/settings')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/private/settings'), { sport: 'gym', sportAt: new Date() }));
    await assertFails(setDoc(mine, { sport: 'natação', sportAt: new Date() }));
    await assertFails(setDoc(mine, { sport: 'gym', sportAt: 'hoje' }));
    await assertFails(setDoc(mine, { sport: 'gym', sportAt: new Date(), outra: 1 }));
  });
  test('peso: só o dono lê, grava e apaga, um por dia e só com a autorização dos dados do corpo', async () => {
    const mine = doc(db('ana'), 'users/ana/weights/2026-12-22');
    await assertFails(setDoc(mine, { weightKg: 70 }));
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana/private/body'), { weightUnit: 'kg' }));
    await assertSucceeds(setDoc(mine, { weightKg: 70 }));
    await assertSucceeds(updateDoc(mine, { weightKg: 70.4 }));
    await assertSucceeds(getDocs(collection(db('ana'), 'users/ana/weights')));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/weights/2026-12-22')));
    await assertFails(getDocs(collection(db('bia'), 'users/ana/weights')));
    await assertFails(getDoc(doc(db(null), 'users/ana/weights/2026-12-22')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/weights/2026-12-21'), { weightKg: 70 }));
    await assertFails(deleteDoc(doc(db('bia'), 'users/ana/weights/2026-12-22')));
    await assertFails(setDoc(doc(db('ana'), 'users/ana/weights/hoje'), { weightKg: 70 }));
    await assertFails(updateDoc(mine, { weightKg: 5 }));
    await assertFails(updateDoc(mine, { weightKg: '70' }));
    await assertSucceeds(deleteDoc(mine));
  });
  test('refeições e alimentos próprios: só o dono lê e grava, com tamanho razoável', async () => {
    const meal = { id: 'm1', kind: 'almoco', name: 'Almoço', time: '12:30', options: [{ id: 'o1', items: [{ food: 'arroz-branco', grams: 150, unit: null }] }] };
    const diet = doc(db('ana'), 'users/ana/private/diet');
    await assertSucceeds(setDoc(diet, { meals: [meal], changes: [], updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(diet, { meals: [meal], changes: [], wishes: { likes: ['frango'], fruit: 'nao' }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(diet, { meals: [meal], changes: [], wishes: 'nada' }));
    await assertFails(setDoc(diet, { meals: Array(11).fill(meal), changes: [], updatedAt: serverTimestamp() }));
    await assertFails(setDoc(diet, { meals: [meal], changes: [], outra: 1 }));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/private/diet')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/private/diet'), { meals: [], changes: [] }));
    const foods = doc(db('ana'), 'users/ana/private/foods');
    await assertSucceeds(setDoc(foods, { items: { 7890000000001: { name: 'Bolo da vó', v: [300, 5, 50, 9, 1] } }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(foods, { items: 'muitos' }));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/private/foods')));
  });
  test('diário do dia: só o dono lê, grava e apaga, com água em um limite', async () => {
    const day = doc(db('ana'), 'users/ana/diary/2026-12-31');
    const eaten = { m1: { name: 'Almoço', items: [], v: [500, 30, 60, 12, 8], at: 1 } };
    await assertSucceeds(setDoc(day, { water: increment(250), updatedAt: serverTimestamp() }, { merge: true }));
    await assertSucceeds(setDoc(day, { eaten, updatedAt: serverTimestamp() }, { merge: true }));
    await assertSucceeds(updateDoc(day, { 'eaten.m1': deleteField() }));
    await assertFails(updateDoc(day, { water: -1 }));
    await assertFails(updateDoc(day, { water: 20001 }));
    await assertFails(updateDoc(day, { nota: 'oi' }));
    await assertFails(setDoc(doc(db('ana'), 'users/ana/diary/hoje'), { water: 1 }));
    await assertFails(getDoc(doc(db('bia'), 'users/ana/diary/2026-12-31')));
    await assertFails(getDocs(collection(db('bia'), 'users/ana/diary')));
    await assertFails(setDoc(doc(db('bia'), 'users/ana/diary/2026-12-31'), { water: 1 }));
    await assertSucceeds(getDocs(collection(db('ana'), 'users/ana/diary')));
    await assertSucceeds(deleteDoc(day));
  });
  test('ninguém grava sequência nem medalhas pelo app', async () => {
    await assertFails(setDoc(doc(db('ana'), 'users/ana/stats/current'), { streakWeeks: 99 }));
    await assertFails(setDoc(doc(db('ana'), 'users/ana/medalsEarned/meia-camaleao'), { at: 1 }));
  });
  test('com a conta em uso, o consentimento não pode ser apagado, só retirado', async () => {
    await setDoc(doc(db('ana'), 'users/ana/private/onboarding'), { name: 'Ana' });
    await assertSucceeds(setDoc(doc(db('ana'), 'users/ana/consents/c1'), { purpose: 'saude', textVersion: '1', withdrawnAt: null }));
    await assertFails(deleteDoc(doc(db('ana'), 'users/ana/consents/c1')));
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana/consents/c1'), { withdrawnAt: serverTimestamp() }));
  });
});

describe('posts', () => {
  test('post público: qualquer pessoa logada vê', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('ana', 'public')));
    await assertSucceeds(getDoc(doc(db('bia'), 'posts/p1')));
  });
  test('post só para seguidores: quem não segue não vê; seguidor aceito vê', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/p1'), post('ana', 'followers'));
      await setDoc(doc(s, 'follows/caio_ana'), { followerId: 'caio', followeeId: 'ana', status: 'accepted' });
    });
    await assertFails(getDoc(doc(db('bia'), 'posts/p1')));
    await assertSucceeds(getDoc(doc(db('caio'), 'posts/p1')));
  });
  test('bloqueio esconde o post nos dois sentidos', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/p1'), post('ana', 'public'));
      await setDoc(doc(s, 'blocks/ana_bia'), { blockerId: 'ana', blockedId: 'bia' });
    });
    await assertFails(getDoc(doc(db('bia'), 'posts/p1')));
  });
  test('a lista "Para você" só pode pedir posts públicos', async () => {
    await assertSucceeds(getDocs(query(collection(db('bia'), 'posts'), where('visibility', '==', 'public'))));
    await assertFails(getDocs(collection(db('bia'), 'posts')));
  });
  test('criar post: autor certo, contadores zerados e sem percurso público', async () => {
    const ok = { ...post('ana', 'public'), createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('ana'), 'posts/p1'), ok));
    await assertFails(setDoc(doc(db('ana'), 'posts/p2'), { ...ok, authorId: 'bia' }));
    await assertFails(setDoc(doc(db('ana'), 'posts/p3'), { ...ok, likeCount: 50 }));
    await assertFails(setDoc(doc(db('ana'), 'posts/p4'), { ...ok, ondeMora: [{ lat: 0, lng: 0 }] }));
  });
  test('o autor não muda os contadores do próprio post', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('ana', 'public')));
    await assertFails(updateDoc(doc(db('ana'), 'posts/p1'), { likeCount: 1000 }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'posts/p1'), { text: 'editado' }));
  });
  test('o post só leva o que o app mostra: nada de batimento, coordenada ou foto de fora', async () => {
    const ok = { ...post('ana', 'public'), createdAt: serverTimestamp() };
    const create = (id, change) => setDoc(doc(db('ana'), `posts/${id}`), { ...ok, ...change });
    await assertSucceeds(create('p1', { attachment, media: [photo('ana', 'p1'), photo('ana', 'p1')], place: 'Parque' }));
    await assertFails(create('p2', { attachment: { ...attachment, avgHeartRate: 150 } }));
    const game = { ...attachment, modality: 'sport', kind: null, distanceM: null, splits: [], route: [], sport: { id: 'futebol', nums: { us: 5, them: 3, goals: 2 }, picks: { kind: 'Society' } } };
    const played = (sport) => ({ type: 'sport', attachment: { ...game, sport: { ...game.sport, ...sport } } });
    await assertSucceeds(create('g1', played({})));
    await assertSucceeds(create('g2', played({ id: 'natacao', nums: { pool: 25, laps: 60 }, picks: { style: 'Livre' } })));
    await assertSucceeds(create('g3', played({ id: 'ioga', nums: {}, picks: {} })));
    await assertFails(create('g4', played({ effort: 3 })));
    await assertFails(create('g5', played({ nums: { peso: 80 } })));
    await assertFails(create('g6', played({ picks: { kind: 'x'.repeat(61) } })));
    await assertFails(create('g7', played({ picks: { recado: 'oi' } })));
    await assertFails(create('g8', played({ id: 7 })));
    await assertFails(create('g9', played({ nums: 'muitos' })));
    await assertFails(create('p3', { attachment: { ...attachment, route: Array(21).fill('_p~iF~ps|U') } }));
    await assertFails(create('p4', { media: [{ ...photo('ana', 'p4'), url: 'https://outro.site/a.jpg' }] }));
    await assertFails(create('p5', { media: [photo('bia', 'p5')] }));
    for (const focus of [0, 0.123, 1]) await assertSucceeds(create(`f${focus * 1000}`, { media: [{ ...photo('ana', `f${focus * 1000}`), focus }] }));
    for (const focus of [-0.1, 1.5, 'meio']) await assertFails(create('f9', { media: [{ ...photo('ana', 'f9'), focus }] }));
    await assertSucceeds(create('n1', { type: 'free', text: 'Bom dia' }));
    await assertFails(create('n2', { type: 'free', attachment }));
    await assertFails(create('n3', { type: 'outro' }));
    const clip = { url: photo('ana', 'v1').url, path: 'users/ana/posts/v1/0.mp4', durationS: 12 };
    await assertSucceeds(create('v1', { media: [{ ...photo('ana', 'v1'), video: clip }] }));
    await assertFails(create('v2', { media: [{ ...photo('ana', 'v2'), video: clip }] }));
    for (const wrong of [{ url: 'https://outro.site/a.mp4' }, { path: 'users/bia/posts/v3/0.mp4' }, { durationS: 600 }, { extra: 1 }])
      await assertFails(create('v3', { media: [{ ...photo('ana', 'v3'), video: { ...clip, path: 'users/ana/posts/v3/0.mp4', ...wrong } }] }));
    // O post mais pesado que o app manda: dez fotos, dois vídeos e o treino.
    const ten = (id) => Array.from({ length: 10 }, () => photo('ana', id));
    const clipOf = (id) => ({ ...clip, path: `users/ana/posts/${id}/0.mp4` });
    await assertSucceeds(create('p6', { ...played({}), place: 'Parque', media: ten('p6').map((p, i) => (i < 2 ? { ...p, video: clipOf('p6') } : p)) }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'posts/p6'), { text: 'editado' }));
    // Folga: o Firestore recusa a gravação que passa de 1.000 expressões, e um campo novo na regra pode chegar lá.
    await assertSucceeds(create('p10', { ...played({}), media: ten('p10').map((p, i) => (i < 5 ? { ...p, video: clipOf('p10') } : p)) }));
    for (let n = 0; n <= 10; n += 1) {
      await assertSucceeds(create(`q${n}`, { media: ten(`q${n}`).slice(0, n) }));
      if (n > 0) await assertFails(create('p9', { media: [...ten('p9').slice(1, n), photo('bia', 'p9')] }));
    }
    await assertFails(create('p9', { media: ten('p9').map((p, k) => (k === 9 ? { ...p, url: `https://outro.site/ ${p.url}` } : p)) }));
    await assertFails(create('p9', { media: ten('p9').map((p, k) => (k === 7 ? { ...p, lat: 1 } : p)) }));
    await assertFails(create('p9', { media: [...ten('p9'), photo('ana', 'p9')] }));
    for (const i of [2, 5, 9]) await assertFails(create('p9', { media: ten('p9').map((p, k) => (k === i ? photo('bia', 'p9') : p)) }));
    await assertFails(create('p7', { author: { name: '' } }));
    await assertFails(create('p8', { peso: 80 }));
    await assertFails(updateDoc(doc(db('ana'), 'posts/p1'), { media: [{ ...photo('ana', 'p1'), url: 'https://outro.site/a.jpg' }] }));
    await assertFails(updateDoc(doc(db('ana'), 'posts/p1'), { text: 'x'.repeat(2001) }));
  });
  test('curtida: em nome próprio, uma por pessoa, só em post visível e sempre com o contador', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/pub'), post('ana', 'public'));
      await setDoc(doc(s, 'posts/fol'), post('ana', 'followers'));
    });
    await assertFails(like('bia', 'pub', 0));
    await assertFails(like('bia', 'pub', 5));
    await assertFails(like('bia', 'pub', 1, 'caio'));
    await assertFails(like('bia', 'fol'));
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub'), { likeCount: increment(1) }));
    await assertSucceeds(like('bia', 'pub'));
    await assertFails(like('bia', 'pub'));
    await assertSucceeds(like('caio', 'pub'));
    await assertFails(unlike('bia', 'pub', 0));
    await assertSucceeds(unlike('bia', 'pub'));
    await assertFails(unlike('bia', 'pub'));
    const count = (await getDoc(doc(db('ana'), 'posts/pub'))).data().likeCount;
    if (count !== 1) throw new Error(`o contador ficou em ${count}`);
  });
  test('comentário: em nome próprio, com texto e sempre com o contador; apaga quem escreveu ou quem fez o post', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/pub'), post('ana', 'public'));
      await setDoc(doc(s, 'posts/fol'), post('ana', 'followers'));
    });
    await assertFails(comment('bia', 'pub', 'c0', {}, null));
    await assertFails(comment('bia', 'pub', 'c0', { authorId: 'caio' }));
    await assertFails(comment('bia', 'pub', 'c0', { text: '' }));
    await assertFails(comment('bia', 'pub', 'c0', {}, { commentCount: increment(9), lastComment: 'c0' }));
    await assertFails(comment('bia', 'fol', 'c0'));
    await assertSucceeds(comment('bia', 'pub', 'c1'));
    await assertSucceeds(comment('caio', 'pub', 'c2'));
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub'), { commentCount: increment(1), lastComment: 'c1' }));
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub/comments/c1'), { text: 'outro' }));
    await assertFails(uncomment('bia', 'pub', 'c2'));
    await assertFails(uncomment('bia', 'pub', 'c1', 0));
    await assertSucceeds(uncomment('bia', 'pub', 'c1'));
    await assertSucceeds(uncomment('ana', 'pub', 'c2'));
  });
  /** Como o app faz: a resposta entra com o contador do post e o do comentário que ela responde. */
  const reply = (uid, id, change = {}, count = { replyCount: increment(1), lastReply: id }) => {
    const mine = db(uid);
    const batch = writeBatch(mine);
    batch.set(doc(mine, `posts/pub/comments/${id}`), {
      authorId: uid, name: uid, text: 'também acho', parentId: 'c1', likeCount: 0, replyCount: 0, lastReply: null, createdAt: serverTimestamp(), ...change,
    });
    batch.update(doc(mine, 'posts/pub'), { commentCount: increment(1), lastComment: id });
    if (count) batch.update(doc(mine, 'posts/pub/comments/c1'), count);
    return batch.commit();
  };
  const unreply = (uid, id, by = -1) => {
    const mine = db(uid);
    const batch = writeBatch(mine);
    batch.delete(doc(mine, `posts/pub/comments/${id}`));
    batch.update(doc(mine, 'posts/pub'), { commentCount: increment(-1), lastComment: id });
    if (by) batch.update(doc(mine, 'posts/pub/comments/c1'), { replyCount: increment(by), lastReply: id });
    return batch.commit();
  };
  /** Curtida num comentário, com o contador dele. */
  const likeComment = (uid, { on = true, by = on ? 1 : -1, as = uid, id = 'c1' } = {}) => {
    const mine = db(uid);
    const batch = writeBatch(mine);
    const mark = doc(mine, `posts/pub/comments/${id}/likes/${as}`);
    if (on) batch.set(mark, { createdAt: serverTimestamp() });
    else batch.delete(mark);
    if (by) batch.update(doc(mine, `posts/pub/comments/${id}`), { likeCount: increment(by) });
    return batch.commit();
  };
  /** Comentário de antes das respostas, sem contador nenhum. */
  const oldComment = () =>
    seed(async (s) => {
      await setDoc(doc(s, 'posts/pub'), { ...post('ana', 'public'), commentCount: 1 });
      await setDoc(doc(s, 'posts/pub/comments/c1'), { authorId: 'bia', name: 'bia', text: 'boa!' });
    });

  test('responder a um comentário: só com o contador dele, e só a comentário que existe', async () => {
    await oldComment();
    await assertFails(reply('caio', 'r1', {}, null));
    await assertFails(reply('caio', 'r1', {}, { replyCount: increment(2), lastReply: 'r1' }));
    await assertFails(reply('caio', 'r1', { parentId: 'nada' }));
    await assertFails(reply('caio', 'r1', { likeCount: 9 }));
    await assertFails(reply('caio', 'r1', { authorId: 'bia' }));
    await assertSucceeds(reply('caio', 'r1'));
    await assertSucceeds(reply('ana', 'r2'));
    // Contador e texto não mudam sozinhos, nem pelas mãos de quem escreveu.
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub/comments/c1'), { replyCount: 50, lastReply: 'r1' }));
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub/comments/c1'), { text: 'outro' }));
    await assertFails(unreply('bia', 'r1'));
    await assertFails(unreply('caio', 'r1', 0));
    await assertSucceeds(unreply('caio', 'r1'));
    // O dono do post tira resposta dos outros. Sem o comentário de cima, a resposta ainda pode ser apagada.
    await assertSucceeds(uncomment('bia', 'pub', 'c1'));
    await assertSucceeds(unreply('ana', 'r2', 0));
  });
  test('curtir um comentário: uma por pessoa, em nome próprio e sempre com o contador', async () => {
    await oldComment();
    await assertFails(likeComment('caio', { by: 0 }));
    await assertFails(likeComment('caio', { by: 2 }));
    await assertFails(likeComment('caio', { as: 'ana' }));
    await assertFails(updateDoc(doc(db('bia'), 'posts/pub/comments/c1'), { likeCount: 99 }));
    await assertSucceeds(likeComment('caio'));
    await assertFails(likeComment('caio'));
    await assertSucceeds(likeComment('ana'));
    await assertFails(likeComment('bia', { on: false, as: 'caio' }));
    await assertSucceeds(likeComment('caio', { on: false }));
    await assertFails(likeComment('caio', { on: false }));
    await assertSucceeds(likeComment('caio'));
    await seed((s) => setDoc(doc(s, 'blocks/ana_dani'), { blockerId: 'ana', blockedId: 'dani' }));
    await assertFails(likeComment('dani'));
    await assertFails(reply('dani', 'r9'));
    // Quem apaga o comentário leva junto as curtidas dele.
    const mine = db('bia');
    const batch = writeBatch(mine);
    batch.delete(doc(mine, 'posts/pub/comments/c1'));
    ['ana', 'caio'].forEach((u) => batch.delete(doc(mine, `posts/pub/comments/c1/likes/${u}`)));
    batch.update(doc(mine, 'posts/pub'), { commentCount: increment(-1), lastComment: 'c1' });
    await assertSucceeds(batch.commit());
  });
  test('apagar o post leva junto as curtidas e os comentários; outra pessoa não apaga', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/p1'), { ...post('ana', 'public'), likeCount: 12, commentCount: 12 });
      for (let i = 0; i < 12; i++) {
        await setDoc(doc(s, `posts/p1/likes/u${i}`), {});
        await setDoc(doc(s, `posts/p1/comments/c${i}`), { authorId: `u${i}`, name: 'u', text: 'oi' });
        await setDoc(doc(s, `posts/p1/comments/c${i}/likes/u1`), {});
      }
    });
    const wipe = (uid, withPost = true) => {
      const mine = db(uid);
      const batch = writeBatch(mine);
      for (let i = 0; i < 12; i++) {
        batch.delete(doc(mine, `posts/p1/likes/u${i}`));
        batch.delete(doc(mine, `posts/p1/comments/c${i}`));
        batch.delete(doc(mine, `posts/p1/comments/c${i}/likes/u1`));
      }
      if (withPost) batch.delete(doc(mine, 'posts/p1'));
      return batch.commit();
    };
    await assertFails(wipe('bia'));
    await assertFails(wipe('ana', false));
    await assertSucceeds(wipe('ana'));
  });
  test('bloquear em nome próprio, ver os próprios bloqueios e denunciar', async () => {
    const block = { blockerId: 'bia', blockedId: 'ana', name: 'Ana', createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('bia'), 'blocks/bia_ana'), block));
    await assertFails(setDoc(doc(db('caio'), 'blocks/bia_ana'), block));
    await assertSucceeds(getDocs(query(collection(db('bia'), 'blocks'), where('blockerId', '==', 'bia'))));
    await assertSucceeds(getDocs(query(collection(db('ana'), 'blocks'), where('blockedId', '==', 'ana'))));
    await assertFails(getDocs(query(collection(db('caio'), 'blocks'), where('blockedId', '==', 'ana'))));
    await assertFails(deleteDoc(doc(db('ana'), 'blocks/bia_ana')));
    await assertSucceeds(deleteDoc(doc(db('bia'), 'blocks/bia_ana')));
  });
  test('denúncia: em nome próprio, contra quem escreveu, e ninguém do app lê', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/d1'), post('ana', 'public'));
      await setDoc(doc(s, 'posts/d1/comments/c1'), { authorId: 'caio', name: 'Caio', text: 'oi' });
    });
    const sent = (change = {}) => ({ postId: 'd1', authorId: 'ana', commentId: null, reporterId: 'bia', reason: 'Propaganda ou golpe', status: 'open', createdAt: serverTimestamp(), ...change });
    const as = db('bia');
    await assertSucceeds(setDoc(doc(as, 'reports/r1'), sent()));
    await assertSucceeds(setDoc(doc(as, 'reports/r2'), sent({ commentId: 'c1', authorId: 'caio' })));
    await assertFails(setDoc(doc(as, 'reports/r3'), sent({ reporterId: 'caio' })));
    await assertFails(setDoc(doc(as, 'reports/r4'), sent({ authorId: 'caio' })));
    await assertFails(setDoc(doc(as, 'reports/r5'), sent({ status: 'closed' })));
    await assertFails(getDoc(doc(as, 'reports/r1')));
    await assertFails(updateDoc(doc(as, 'reports/r1'), { status: 'closed' }));
  });
});

describe('ranking', () => {
  const DAY = 86_400_000;
  const rank = (change = {}) => ({
    name: 'Ana', days: 12, record: 20, modality: 'gym', private: false, until: Timestamp.fromMillis(Date.now() + DAY), at: serverTimestamp(), ...change,
  });
  beforeEach(() => seed((s) => setDoc(doc(s, 'users/ana/private/onboarding'), { rankingJoined: true })));
  const everyone = (uid, ...more) =>
    query(collection(db(uid), 'ranking'), where('private', '==', false), where('until', '>', Timestamp.now()), ...more);

  test('cada pessoa escreve só a própria sequência, e pode sair', async () => {
    await assertSucceeds(setDoc(doc(db('ana'), 'ranking/ana'), rank()));
    await assertSucceeds(setDoc(doc(db('ana'), 'ranking/ana'), rank({ days: 13 })));
    await assertFails(setDoc(doc(db('bia'), 'ranking/ana'), rank()));
    await assertFails(deleteDoc(doc(db('bia'), 'ranking/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'ranking/ana')));
  });
  test('só entra quem tocou em Entrar', async () => {
    await assertFails(setDoc(doc(db('bia'), 'ranking/bia'), rank({ name: 'Bia' })));
    // Quem entrava sozinho, nas versões antigas do app.
    await seed((s) => setDoc(doc(s, 'users/bia/private/onboarding'), { rankingHidden: false }));
    await assertFails(setDoc(doc(db('bia'), 'ranking/bia'), rank({ name: 'Bia' })));
    await assertSucceeds(setDoc(doc(db('bia'), 'users/bia/private/onboarding'), { rankingJoined: true }, { merge: true }));
    await assertSucceeds(setDoc(doc(db('bia'), 'ranking/bia'), rank({ name: 'Bia' })));
  });
  test('número impossível, validade longa e dado de saúde são recusados', async () => {
    const mine = doc(db('ana'), 'ranking/ana');
    await assertFails(setDoc(mine, rank({ days: 0 })));
    await assertFails(setDoc(mine, rank({ days: 21 })));
    await assertFails(setDoc(mine, rank({ days: 9000, record: 9000 })));
    await assertFails(setDoc(mine, rank({ until: Timestamp.fromMillis(Date.now() + 10 * DAY) })));
    await assertFails(setDoc(mine, rank({ weightKg: 70 })));
    await assertFails(setDoc(mine, rank({ steps: 8000 })));
  });
  test('conta privada não pode se passar por aberta, e só quem ela aceitou a vê', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile(true)));
    await assertFails(setDoc(doc(db('ana'), 'ranking/ana'), rank()));
    await assertSucceeds(setDoc(doc(db('ana'), 'ranking/ana'), rank({ private: true })));
    await assertFails(getDoc(doc(db('bia'), 'ranking/ana')));
    await seed((s) => setDoc(doc(s, 'follows/bia_ana'), { followerId: 'bia', followeeId: 'ana', status: 'accepted' }));
    await assertSucceeds(getDoc(doc(db('bia'), 'ranking/ana')));
    await assertFails(getDocs(query(collection(db('bia'), 'ranking'))));
    await assertSucceeds(getDocs(everyone('bia')));
  });
  test('a lista geral, a conta da posição e quem ainda não entrou', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'ranking/ana'), rank());
      await setDoc(doc(s, 'ranking/caio'), rank({ days: 30, record: 30 }));
      await setDoc(doc(s, 'ranking/davi'), rank({ days: 40, record: 40, until: Timestamp.fromMillis(Date.now() - DAY) }));
    });
    const found = await assertSucceeds(getDocs(everyone('bia', orderBy('days', 'desc'), orderBy('record', 'desc'), orderBy('until', 'desc'))));
    if (found.docs.map((d) => d.id).join() !== 'caio,ana') throw new Error(found.docs.map((d) => d.id).join());
    const ahead = await assertSucceeds(getCountFromServer(everyone('bia', where('days', '>', 12))));
    if (ahead.data().count !== 1) throw new Error(String(ahead.data().count));
    await assertSucceeds(getDoc(doc(db('bia'), 'ranking/bia')));
    await assertSucceeds(getDoc(doc(db('bia'), 'ranking/zeca')));
    await assertFails(getDocs(query(collection(db(null), 'ranking'), where('private', '==', false))));
  });
});

describe('página do site', () => {
  const now = () => serverTimestamp();
  const open = (uid, more = {}) => ({ uid, private: false, name: 'X', bio: '', photoUrl: null, activities: 3, followers: 1, following: 0, at: now(), ...more });
  const person = async (s, uid, name, closed = false) => {
    await setDoc(doc(s, `users/${uid}`), { ...profile(closed), username: name });
    await setDoc(doc(s, `usernames/${name}`), { uid });
  };
  test('cada pessoa publica só o próprio cartão, igual ao perfil', async () => {
    await seed(async (s) => {
      await person(s, 'ana', 'ana.treina');
      await person(s, 'bia', 'bia.corre', true);
    });
    const mine = doc(db('ana'), 'cards/ana.treina');
    await assertSucceeds(getDoc(mine));
    await assertSucceeds(setDoc(mine, open('ana')));
    for (const wrong of [{ name: 'Outra' }, { bio: 'x' }, { photoUrl: 'https://mal.com/a.jpg' }, { followers: -1 }, { followers: 'mil' }, { peso: 70 }, { private: true }, { uid: 'bia' }]) await assertFails(setDoc(mine, open('ana', wrong)));
    await assertFails(setDoc(doc(db('ana'), 'cards/bia.corre'), open('ana')));
    await assertFails(setDoc(doc(db('ana'), 'cards/ninguem'), open('ana')));
    await assertFails(setDoc(doc(db(null), 'cards/ana.treina'), open('ana')));
    // Conta privada: os mesmos dados, dizendo que é privada, e legível sem conta.
    await assertFails(setDoc(doc(db('bia'), 'cards/bia.corre'), open('bia')));
    await assertFails(setDoc(doc(db('bia'), 'cards/bia.corre'), open('bia', { private: true, posts: [] })));
    await assertSucceeds(setDoc(doc(db('bia'), 'cards/bia.corre'), open('bia', { private: true })));
    await assertSucceeds(getDoc(doc(db(null), 'cards/bia.corre')));
    await assertFails(deleteDoc(doc(db('bia'), 'cards/ana.treina')));
    await assertSucceeds(deleteDoc(mine));
  });
  test('sem conta: um cartão por vez, e ele fecha quando a conta fica privada, troca de @ ou é suspensa', async () => {
    await seed(async (s) => {
      await person(s, 'ana', 'ana.treina');
      await setDoc(doc(s, 'cards/ana.treina'), { ...open('ana'), at: Timestamp.now() });
    });
    const seen = () => getDoc(doc(db(null), 'cards/ana.treina'));
    await assertSucceeds(seen());
    await assertFails(getDocs(collection(db(null), 'cards')));
    await assertFails(getDoc(doc(db(null), 'users/ana')));
    for (const change of [{ privateAccount: true }, { suspendedUntil: Timestamp.fromMillis(Date.now() + 1e7) }]) {
      await seed((s) => updateDoc(doc(s, 'users/ana'), change));
      await assertFails(seen());
      await seed((s) => updateDoc(doc(s, 'users/ana'), { privateAccount: false, suspendedUntil: null }));
      await assertSucceeds(seen());
    }
    await seed((s) => setDoc(doc(s, 'usernames/ana.treina'), { uid: 'zeca' }));
    await assertFails(seen());
  });
  test('sem conta: o post para todos abre pelo endereço, e nada mais', async () => {
    await seed(async (s) => {
      await person(s, 'ana', 'ana.treina');
      await setDoc(doc(s, 'posts/aberto'), post('ana', 'public'));
      await setDoc(doc(s, 'posts/fechado'), post('ana', 'followers'));
      await setDoc(doc(s, 'posts/aberto/comments/c1'), { authorId: 'ana', text: 'oi' });
    });
    await assertSucceeds(getDoc(doc(db(null), 'posts/aberto')));
    await assertFails(getDoc(doc(db(null), 'posts/fechado')));
    await assertFails(getDoc(doc(db(null), 'posts/aberto/comments/c1')));
    await assertFails(getDocs(query(collection(db(null), 'posts'), where('visibility', '==', 'public'), limit(5))));
    await seed((s) => updateDoc(doc(s, 'users/ana'), { suspendedUntil: Timestamp.fromMillis(Date.now() + 1e7) }));
    await assertFails(getDoc(doc(db(null), 'posts/aberto')));
  });
});

describe('seguir', () => {
  test('conta aberta: o pedido já nasce aceito; conta privada: nasce pendente', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'users/ana'), profile(false));
      await setDoc(doc(s, 'users/bia'), profile(true));
    });
    await assertSucceeds(setDoc(doc(db('caio'), 'follows/caio_ana'), { followerId: 'caio', followeeId: 'ana', status: 'accepted' }));
    await assertFails(setDoc(doc(db('caio'), 'follows/caio_bia'), { followerId: 'caio', followeeId: 'bia', status: 'accepted' }));
    await assertSucceeds(setDoc(doc(db('caio'), 'follows/caio_bia'), { followerId: 'caio', followeeId: 'bia', status: 'pending' }));
  });
  test('só quem é seguido aceita o pedido', async () => {
    await seed((s) => setDoc(doc(s, 'follows/caio_bia'), { followerId: 'caio', followeeId: 'bia', status: 'pending' }));
    await assertFails(updateDoc(doc(db('caio'), 'follows/caio_bia'), { status: 'accepted' }));
    await assertSucceeds(updateDoc(doc(db('bia'), 'follows/caio_bia'), { status: 'accepted' }));
  });
  test('o perfil dos outros: quem segue e os posts, os pedidos e os posts fechados não', async () => {
    await seed(async (s) => {
      for (const [id, closed] of [['ana', false], ['bia', true], ['caio', false], ['davi', true]]) await setDoc(doc(s, `users/${id}`), profile(closed));
      await setDoc(doc(s, 'follows/davi_ana'), { followerId: 'davi', followeeId: 'ana', status: 'accepted' });
      await setDoc(doc(s, 'follows/davi_bia'), { followerId: 'davi', followeeId: 'bia', status: 'accepted' });
      await setDoc(doc(s, 'follows/caio_bia'), { followerId: 'caio', followeeId: 'bia', status: 'pending' });
      await setDoc(doc(s, 'posts/aberto'), { ...post('ana', 'public'), createdAt: Timestamp.now() });
    });
    const list = (who, side, id) => query(collection(db(who), 'follows'), where(side, '==', id), where('status', '==', 'accepted'), limit(100));
    // Conta aberta: qualquer pessoa vê a lista e a conta. Os pedidos, só quem os recebeu.
    await assertSucceeds(getDocs(list('caio', 'followeeId', 'ana')));
    await assertSucceeds(getDocs(list('caio', 'followerId', 'ana')));
    await assertSucceeds(getCountFromServer(list('caio', 'followeeId', 'ana')));
    await assertFails(getDocs(query(collection(db('ana'), 'follows'), where('followeeId', '==', 'bia'))));
    await assertSucceeds(getDocs(query(collection(db('bia'), 'follows'), where('followeeId', '==', 'bia'))));
    // Os mais novos primeiro: é o que o celular lê para avisar de quem começou a seguir.
    const newest = (who, id) => query(collection(db(who), 'follows'), where('followeeId', '==', id), orderBy('createdAt', 'desc'), limit(20));
    await assertSucceeds(getDocs(newest('bia', 'bia')));
    await assertFails(getDocs(newest('ana', 'bia')));
    // Conta privada também mostra quem segue e quem é seguido, mas não os posts.
    await assertSucceeds(getDocs(list('caio', 'followeeId', 'bia')));
    await assertSucceeds(getCountFromServer(list('caio', 'followerId', 'bia')));
    await assertFails(getDocs(query(collection(db('caio'), 'posts'), where('authorId', '==', 'bia'), where('visibility', '==', 'followers'))));
    await assertFails(getDocs(list(null, 'followeeId', 'ana')));
    // Bloqueio fecha o perfil dos dois lados.
    await seed((s) => setDoc(doc(s, 'blocks/ana_zeca'), { blockerId: 'ana', blockedId: 'zeca' }));
    await seed((s) => setDoc(doc(s, 'users/zeca'), profile(false)));
    await assertFails(getDoc(doc(db('zeca'), 'posts/aberto')));
    await assertFails(getDocs(list('zeca', 'followeeId', 'ana')));
    await assertFails(getDocs(list('ana', 'followeeId', 'zeca')));
    const of = (who, seen) => query(collection(db(who), 'posts'), where('authorId', '==', 'ana'), where('visibility', '==', seen), orderBy('createdAt', 'desc'), limit(15));
    await assertSucceeds(getDocs(of('caio', 'public')));
    await assertFails(getDocs(of('caio', 'followers')));
    await assertSucceeds(getDocs(of('davi', 'followers')));
    await assertSucceeds(getCountFromServer(query(collection(db('davi'), 'posts'), where('authorId', '==', 'ana'), where('visibility', '==', 'followers'))));
  });
  test('do pedido ao feed: só quem foi aceito lista os posts "Só seguidores"', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'users/bia'), profile(true));
      await setDoc(doc(s, 'posts/fechado'), { ...post('bia', 'followers'), createdAt: Timestamp.now() });
    });
    const closed = (uid) => getDocs(query(collection(db(uid), 'posts'), where('authorId', '==', 'bia'), where('visibility', '==', 'followers'), where('createdAt', '>=', Timestamp.fromMillis(0)), orderBy('createdAt', 'desc'), limit(10)));
    await assertFails(closed('caio'));
    await assertSucceeds(setDoc(doc(db('caio'), 'follows/caio_bia'), { followerId: 'caio', followeeId: 'bia', status: 'pending' }));
    await assertFails(closed('caio'));
    await assertSucceeds(updateDoc(doc(db('bia'), 'follows/caio_bia'), { status: 'accepted' }));
    const found = await assertSucceeds(closed('caio'));
    if (found.size !== 1) throw new Error(String(found.size));
    await assertFails(closed('davi'));
    // A lista de todos os fechados continua fechada.
    await assertFails(getDocs(query(collection(db('caio'), 'posts'), where('visibility', '==', 'followers'))));
    await assertSucceeds(deleteDoc(doc(db('bia'), 'follows/caio_bia')));
    await assertFails(closed('caio'));
  });
  test('conta privada não posta para todos, nem abre um post fechado', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'users/bia'), profile(true));
      await setDoc(doc(s, 'posts/velho'), post('bia', 'public'));
    });
    const send = (id, visibility) => setDoc(doc(db('bia'), `posts/${id}`), { ...post('bia', visibility), createdAt: serverTimestamp() });
    await assertFails(send('aberto', 'public'));
    await assertSucceeds(send('fechado', 'followers'));
    await assertSucceeds(updateDoc(doc(db('bia'), 'posts/velho'), { visibility: 'followers' }));
    await assertFails(updateDoc(doc(db('bia'), 'posts/velho'), { visibility: 'public' }));
    await seed((s) => setDoc(doc(s, 'users/bia'), profile(false)));
    await assertSucceeds(updateDoc(doc(db('bia'), 'posts/velho'), { visibility: 'public' }));
  });
  test('não dá para seguir em nome de outra pessoa', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile(false)));
    await assertFails(setDoc(doc(db('caio'), 'follows/bia_ana'), { followerId: 'bia', followeeId: 'ana', status: 'accepted' }));
  });
});

describe('painel dos donos', () => {
  const now = () => Math.floor(Date.now() / 1000);
  const token = (change = {}) => ({ email: 'dono@exemplo.com', email_verified: true, auth_time: now() - 60, firebase: { sign_in_provider: 'google.com' }, ...change });
  const owner = (change, uid = 'dona') => env.authenticatedContext(uid, token(change)).firestore();
  const plan = (change = {}) => ({ plan: 'pro', cycle: 'lifetime', source: 'owner', startedAt: serverTimestamp(), until: null, by: 'dona', at: serverTimestamp(), ...change });
  /** Como o painel faz: o plano e o selo entram juntos. */
  const give = (as, to, sub = plan(), seal = { plan: sub.plan, planUntil: sub.until }) => {
    const batch = writeBatch(as);
    batch.set(doc(as, `subscriptions/${to}`), sub);
    batch.update(doc(as, `users/${to}`), seal);
    return batch.commit();
  };
  beforeEach(() =>
    seed(async (s) => {
      await setDoc(doc(s, 'owners/dona'), { name: 'Dona' });
      for (const id of ['dona', 'ana', 'bia']) await setDoc(doc(s, `users/${id}`), profile());
      await setDoc(doc(s, 'usage/ana'), { firstAt: Timestamp.now(), lastAt: Timestamp.now(), platform: 'ios', version: '1.0.0' });
      await setDoc(doc(s, 'users/ana/private/body'), { weightKg: 70 });
      await setDoc(doc(s, 'users/ana/weights/2026-12-30'), { weightKg: 70 });
    }));

  test('ninguém entra na lista de donos pelo app, nem descobre quem está nela', async () => {
    await assertFails(setDoc(doc(db('ana'), 'owners/ana'), { name: 'Ana' }));
    await assertFails(setDoc(doc(owner(), 'owners/ana'), { name: 'Ana' }));
    await assertFails(getDoc(doc(db('ana'), 'owners/dona')));
    await assertFails(getDocs(collection(owner(), 'owners')));
    await assertSucceeds(getDoc(doc(db('ana'), 'owners/ana')));
  });

  test('só abre com o Google, com e-mail confirmado e há menos de 12 horas', async () => {
    const people = (as) => getCountFromServer(collection(as, 'usage'));
    await assertSucceeds(people(owner()));
    await assertFails(people(db('ana')));
    await assertFails(people(db(null)));
    await assertFails(people(owner({}, 'ana')));
    await assertFails(people(owner({ firebase: { sign_in_provider: 'password' } })));
    await assertFails(people(owner({ email_verified: false })));
    await assertFails(people(owner({ auth_time: now() - 13 * 3600 })));
  });

  test('nem os donos leem peso, dados do corpo, treinos ou consentimentos', async () => {
    for (const path of ['users/ana/private/body', 'users/ana/private/onboarding', 'users/ana/weights/2026-12-30', 'users/ana/activities/a', 'users/ana/consents/c']) {
      await assertFails(getDoc(doc(owner(), path)));
    }
  });

  test('o dono dá, troca e tira um plano, e o selo acompanha', async () => {
    const until = Timestamp.fromMillis(Date.now() + 30 * 86_400_000);
    await assertSucceeds(give(owner(), 'ana'));
    await assertSucceeds(give(owner(), 'ana', plan({ plan: 'plus', cycle: 'month', until })));
    await assertSucceeds(getDoc(doc(db('ana'), 'subscriptions/ana')));
    await assertFails(getDoc(doc(db('bia'), 'subscriptions/ana')));
    const as = owner();
    const batch = writeBatch(as);
    batch.delete(doc(as, 'subscriptions/ana'));
    batch.update(doc(as, 'users/ana'), { plan: deleteField(), planUntil: deleteField(), vip: deleteField() });
    await assertSucceeds(batch.commit());
  });

  test('plano inválido, vencido ou com selo diferente é recusado', async () => {
    await assertFails(give(owner(), 'ana', plan({ plan: 'ouro' })));
    await assertFails(give(owner(), 'ana', plan({ cycle: 'month' })));
    await assertFails(give(owner(), 'ana', plan({ cycle: 'month', until: Timestamp.fromMillis(Date.now() - 1000) })));
    await assertFails(give(owner(), 'ana', plan({ by: 'outra' })));
    await assertFails(give(owner(), 'ana', plan(), { plan: 'plus', planUntil: null }));
    await assertFails(updateDoc(doc(owner(), 'users/ana'), { plan: 'pro', planUntil: null }));
    await assertFails(updateDoc(doc(owner(), 'users/ana'), { name: 'Outra' }));
    await assertFails(setDoc(doc(owner(), 'subscriptions/ninguem'), plan()));
  });

  test('o app do dono acerta o próprio selo, sem abrir o painel, e o de quem saiu da lista só pode cair', async () => {
    const mine = doc(db('dona'), 'users/dona');
    await assertFails(updateDoc(mine, { owner: true, plan: 'pro', planUntil: null }));
    await assertFails(updateDoc(doc(db('dona'), 'users/ana'), { owner: true }));
    await assertSucceeds(updateDoc(mine, { owner: true }));
    await assertFails(updateDoc(mine, { owner: deleteField() }));
    await seed((s) => deleteDoc(doc(s, 'owners/dona')));
    await assertSucceeds(updateDoc(mine, { owner: deleteField() }));
    await assertFails(updateDoc(mine, { owner: true }));
  });

  test('ninguém se dá plano nem selo', async () => {
    await assertFails(setDoc(doc(db('ana'), 'subscriptions/ana'), plan({ by: 'ana' })));
    await assertFails(give(db('ana'), 'ana', plan({ by: 'ana' })));
    for (const seal of [{ owner: true }, { plan: 'pro', planUntil: null }]) {
      await assertFails(updateDoc(doc(db('ana'), 'users/ana'), seal));
      await assertFails(setDoc(doc(db('caio'), 'users/caio'), { ...profile(), ...seal }));
    }
    await assertFails(deleteDoc(doc(db('ana'), 'subscriptions/ana')));
  });

  test('o selo de dono só cabe em quem está na lista', async () => {
    await assertSucceeds(updateDoc(doc(owner(), 'users/dona'), { owner: true }));
    await assertFails(updateDoc(doc(owner(), 'users/ana'), { owner: true }));
    await assertFails(updateDoc(doc(owner(), 'users/dona'), { owner: deleteField() }));
    await seed((s) => updateDoc(doc(s, 'users/bia'), { owner: true }));
    await assertSucceeds(updateDoc(doc(owner(), 'users/bia'), { owner: deleteField() }));
  });

  test('o selo azul antigo continua até um dono mexer, e ninguém ganha um novo', async () => {
    await seed((s) => updateDoc(doc(s, 'users/ana'), { vip: true }));
    await assertSucceeds(updateDoc(doc(owner(), 'users/ana'), { vip: deleteField() }));
    await assertFails(updateDoc(doc(owner(), 'users/ana'), { vip: true }));
  });

  test('marca de uso: cada um a sua, com a hora do servidor', async () => {
    const use = { lastAt: serverTimestamp(), platform: 'android', version: '1.0.0' };
    await assertSucceeds(setDoc(doc(db('bia'), 'usage/bia'), { ...use, firstAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db('bia'), 'usage/bia'), use));
    await assertFails(updateDoc(doc(db('bia'), 'usage/bia'), { ...use, firstAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('bia'), 'usage/bia'), { ...use, lastAt: Timestamp.fromMillis(0) }));
    await assertFails(updateDoc(doc(db('bia'), 'usage/bia'), { ...use, weightKg: 70 }));
    await assertFails(updateDoc(doc(db('bia'), 'usage/ana'), use));
    await assertFails(getDoc(doc(db('bia'), 'usage/ana')));
  });

  test('o registro do painel não muda nem some, e os downloads são só dos donos', async () => {
    const entry = { by: 'dona', byName: 'Dona', at: serverTimestamp(), action: 'plan', target: 'ana', targetName: 'Ana', detail: 'PRO' };
    await assertSucceeds(setDoc(doc(owner(), 'panelLog/a'), entry));
    await assertSucceeds(setDoc(doc(owner(), 'panelLog/alertas'), { ...entry, action: 'alerts', target: null, targetName: 'Alertas' }));
    // A checagem do Monitoramento procura este documento sem conta nenhuma: tem de ouvir "não encontrado", e não "recusado".
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), PROBE)));
    await assertFails(updateDoc(doc(owner(), 'panelLog/a'), { detail: 'x' }));
    await assertFails(deleteDoc(doc(owner(), 'panelLog/a')));
    await assertFails(setDoc(doc(owner(), 'panelLog/b'), { ...entry, by: 'outra' }));
    await assertFails(getDoc(doc(db('ana'), 'panelLog/a')));
    const total = { ios: 10, android: 4, by: 'dona', at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(owner(), 'panel/downloads'), total));
    await assertFails(setDoc(doc(owner(), 'panel/downloads'), { ...total, ios: -1 }));
    await assertFails(getDoc(doc(db('ana'), 'panel/downloads')));
    await assertSucceeds(getCountFromServer(query(collection(owner(), 'reports'), where('status', '==', 'open'))));
    await assertFails(getCountFromServer(collection(db('ana'), 'reports')));
  });

  test('as escolhas da IA são só dos donos e aceitam só o que existe', async () => {
    const job = { model: 'haiku', effort: 'medium' };
    const ai = (change = {}) => ({ photo: job, diet: job, training: job, photosPlus: 20, photosPro: 40, diets: 4, cap: 5, by: 'dona', at: serverTimestamp(), ...change });
    const save = (as, data) => setDoc(doc(as, 'panel/ai'), data);
    await assertSucceeds(save(owner(), ai()));
    await assertSucceeds(save(owner(), ai({ cap: 0, photosPlus: 500 })));
    await assertSucceeds(getDoc(doc(owner(), 'panel/ai')));
    await assertSucceeds(setDoc(doc(owner(), 'panelLog/ia'), { by: 'dona', byName: 'Dona', at: serverTimestamp(), action: 'ai', target: null, targetName: 'IA', detail: 'Teto: US$ 5' }));
    for (const bad of [{ access: 'owners' }, { photosFree: 5 }, { photo: { ...job, model: 'outro' } }, { diet: { model: 'opus' } }, { training: { ...job, key: 'x' } }, { cap: 1001 }, { cap: -1 }, { photosPro: 1.5 }, { diets: 101 }, { by: 'ana' }, { key: 'segredo' }]) {
      await assertFails(save(owner(), ai(bad)));
    }
    await assertFails(save(db('ana'), ai({ by: 'ana' })));
    await assertFails(getDoc(doc(db('ana'), 'panel/ai')));
    await assertFails(deleteDoc(doc(owner(), 'panel/ai')));
  });

  test('a VPS só lê a escolha da CLI e só escreve o próprio sinal, enquanto for a conta ligada', async () => {
    const link = (uid) => ({ uid, by: 'dona', at: serverTimestamp() });
    const choice = (change = {}) => ({ model: 'opus', effort: 'high', by: 'dona', at: serverTimestamp(), ...change });
    const state = (change = {}) => ({ by: 'vps', at: serverTimestamp(), cli: { on: true, version: '2.1.0', model: 'opus', effort: 'high', ...change } });
    const beat = (as, data) => setDoc(doc(as, 'panel/bridgeState'), data);
    await assertFails(getDoc(doc(db('vps'), 'panel/cli')));
    await assertFails(setDoc(doc(db('vps'), 'panel/bridge'), { ...link('vps'), by: 'vps' }));
    await assertSucceeds(setDoc(doc(owner(), 'panel/bridge'), link('vps')));
    await assertSucceeds(setDoc(doc(owner(), 'panel/cli'), choice()));
    await assertFails(setDoc(doc(owner(), 'panel/cli'), choice({ effort: 'max' })));
    await assertFails(setDoc(doc(owner(), 'panel/cli'), choice({ apiKeyHelper: 'sh' })));
    await assertSucceeds(getDoc(doc(db('vps'), 'panel/cli')));
    await assertSucceeds(beat(db('vps'), state()));
    await assertFails(beat(db('vps'), state({ version: 'x'.repeat(41) })));
    await assertFails(beat(db('vps'), { ...state(), extra: 1 }));
    await assertFails(beat(db('ana'), { ...state(), by: 'ana' }));
    await assertFails(setDoc(doc(db('vps'), 'panel/cli'), choice({ by: 'vps' })));
    for (const path of ['panel/bridge', 'panel/downloads', 'panel/bridgeState', 'subscriptions/ana', 'users/ana/private/onboarding']) await assertFails(getDoc(doc(db('vps'), path)));
    await assertSucceeds(getDoc(doc(owner(), 'panel/bridgeState')));
    // Ligar outra conta corta a antiga na hora.
    await assertSucceeds(setDoc(doc(owner(), 'panel/bridge'), link('nova')));
    await assertFails(getDoc(doc(db('vps'), 'panel/cli')));
    await assertFails(beat(db('vps'), state()));
    await assertSucceeds(deleteDoc(doc(owner(), 'panel/bridge')));
    await assertFails(getDoc(doc(db('nova'), 'panel/cli')));
  });

  test('a IA da VPS lê as escolhas e os testes, e só ela escreve o gasto e a resposta', async () => {
    const vps = () => db('vps');
    const state = (change = {}) => ({ key: 'ok', month: '2026-12', spent: 120, calls: 1, by: 'vps', at: serverTimestamp(), ...change });
    const ask = (change = {}) => ({ id: 'a1', job: 'diet', prompt: 'Oi', by: 'dona', at: serverTimestamp(), ...change });
    const answer = (change = {}) => ({ id: 'a1', text: 'Oi!', fail: '', model: 'Haiku', cost: 12, ms: 900, by: 'vps', at: serverTimestamp(), ...change });
    const put = (as, name, data) => setDoc(doc(as, `panel/${name}`), data);
    await assertFails(put(vps(), 'aiState', state()));
    await assertFails(getDoc(doc(vps(), 'panel/ai')));
    await assertSucceeds(put(owner(), 'bridge', { uid: 'vps', by: 'dona', at: serverTimestamp() }));
    await assertSucceeds(put(vps(), 'aiState', state()));
    for (const bad of [{ key: 'sk-ant-1' }, { spent: -1 }, { spent: 1.5 }, { month: 'dezembro' }, { chave: 'x' }, { by: 'dona' }]) await assertFails(put(vps(), 'aiState', state(bad)));
    await assertSucceeds(put(owner(), 'aiTest', ask()));
    for (const bad of [{ prompt: '' }, { prompt: 'x'.repeat(1001) }, { job: 'outro' }, { by: 'ana' }]) await assertFails(put(owner(), 'aiTest', ask(bad)));
    await assertFails(put(vps(), 'aiTest', ask({ by: 'vps' })));
    await assertSucceeds(put(vps(), 'aiAnswer', answer()));
    await assertFails(put(vps(), 'aiAnswer', answer({ text: 'x'.repeat(8001) })));
    for (const name of ['ai', 'aiState', 'aiTest', 'aiAnswer']) {
      await assertSucceeds(getDoc(doc(vps(), `panel/${name}`)));
      await assertSucceeds(getDoc(doc(owner(), `panel/${name}`)));
      await assertFails(getDoc(doc(db('ana'), `panel/${name}`)));
    }
    await assertFails(put(owner(), 'aiState', state({ by: 'dona' })));
    await assertFails(put(owner(), 'aiAnswer', answer({ by: 'dona' })));
    await assertFails(put(db('ana'), 'aiTest', ask({ by: 'ana' })));
    await assertFails(put(vps(), 'ai', { by: 'vps' }));
  });

  // ---------- Suspensão ----------
  const NEVER = Timestamp.fromDate(new Date(Date.UTC(9999, 0, 1)));
  const ban = (change = {}) => ({ until: NEVER, again: false, reason: 'Golpe', name: 'Ana', by: 'dona', at: serverTimestamp(), ...change });
  /** Como o painel faz: a suspensão, a cópia no perfil e a saída do Ranking entram juntas. */
  const suspend = (as, uid = 'ana', data = ban(), copy = data.until) => {
    const batch = writeBatch(as);
    batch.set(doc(as, `suspensions/${uid}`), data);
    batch.update(doc(as, `users/${uid}`), { suspendedUntil: copy });
    batch.delete(doc(as, `ranking/${uid}`));
    return batch.commit();
  };
  const hash = (text) => createHash('sha256').update(text).digest('hex');
  const ana = () => env.authenticatedContext('ana', { email: 'ana@exemplo.com' }).firestore();

  test('só um dono suspende e reativa, e nunca outro dono', async () => {
    await seed((s) => setDoc(doc(s, 'owners/dono'), { name: 'Dono' }));
    await seed((s) => setDoc(doc(s, 'users/dono'), profile()));
    await assertFails(suspend(db('bia')));
    await assertFails(suspend(owner(), 'dono'));
    await assertFails(suspend(owner(), 'ana', ban({ until: Timestamp.fromMillis(Date.now() - 1000) })));
    await assertFails(suspend(owner(), 'ana', ban({ reason: '' })));
    await assertFails(suspend(owner(), 'ana', ban(), Timestamp.fromMillis(Date.now() + 1000)));
    await assertFails(updateDoc(doc(owner(), 'users/ana'), { suspendedUntil: NEVER }));
    await assertSucceeds(suspend(owner()));
    await assertSucceeds(getDoc(doc(ana(), 'suspensions/ana')));
    await assertFails(getDoc(doc(db('bia'), 'suspensions/ana')));
    await assertFails(deleteDoc(doc(ana(), 'suspensions/ana')));
    await assertFails(updateDoc(doc(ana(), 'users/ana'), { suspendedUntil: deleteField() }));
    const as = owner();
    const batch = writeBatch(as);
    batch.delete(doc(as, 'suspensions/ana'));
    batch.update(doc(as, 'users/ana'), { suspendedUntil: deleteField() });
    await assertSucceeds(batch.commit());
    await assertSucceeds(updateDoc(doc(ana(), 'users/ana'), { bio: 'voltei' }));
  });

  test('conta suspensa não lê os outros nem publica nada, mas lê e apaga o que é dela', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/da-bia'), { ...post('bia', 'public'), createdAt: Timestamp.now() });
      await setDoc(doc(s, 'posts/da-ana'), { ...post('ana', 'public'), createdAt: Timestamp.now() });
      await setDoc(doc(s, 'posts/da-bia/comments/velho'), { authorId: 'ana', name: 'ana', text: 'oi', createdAt: Timestamp.now() });
      await updateDoc(doc(s, 'posts/da-bia'), { commentCount: 1, lastComment: 'velho' });
      await setDoc(doc(s, 'follows/ana_bia'), { followerId: 'ana', followeeId: 'bia', status: 'accepted' });
    });
    const publico = (as) => getDocs(query(collection(as, 'posts'), where('visibility', '==', 'public'), orderBy('createdAt', 'desc')));
    await assertSucceeds(publico(ana()));
    await assertSucceeds(suspend(owner()));
    const as = ana();
    await assertFails(publico(as));
    await assertFails(getDoc(doc(as, 'posts/da-bia')));
    await assertFails(getDoc(doc(as, 'users/bia')));
    await assertFails(setDoc(doc(as, 'posts/novo'), { ...post('ana', 'public'), createdAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(as, 'posts/da-ana'), { text: 'mudei' }));
    await assertFails(comment('ana', 'da-ana', 'c9'));
    await assertFails(like('ana', 'da-bia'));
    await assertFails(setDoc(doc(as, 'follows/ana_dona'), { followerId: 'ana', followeeId: 'dona', status: 'accepted' }));
    await assertFails(updateDoc(doc(as, 'users/ana'), { bio: 'oi' }));
    await assertSucceeds(getDoc(doc(as, 'users/ana')));
    await assertSucceeds(getDocs(query(collection(as, 'posts'), where('authorId', '==', 'ana'), orderBy('createdAt', 'desc'))));
    // Excluir a conta continua possível.
    await assertSucceeds(uncomment('ana', 'da-bia', 'velho'));
    await assertSucceeds(deleteDoc(doc(as, 'posts/da-ana')));
    await assertSucceeds(deleteDoc(doc(as, 'follows/ana_bia')));
    await assertSucceeds(deleteDoc(doc(as, 'users/ana')));
  });

  test('o prazo que vence libera a conta sozinho', async () => {
    await seed((s) => setDoc(doc(s, 'suspensions/ana'), { ...ban(), at: Timestamp.now(), until: Timestamp.fromMillis(Date.now() - 1000) }));
    await assertSucceeds(updateDoc(doc(ana(), 'users/ana'), { bio: 'oi' }));
  });

  test('sem poder criar outra: a pessoa suspensa marca o aparelho e o e-mail, e uma conta nova com ele não passa do aceite', async () => {
    const device = `d_${hash('aparelho')}`;
    const email = `e_${hash('ana@exemplo.com')}`;
    const mark = (change = {}) => ({ uid: 'ana', until: NEVER, at: serverTimestamp(), ...change });
    await assertFails(setDoc(doc(ana(), `suspendedMarks/${device}`), mark()));
    await assertSucceeds(suspend(owner()));
    await assertSucceeds(setDoc(doc(ana(), `suspendedMarks/${device}`), mark()));
    await assertSucceeds(setDoc(doc(ana(), `suspendedMarks/${email}`), mark()));
    await assertFails(setDoc(doc(ana(), `suspendedMarks/e_${hash('bia@exemplo.com')}`), mark()));
    await assertFails(setDoc(doc(db('bia'), `suspendedMarks/d_${hash('outro')}`), mark({ uid: 'bia' })));
    await assertFails(setDoc(doc(ana(), `suspendedMarks/d_${hash('outro')}`), mark({ until: Timestamp.fromMillis(Date.now() + 1000) })));
    // Quem vai criar uma conta pergunta pelo próprio aparelho. Pelo e-mail dos outros, ninguém pergunta.
    await assertSucceeds(getDoc(doc(db(null), `suspendedMarks/${device}`)));
    await assertFails(getDoc(doc(db('bia'), `suspendedMarks/${email}`)));
    await assertFails(getDocs(collection(db('bia'), 'suspendedMarks')));
    const again = env.authenticatedContext('ana2', { email: 'Ana@exemplo.com' }).firestore();
    const terms = { purpose: 'termos', textVersion: '1', grantedAt: serverTimestamp(), withdrawnAt: null };
    await assertSucceeds(getDoc(doc(again, `suspendedMarks/${email}`)));
    await assertFails(setDoc(doc(again, 'users/ana2/consents/termos_1'), terms));
    await assertSucceeds(getDocs(query(collection(owner(), 'suspendedMarks'), where('uid', '==', 'ana'))));
    await assertSucceeds(deleteDoc(doc(owner(), `suspendedMarks/${email}`)));
    await assertSucceeds(setDoc(doc(again, 'users/ana2/consents/termos_1'), terms));
  });

  test('podendo criar outra, nenhuma marca é aceita', async () => {
    await assertSucceeds(suspend(owner(), 'ana', ban({ again: true })));
    await assertFails(setDoc(doc(ana(), `suspendedMarks/d_${hash('aparelho')}`), { uid: 'ana', until: NEVER, at: serverTimestamp() }));
  });

  test('os donos abrem o que foi denunciado e fecham a denúncia, sem mudar o que ela diz', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/fechado'), post('ana', 'followers'));
      await setDoc(doc(s, 'posts/fechado/comments/c1'), { authorId: 'ana', name: 'ana', text: 'oi' });
      await setDoc(doc(s, 'reports/r1'), { postId: 'fechado', authorId: 'ana', commentId: null, reporterId: 'bia', reason: 'Outro motivo', status: 'open', createdAt: Timestamp.now() });
    });
    await assertSucceeds(getDoc(doc(owner(), 'posts/fechado')));
    await assertSucceeds(getDoc(doc(owner(), 'posts/fechado/comments/c1')));
    await assertFails(getDocs(collection(owner(), 'posts/fechado/comments')));
    await assertFails(getDocs(query(collection(owner(), 'posts'), where('visibility', '==', 'followers'))));
    const closed = { status: 'closed', outcome: 'kept', closedBy: 'dona', closedAt: serverTimestamp() };
    await assertFails(updateDoc(doc(owner(), 'reports/r1'), { ...closed, reason: 'Outra coisa' }));
    await assertFails(updateDoc(doc(db('bia'), 'reports/r1'), closed));
    await assertSucceeds(updateDoc(doc(owner(), 'reports/r1'), closed));
  });

  test('com a conta excluída, a pessoa apaga o próprio plano', async () => {
    await assertSucceeds(give(owner(), 'ana'));
    await assertFails(deleteDoc(doc(db('ana'), 'subscriptions/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'users/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'subscriptions/ana')));
  });
});

describe('foto do prato', () => {
  const photo = (change = {}) => ({ id: 'f1', image: Bytes.fromUint8Array(new Uint8Array([255, 216, 255])), plan: 'plus', consent: 'c1', at: serverTimestamp(), ...change });
  const ask = (uid, data, as = uid) => setDoc(doc(db(as), `plates/${uid}`), data);
  const later = () => Timestamp.fromMillis(Date.now() + 86_400_000);
  const ready = (change = {}) =>
    seed(async (s) => {
      await setDoc(doc(s, 'users/ana'), profile());
      await setDoc(doc(s, 'subscriptions/ana'), { plan: 'plus', until: later(), ...change });
      await setDoc(doc(s, 'users/ana/consents/c1'), { purpose: 'ia', textVersion: '2027-01-02', withdrawnAt: null });
      await setDoc(doc(s, 'users/ana/consents/c2'), { purpose: 'ia', textVersion: '2027-01-02', withdrawnAt: Timestamp.now() });
      await setDoc(doc(s, 'users/ana/consents/c3'), { purpose: 'privacidade', textVersion: '2027-01-02', withdrawnAt: null });
      await setDoc(doc(s, 'users/ana/consents/c4'), { purpose: 'saude', textVersion: '2027-01-02', withdrawnAt: null });
      await setDoc(doc(s, 'users/ana/consents/antigo'), { purpose: 'privacidade', textVersion: '2027-01-01', withdrawnAt: null });
      await setDoc(doc(s, 'panel/bridge'), { uid: 'vps' });
    });
  test('só pede quem tem o plano em dia e autorizou', async () => {
    await ready();
    await assertSucceeds(ask('ana', photo()));
    await assertFails(ask('ana', photo({ plan: 'pro' })));
    await assertFails(ask('ana', photo({ plan: 'owner' })));
    await assertFails(ask('ana', photo({ consent: 'c2' })));
    // Aceitar a Política nova não autoriza a IA; a de 01/01/2027, das versões antigas do app, autorizava.
    await assertFails(ask('ana', photo({ consent: 'c3' })));
    await assertFails(ask('ana', photo({ consent: 'c4' })));
    await assertSucceeds(ask('ana', photo({ consent: 'antigo' })));
    await assertFails(ask('ana', photo({ consent: 'nao-existe' })));
    await assertFails(ask('ana', photo({ outra: 1 })));
    await assertFails(ask('ana', photo({ image: 'texto' })));
    await assertFails(ask('ana', photo({ image: Bytes.fromUint8Array(new Uint8Array(700_001)) })));
    await assertFails(ask('ana', photo(), 'bia'));
    await assertFails(ask('bia', photo()));
    await ready({ until: Timestamp.fromMillis(Date.now() - 1000) });
    await assertFails(ask('ana', photo()));
    await ready({ until: null });
    await assertSucceeds(ask('ana', photo()));
    await seed((s) => setDoc(doc(s, 'owners/ana'), {}));
    await assertSucceeds(ask('ana', photo({ plan: 'owner' })));
  });
  test('a foto e a resposta são da pessoa e do servidor da IA, e de mais ninguém', async () => {
    await ready();
    await ask('ana', photo());
    await assertSucceeds(getDocs(collection(db('vps'), 'plates')));
    await assertFails(getDocs(collection(db('ana'), 'plates')));
    await assertFails(getDoc(doc(db('bia'), 'plates/ana')));
    const answer = { id: 'f1', foods: [{ food: 'arroz-branco', grams: 150, low: 120, high: 190 }], doubts: [], note: '', sure: 'media', fail: '', at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('vps'), 'plateAnswers/ana'), answer));
    await assertFails(setDoc(doc(db('ana'), 'plateAnswers/ana'), answer));
    await assertFails(setDoc(doc(db('vps'), 'plateAnswers/ana'), { ...answer, sure: 'total' }));
    await assertSucceeds(getDoc(doc(db('ana'), 'plateAnswers/ana')));
    await assertFails(getDoc(doc(db('bia'), 'plateAnswers/ana')));
    await assertSucceeds(deleteDoc(doc(db('vps'), 'plates/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'plateAnswers/ana')));
  });
  test('ninguém mexe na própria conta de fotos, e ela só sai depois do perfil', async () => {
    await ready();
    const use = { month: '2026-12', used: 3, limit: 20, at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('vps'), 'plateUse/ana'), use));
    await assertSucceeds(getDoc(doc(db('ana'), 'plateUse/ana')));
    await assertFails(getDoc(doc(db('bia'), 'plateUse/ana')));
    await assertFails(setDoc(doc(db('ana'), 'plateUse/ana'), { ...use, used: 0 }));
    await assertFails(deleteDoc(doc(db('ana'), 'plateUse/ana')));
    await seed((s) => deleteDoc(doc(s, 'users/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'plateUse/ana')));
  });
});

describe('dieta pela IA', () => {
  const order = (change = {}) => ({ id: 'd1', order: '{"mode":"montar"}', plan: 'plus', consent: 'c1', at: serverTimestamp(), ...change });
  const ask = (uid, data, as = uid) => setDoc(doc(db(as), `dietAsks/${uid}`), data);
  const ready = (change = {}) =>
    seed(async (s) => {
      await setDoc(doc(s, 'users/ana'), profile());
      await setDoc(doc(s, 'subscriptions/ana'), { plan: 'plus', until: Timestamp.fromMillis(Date.now() + 86_400_000), ...change });
      await setDoc(doc(s, 'users/ana/consents/c1'), { purpose: 'ia', textVersion: '2027-01-02', withdrawnAt: null });
      await setDoc(doc(s, 'users/ana/consents/c2'), { purpose: 'privacidade', textVersion: '2026-12-31', withdrawnAt: null });
      await setDoc(doc(s, 'users/ana/consents/c3'), { purpose: 'foto_ia', textVersion: '2027-01-01', withdrawnAt: null });
      await setDoc(doc(s, 'panel/bridge'), { uid: 'vps' });
    });
  test('só pede quem tem o plano em dia e autorizou', async () => {
    await ready();
    await assertSucceeds(ask('ana', order()));
    await assertFails(ask('ana', order({ plan: 'pro' })));
    await assertFails(ask('ana', order({ plan: 'owner' })));
    await assertFails(ask('ana', order({ consent: 'c2' })));
    await assertFails(ask('ana', order({ consent: 'c3' })));
    await assertFails(ask('ana', order({ peso: 78 })));
    await assertFails(ask('ana', order({ order: 'x'.repeat(12_001) })));
    await assertFails(ask('ana', order({ order: { mode: 'montar' } })));
    await assertFails(ask('ana', order(), 'bia'));
    await assertFails(ask('bia', order()));
    await ready({ until: Timestamp.fromMillis(Date.now() - 1000) });
    await assertFails(ask('ana', order()));
  });
  test('o pedido, a resposta e a conta são da pessoa e do servidor da IA', async () => {
    await ready();
    await ask('ana', order());
    await assertSucceeds(getDocs(collection(db('vps'), 'dietAsks')));
    await assertFails(getDocs(collection(db('ana'), 'dietAsks')));
    await assertFails(getDoc(doc(db('bia'), 'dietAsks/ana')));
    const answer = { id: 'd1', answer: '{"meals":[]}', fail: '', at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('vps'), 'dietAnswers/ana'), answer));
    await assertFails(setDoc(doc(db('ana'), 'dietAnswers/ana'), answer));
    await assertFails(getDoc(doc(db('bia'), 'dietAnswers/ana')));
    await assertSucceeds(getDoc(doc(db('ana'), 'dietAnswers/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'dietAnswers/ana')));
    await assertSucceeds(deleteDoc(doc(db('vps'), 'dietAsks/ana')));
    const use = { month: '2027-01', used: 1, changed: 2, limit: 4, at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(db('vps'), 'dietUse/ana'), use));
    await assertSucceeds(getDoc(doc(db('ana'), 'dietUse/ana')));
    await assertFails(getDoc(doc(db('bia'), 'dietUse/ana')));
    await assertFails(setDoc(doc(db('ana'), 'dietUse/ana'), { ...use, used: 0 }));
    await assertFails(deleteDoc(doc(db('ana'), 'dietUse/ana')));
    await seed((s) => deleteDoc(doc(s, 'users/ana')));
    await assertSucceeds(deleteDoc(doc(db('ana'), 'dietUse/ana')));
  });
});
