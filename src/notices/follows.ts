import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, limit, onSnapshot, orderBy, query, where, type DocumentData } from 'firebase/firestore';
import * as lite from 'firebase/firestore/lite';

import { firebase } from '@/lib/firebase';
import { permission, showNow } from '@/lib/notifications';
import { followNotices, newcomers, type Came, type Told } from './plan';
import { readWanted } from './prefs';

/** Avisa de quem começou a seguir ou pediu. Sem servidor, é o próprio celular quem olha: na hora com o app aberto, de tempos em tempos com ele fechado. */
const LAST = 20;
const ALL = 100;
const keyOf = (uid: string) => `fitmeleon.avisos.vistos.${uid}`;

const toCame = (d: DocumentData): Came => ({ id: String(d.followerId), at: Number(d.createdAt?.toMillis?.() ?? 0), pending: d.status !== 'accepted' });

const readTold = async (uid: string): Promise<Told | null> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(keyOf(uid))) ?? 'null') as Told | null;
  } catch {
    return null;
  }
};

let turn: Promise<void> = Promise.resolve();
/** Um de cada vez: duas leituras juntas avisariam a mesma pessoa duas vezes. */
function tell(uid: string, list: Came[]): Promise<void> {
  const next = turn.then(async () => {
    const before = await readTold(uid);
    const { fresh, told } = newcomers(list, before);
    if (before && fresh.length === 0 && told.until === before.until) return;
    // Guarda antes de mostrar: se o sistema fechar o app no meio, perde um aviso em vez de repetir.
    await AsyncStorage.setItem(keyOf(uid), JSON.stringify(told));
    if (fresh.length === 0 || !(await readWanted(uid))?.follows || (await permission()) !== 'granted') return;
    const { lite: db } = firebase();
    const names = new Map(await Promise.all(fresh.slice(-3).map(async (f) => [f.id, String((await lite.getDoc(lite.doc(db, 'users', f.id)).catch(() => null))?.data()?.name ?? '')] as const)));
    for (const notice of followNotices(fresh, (id) => names.get(id) ?? '')) await showNow(notice);
  });
  turn = next.catch(() => {});
  return turn;
}

/** Com o app aberto. */
export function watchNewFollowers(uid: string): () => void {
  const mine = query(collection(firebase().db, 'follows'), where('followeeId', '==', uid));
  // A cópia do aparelho pode estar vazia, e aí todo mundo pareceria novo: só vale o que veio do banco.
  const listen = (ordered: boolean): (() => void) =>
    onSnapshot(
      ordered ? query(mine, orderBy('createdAt', 'desc'), limit(LAST)) : query(mine, limit(ALL)),
      (snap) => void (!snap.metadata.fromCache && tell(uid, snap.docs.map((d) => toCame(d.data())))),
      // Enquanto o índice novo não está no banco, vai pelo caminho antigo.
      () => {
        if (ordered && !over) stop = listen(false);
      },
    );
  let over = false;
  let stop = listen(true);
  return () => {
    over = true;
    stop();
  };
}

/** Com o app fechado: uma leitura só, sem conexão aberta. */
export async function checkFollowers(): Promise<void> {
  const { auth, lite: db } = firebase();
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid || !(await readWanted(uid))?.follows) return;
  const mine = lite.query(lite.collection(db, 'follows'), lite.where('followeeId', '==', uid));
  const found = await lite.getDocs(lite.query(mine, lite.orderBy('createdAt', 'desc'), lite.limit(LAST))).catch(() => lite.getDocs(lite.query(mine, lite.limit(ALL))));
  await tell(uid, found.docs.map((d) => toCame(d.data())));
}
