// Testes das regras do Firestore. Rode com: npm run test:rules
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';

import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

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
  username: 'x', name: 'X', bio: '', photoUrl: null, timeZone: 'America/Sao_Paulo',
  privateAccount, defaultPostVisibility: null, counts: { activities: 0, followers: 0, following: 0 },
});

const post = (authorId, visibility) => ({
  authorId, author: { username: authorId, name: authorId, photoUrl: null }, type: 'run', text: 'oi',
  place: null, visibility, attachment: null, media: [], publicRoute: null, likeCount: 0, commentCount: 0,
});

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
    await assertSucceeds(updateDoc(doc(db('ana'), 'users/ana'), { bio: 'corredora' }));
  });
  test('sem login não se lê nada', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile()));
    await assertFails(getDoc(doc(db(null), 'users/ana')));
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
  test('ninguém grava sequência nem medalhas pelo app', async () => {
    await assertFails(setDoc(doc(db('ana'), 'users/ana/stats/current'), { streakWeeks: 99 }));
    await assertFails(setDoc(doc(db('ana'), 'users/ana/medalsEarned/meia-camaleao'), { at: 1 }));
  });
  test('consentimento não pode ser apagado, só retirado', async () => {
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
    await assertFails(setDoc(doc(db('ana'), 'posts/p4'), { ...ok, publicRoute: [{ lat: 0, lng: 0 }] }));
  });
  test('o autor não muda os contadores do próprio post', async () => {
    await seed((s) => setDoc(doc(s, 'posts/p1'), post('ana', 'public')));
    await assertFails(updateDoc(doc(db('ana'), 'posts/p1'), { likeCount: 1000 }));
    await assertSucceeds(updateDoc(doc(db('ana'), 'posts/p1'), { text: 'editado' }));
  });
  test('curtir só em nome próprio e só posts visíveis', async () => {
    await seed(async (s) => {
      await setDoc(doc(s, 'posts/pub'), post('ana', 'public'));
      await setDoc(doc(s, 'posts/fol'), post('ana', 'followers'));
    });
    await assertSucceeds(setDoc(doc(db('bia'), 'posts/pub/likes/bia'), { at: 1 }));
    await assertFails(setDoc(doc(db('bia'), 'posts/pub/likes/caio'), { at: 1 }));
    await assertFails(setDoc(doc(db('bia'), 'posts/fol/likes/bia'), { at: 1 }));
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
  test('não dá para seguir em nome de outra pessoa', async () => {
    await seed((s) => setDoc(doc(s, 'users/ana'), profile(false)));
    await assertFails(setDoc(doc(db('caio'), 'follows/bia_ana'), { followerId: 'bia', followeeId: 'ana', status: 'accepted' }));
  });
});
