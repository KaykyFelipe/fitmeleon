import { getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { isFirebaseConfigured } from '@/lib/firebase';
import { decodePolyline, type Point } from '@/lib/geo';
import { demoRoute, useDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { routeDoc } from './save';

type Loaded = { key: string; segments: Point[][] };

/** Percurso inteiro de uma corrida da própria pessoa, um item por trecho. Vazio enquanto carrega, sem internet ou se a corrida não tem percurso. */
export function useRoute(uid: string | undefined, activity: Activity | undefined): Point[][] {
  const demo = useDemo();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const id = activity?.run ? activity.id : null;
  const key = `${uid}/${id}`;

  useEffect(() => {
    if (!uid || !id || demo || !isFirebaseConfigured) return;
    let alive = true;
    getDoc(routeDoc(uid, id)).then(
      (snap) => {
        const lines: unknown = snap.data()?.lines;
        const segments = Array.isArray(lines) ? lines.filter((l) => typeof l === 'string').map(decodePolyline) : [];
        if (alive) setLoaded({ key: `${uid}/${id}`, segments: segments.filter((s) => s.length > 1) });
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [demo, id, uid]);

  if (demo) return activity?.run ? [demoRoute(activity.run.distanceM)] : [];
  // O percurso de uma atividade nunca aparece em outra.
  return loaded?.key === key ? loaded.segments : [];
}
