import { deleteField, doc, getDocFromServer, updateDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { firebase } from '@/lib/firebase';
import { isDemo } from './demo';
import { followFace } from './faces';

/** Quem volta para o app antes disso não pergunta de novo. */
const AGAIN_MS = 60_000;

/** Quem entrou na lista de donos ganha o selo dourado, e quem saiu perde. As regras só aceitam o que a lista diz. */
async function matchOwner(uid: string) {
  const { db } = firebase();
  const mine = doc(db, 'users', uid);
  const [listed, me] = await Promise.all([getDocFromServer(doc(db, 'owners', uid)), getDocFromServer(mine)]);
  if (!me.exists() || listed.exists() === (me.data().owner === true)) return;
  await updateDoc(mine, { owner: listed.exists() ? true : deleteField() });
}

/** Com a conta aberta: o selo de dono é conferido ao abrir o app e ao voltar para ele, e o próprio perfil chega na hora a todas as telas. */
export function useAccountSync(uid: string | undefined) {
  useEffect(() => {
    if (!uid || isDemo()) return;
    let last = 0;
    const check = () => {
      if (Date.now() - last < AGAIN_MS) return;
      last = Date.now();
      // Sem internet ou sem as regras novas, tenta de novo na próxima volta.
      matchOwner(uid).catch(() => (last = 0));
    };
    check();
    const stop = followFace(uid);
    const back = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => {
      stop();
      back.remove();
    };
  }, [uid]);
}
