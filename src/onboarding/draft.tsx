import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { EMPTY_ANSWERS, FIRST_STEP, restore, type Answers, type StepId } from './flow';

const KEY = 'fitmeleon.onboarding';

type Draft = {
  answers: Answers;
  /** Onde a pessoa parou, para continuar dali se o app fechar. */
  step: StepId;
  /** Chegou ao fim: pode ser salvo na conta que entrar. */ finished: boolean;
  /** Conta criada com este rascunho. Se salvar falhar, só ela recebe as respostas depois. */
  owner: string | null;
};
const EMPTY: Draft = { answers: EMPTY_ANSWERS, step: FIRST_STEP, finished: false, owner: null };

type DraftState = Draft & {
  loaded: boolean;
  update: (patch: Partial<Answers>) => void;
  goTo: (step: StepId) => void;
  finish: () => void;
  claim: (uid: string) => void;
  /** Quem entra numa conta que já existe não leva junto um rascunho sem dono. */
  unfinish: () => void;
  clear: () => void;
};

const DraftContext = createContext<DraftState | null>(null);

/** Respostas do onboarding. Ficam só neste aparelho até a pessoa criar a conta e aceitar os termos. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (!saved) return;
        const parsed = JSON.parse(saved) as Draft;
        // Quem parou na antiga tela de permissão continua na pergunta que vinha depois dela.
        const step = (parsed.step as string) === 'corpo-aceite' ? 'biotipo' : (parsed.step ?? FIRST_STEP);
        setDraft({ finished: parsed.finished === true, step, owner: parsed.owner ?? null, answers: restore(parsed.answers) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const write = draft === EMPTY ? AsyncStorage.removeItem(KEY) : AsyncStorage.setItem(KEY, JSON.stringify(draft));
    write.catch(() => {});
  }, [draft, loaded]);

  const value: DraftState = {
    ...draft,
    loaded,
    update: (patch) => setDraft((d) => ({ ...d, finished: false, owner: null, answers: { ...d.answers, ...patch } })),
    goTo: (step) => setDraft((d) => ({ ...d, step })),
    finish: () => setDraft((d) => ({ ...d, finished: true, owner: null })),
    unfinish: () => setDraft((d) => (d.owner ? d : { ...d, finished: false })),
    claim: (uid) => setDraft((d) => ({ ...d, owner: uid })),
    clear: () => setDraft(EMPTY),
  };
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useDraft(): DraftState {
  const value = useContext(DraftContext);
  if (!value) throw new Error('useDraft precisa estar dentro de <DraftProvider>.');
  return value;
}
