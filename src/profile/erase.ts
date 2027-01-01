import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, type User } from 'firebase/auth';
import {
  collection, collectionGroup, deleteDoc, doc, getDoc, getDocsFromServer, increment, query, where, writeBatch,
  type DocumentReference, type Query, type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { deleteObject, listAll, ref, type StorageReference } from 'firebase/storage';

import { deletePost, removeComment, toPost } from '@/feed/data';
import { deleteFace } from '@/feed/photos';
import { codeOf } from '@/lib/account';
import { firebase } from '@/lib/firebase';
import { notPublished, text } from './data';
import { cardDoc, nameDoc } from './edit';
import { silenceRanking } from './ranking';

/**
 * Excluir a conta. Sem servidor, é o app quem apaga, com a pessoa ainda conectada: primeiro o que está espalhado nos posts, depois
 * a área privada, o perfil com o @, os consentimentos e, por último, a conta. Tudo pode ser repetido: se a internet cair no meio,
 * tentar de novo continua de onde parou.
 */

const PRIVATE = ['meals', 'diary', 'plans', 'weights', 'healthConnections', 'private'] as const;
const BATCH = 400;
/** Sem internet, o padrão do Storage é insistir por dois minutos. */
const RETRY_MS = 25_000;
/** A preferência de claro ou escuro é do aparelho, e não da conta. */
const KEEP_HERE = ['fitmeleon.aparencia'];

const read = async (wanted: Query) => (await getDocsFromServer(wanted)).docs;

async function removeAll(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += BATCH) {
    const batch = writeBatch(firebase().db);
    refs.slice(i, i + BATCH).forEach((r) => batch.delete(r));
    await batch.commit();
  }
}

/** Curtida em post ou comentário de outra pessoa: sai junto com o número. Se o post já não existe, sai só ela. */
async function unlike(like: QueryDocumentSnapshot) {
  const target = like.ref.parent.parent;
  if (!target) return;
  const batch = writeBatch(firebase().db);
  batch.delete(like.ref);
  batch.update(target, { likeCount: increment(-1) });
  await batch.commit().catch(() => deleteDoc(like.ref));
}

async function uncomment(comment: QueryDocumentSnapshot) {
  const post = comment.ref.parent.parent;
  if (!post) return;
  // Já saiu junto com outro comentário ou com o post.
  await removeComment(post.id, { id: comment.id, parentId: text(comment.data().parentId) || null }).catch(async () => {
    if ((await getDoc(post).catch(() => null))?.exists() === false) await deleteDoc(comment.ref);
    else throw new Error('comentário não saiu');
  });
}

/** Fotos do perfil e dos posts, também as que sobraram de um post que não chegou a sair. */
async function removeFiles(folder: StorageReference): Promise<void> {
  const { items, prefixes } = await listAll(folder);
  await Promise.all([...items.map((f) => deleteObject(f)), ...prefixes.map(removeFiles)]);
}

async function removePhotos(uid: string) {
  const { storage } = firebase();
  storage.maxOperationRetryTime = RETRY_MS;
  try {
    await Promise.all(['avatar', 'posts'].map((folder) => removeFiles(ref(storage, `users/${uid}/${folder}`))));
  } catch (e) {
    // Sem internet, a pessoa tenta de novo. Projeto sem Storage ou com as regras antigas não lista: as fotos dos posts já saíram com eles.
    if (codeOf(e) === 'storage/retry-limit-exceeded') throw e;
    await deleteFace(uid);
  }
}

async function removeData(uid: string) {
  const { db } = firebase();
  const mine = (name: string) => collection(db, 'users', uid, name);
  const comments = query(collectionGroup(db, 'comments'), where('authorId', '==', uid));
  const likes = query(collectionGroup(db, 'likes'), where('by', '==', uid));
  // Estas duas dependem das regras e dos índices novos. Perguntando antes, uma recusa não deixa a conta pela metade.
  await Promise.all([read(comments), read(likes)]);

  for (const found of await read(query(collection(db, 'posts'), where('authorId', '==', uid)))) {
    const post = toPost(found);
    await (post ? deletePost(uid, post) : deleteDoc(found.ref));
  }
  // Um de cada vez: dois comentários do mesmo post disputariam o mesmo contador.
  for (const found of await read(comments)) await uncomment(found);
  for (const found of await read(likes)) await unlike(found);

  const [following, followers, blocks] = await Promise.all([
    read(query(collection(db, 'follows'), where('followerId', '==', uid))),
    read(query(collection(db, 'follows'), where('followeeId', '==', uid))),
    read(query(collection(db, 'blocks'), where('blockerId', '==', uid))),
  ]);
  await removeAll([...following, ...followers, ...blocks].map((d) => d.ref));

  const activities = await read(mine('activities'));
  await removeAll(activities.flatMap((a) => [doc(a.ref, 'route', 'full'), a.ref]));
  // As fotos saem antes do perfil: falhando aqui, a pessoa ainda tem uma conta inteira para tentar de novo.
  await removePhotos(uid);
  const inside = await Promise.all(PRIVATE.map((name) => read(mine(name))));
  await removeAll(inside.flat().map((d) => d.ref));

  // Sem as regras novas, a marca de uso também não existe: a recusa não pode travar a exclusão.
  await deleteDoc(doc(db, 'usage', uid)).catch((e) => {
    if (!notPublished(e)) throw e;
  });
  for (const waiting of [['plates', 'plateAnswers'], ['dietAsks', 'dietAnswers']])
    await removeAll(waiting.map((name) => doc(db, name, uid))).catch((e) => {
      if (!notPublished(e)) throw e;
    });
  const me = doc(db, 'users', uid);
  const username = text((await getDoc(me)).data()?.username);
  // O cartão do site sai antes do @, que diz de quem ele é.
  if (username)
    await deleteDoc(cardDoc(username)).catch((e) => {
      if (!notPublished(e)) throw e;
    });
  await removeAll([doc(db, 'ranking', uid), ...(username ? [nameDoc(username)] : []), me]);
  // A conta de fotos e de dietas do mês e o plano só saem depois do perfil: com a conta em uso, a pessoa não mexe neles.
  for (const last of ['plateUse', 'dietUse', 'subscriptions'])
    await deleteDoc(doc(db, last, uid)).catch((e) => {
      if (!notPublished(e)) throw e;
    });
  await removeAll((await read(mine('consents'))).map((d) => d.ref));
}

async function forgetHere() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('fitmeleon.') && !KEEP_HERE.includes(k)));
}

/** Quem chama já confirmou que é a dona da conta: o Firebase só exclui uma conta logo depois disso. */
export async function eraseAccount(user: User) {
  // O Ranking se atualiza sozinho a cada treino: sem isto, ele voltaria enquanto os treinos saem.
  const speak = silenceRanking(user.uid);
  try {
    await removeData(user.uid);
    await deleteUser(user);
  } catch (e) {
    speak();
    throw e;
  }
  await forgetHere().catch(() => {});
}
