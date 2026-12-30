import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { BackHandler } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Dialog, DialogOption } from '@/components/dialog';
import { afterWindow } from '@/lib/leave';

/** O botão de voltar do Android faz o mesmo que o da tela. O que abriu por último responde primeiro. */
export function useBack(run: () => void) {
  const back = useEffectEvent(run);
  useEffect(() => {
    const heard = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => heard.remove();
  }, []);
}

/** Sair do editor: com mudança por salvar, pergunta antes. */
export function useLeave(dirty: boolean, close: () => void): { leave: () => void; question: ReactNode } {
  const [asking, setAsking] = useState(false);
  return {
    leave: () => (dirty ? setAsking(true) : close()),
    question: asking && (
      <Dialog title="Sair sem salvar?" text="O que você mudou aqui se perde." onClose={() => setAsking(false)}>
        <Cta label="Continuar editando" onPress={() => setAsking(false)} />
        <DialogOption
          label="Sair" danger
          onPress={() => {
            setAsking(false);
            afterWindow(close);
          }}
        />
      </Dialog>
    ),
  };
}
