import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import type { Visibility } from './post';

/** Quem pode ver os posts, como a pessoa escolheu da última vez. Fica no aparelho. */
const key = (uid: string | undefined) => `fitmeleon.quem-ve.${uid ?? 'aparelho'}`;

/** `undefined` enquanto lê; `null` para quem nunca escolheu. */
export function useAudience(uid: string | undefined): Visibility | null | undefined {
  const [found, setFound] = useState<{ uid: string | undefined; value: Visibility | null }>();
  useEffect(() => {
    let alive = true;
    const show = (value: string | null) => alive && setFound({ uid, value: value === 'public' || value === 'followers' ? value : null });
    AsyncStorage.getItem(key(uid)).then(show, () => show(null));
    return () => {
      alive = false;
    };
  }, [uid]);
  return found && found.uid === uid ? found.value : undefined;
}

export const rememberAudience = (uid: string | undefined, value: Visibility) => AsyncStorage.setItem(key(uid), value).catch(() => {});
