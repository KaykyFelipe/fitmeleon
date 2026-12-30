import { getDocFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { nameDoc } from './edit';
import { cleanUsername, usernameIdeas, usernameProblem } from './username';

/** Espera a pessoa parar de digitar. */
const PAUSE_MS = 350;
const TIMEOUT_MS = 6_000;
const IDEAS = 3;

type Answer = 'free' | 'taken' | 'unknown';
/** `same`: é o que a pessoa já usa. `unknown`: não deu para perguntar; quem decide é a gravação. */
export type NameCheck = { state: Answer | 'checking' | 'same' | 'empty' } | { state: 'bad'; why: string };

async function ask(name: string, uid: string | undefined): Promise<Answer> {
  try {
    const late = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('tempo esgotado')), TIMEOUT_MS));
    const found = await Promise.race([getDocFromServer(nameDoc(name)), late]);
    return !found.exists() || found.data().uid === uid ? 'free' : 'taken';
  } catch {
    return 'unknown';
  }
}

/** Opções livres para quem se chama assim, ou que partem do @ que a pessoa queria. */
export async function freeIdeas(fullName: string, wanted = '', uid?: string): Promise<string[]> {
  const near = wanted ? [`${wanted}_`, `${wanted}.treina`, `${wanted}${10 + (wanted.length * 37) % 90}`].map(cleanUsername) : [];
  // Primeiro uma opção parecida com a que a pessoa queria; depois, as do nome dela.
  const all = [...new Set([...near.slice(0, 1), ...usernameIdeas(fullName), ...near.slice(1)])].filter((n) => n !== wanted && !usernameProblem(n));
  const answers = await Promise.all(all.map((n) => ask(n, uid)));
  return all.filter((_, i) => answers[i] === 'free').slice(0, IDEAS);
}

/** Diz, enquanto a pessoa digita, se o @ está livre. Ocupado, traz opções que estão. */
export function useNameCheck(name: string, { own = null, uid, fullName }: { own?: string | null; uid?: string; fullName: string }): { check: NameCheck; ideas: string[] } {
  const [found, setFound] = useState<{ name: string; answer: Answer; ideas: string[] } | null>(null);
  const why = name ? usernameProblem(name) : null;
  const wanted = name && !why && name !== own ? name : null;
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    const timer = setTimeout(async () => {
      const answer = await ask(wanted, uid);
      if (!alive) return;
      setFound({ name: wanted, answer, ideas: [] });
      if (answer !== 'taken') return;
      const ideas = await freeIdeas(fullName, wanted, uid);
      if (alive) setFound({ name: wanted, answer, ideas });
    }, PAUSE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [fullName, uid, wanted]);
  if (!name) return { check: { state: 'empty' }, ideas: [] };
  if (name === own) return { check: { state: 'same' }, ideas: [] };
  if (why) return { check: { state: 'bad', why }, ideas: [] };
  return found && found.name === name ? { check: { state: found.answer }, ideas: found.ideas } : { check: { state: 'checking' }, ideas: [] };
}

/** Dá para seguir com este @? */
export const nameReady = ({ state }: NameCheck) => state === 'free' || state === 'same' || state === 'unknown';
