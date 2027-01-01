import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { AppState, Linking } from 'react-native';

import { notify } from '@/components/toast';
import { firebase } from '@/lib/firebase';
import { askNotifications, canNotify, permission, type Permission } from '@/lib/notifications';
import { isDemo } from '@/profile/demo';
import type { Kind, Wanted } from './plan';

/** O que a pessoa quer receber. Fica no celular: cada aparelho tem a sua escolha, como a permissão do sistema. */
const keyOf = (uid: string) => `fitmeleon.avisos.${uid}`;

type State = { uid: string | null; /** `null` enquanto não se sabe. */ wanted: Wanted | null; permission: Permission | null };
let state: State = { uid: null, wanted: null, permission: null };
const listeners = new Set<() => void>();
const change = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export async function readWanted(uid: string): Promise<Wanted | null> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(keyOf(uid))) ?? 'null') as Partial<Wanted> | null;
    return saved && { follows: saved.follows === true, meals: saved.meals === true, water: saved.water === true };
  } catch {
    return null;
  }
}
function save(uid: string, wanted: Wanted) {
  change({ uid, wanted });
  AsyncStorage.setItem(keyOf(uid), JSON.stringify(wanted)).catch(() => {});
}

const look = () => void permission().then((now) => change({ permission: now }), () => {});

/** Liga com a conta. Sem escolha neste celular, vale a resposta do cadastro. Roda uma vez só, na raiz do app. */
export function useNoticePrefs(uid: string | undefined) {
  useEffect(() => {
    if (!uid || !canNotify || isDemo()) return;
    let stop = () => {};
    let alive = true;
    change({ uid, wanted: null });
    look();
    void readWanted(uid).then((saved) => {
      if (!alive) return;
      if (saved) return change({ wanted: saved });
      // Ao vivo, e não uma leitura: logo depois do cadastro, a resposta ainda está a caminho do banco.
      stop = onSnapshot(
        doc(firebase().db, 'users', uid, 'private', 'onboarding'),
        (snap) => {
          if (!snap.exists() || state.wanted) return;
          const yes = snap.data().notifications === true;
          save(uid, { follows: yes, meals: yes, water: yes });
          // Conta que já existia em um celular novo: ela já disse que quer, falta a permissão deste aparelho.
          if (yes) void permission().then((now) => now === 'ask' && askNotifications().then(look), () => {});
        },
        () => {},
      );
    });
    // A permissão pode ter mudado nos ajustes do celular.
    const back = AppState.addEventListener('change', (s) => s === 'active' && look());
    return () => {
      alive = false;
      stop();
      back.remove();
    };
  }, [uid]);
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** O que vale agora neste celular: a escolha e a permissão juntas. `null` enquanto não se sabe. */
export function useWanted(uid: string | undefined): { wanted: Wanted | null; set: (kind: Kind, on: boolean) => Promise<void> } {
  const now = useSyncExternalStore(listen, () => state, () => state);
  const known = now.uid === uid && now.wanted && now.permission ? now : null;
  const allowed = known?.permission === 'granted';
  const set = useCallback(
    async (kind: Kind, on: boolean) => {
      if (!uid || state.uid !== uid || !state.wanted) return;
      if (on && state.permission !== 'granted') {
        if (state.permission === 'denied') {
          notify('Ligue as notificações nos ajustes do celular');
          return void Linking.openSettings().catch(() => {});
        }
        if (!(await askNotifications().catch(() => false))) return look();
        change({ permission: 'granted' });
        // Sem a permissão, as três apareciam desligadas: só a tocada liga.
        return save(uid, { follows: false, meals: false, water: false, [kind]: true });
      }
      save(uid, { ...state.wanted, [kind]: on });
    },
    [uid],
  );
  const wanted = known && (allowed ? known.wanted : NOTHING);
  return { wanted, set };
}
const NOTHING: Wanted = { follows: false, meals: false, water: false };
