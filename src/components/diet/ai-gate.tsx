import { useState, type ReactNode } from 'react';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { notify } from '@/components/toast';
import { afterWindow } from '@/lib/leave';
import { grantAi, usePermit } from '@/nutrition/permit';

/** Antes do primeiro envio à IA, a pessoa vê o que vai e autoriza. Depois disso, `run` só executa. Quem usa precisa desenhar `dialog`. */
export function useAiGate(uid: string | undefined, color?: string): { run: (then: () => void) => void; dialog: ReactNode } {
  const permit = usePermit(uid);
  const [then, setThen] = useState<{ run: () => void } | null>(null);
  const [busy, setBusy] = useState(false);
  const allow = () => {
    if (!then) return;
    setBusy(true);
    grantAi(uid)
      .then(
        () => {
          setThen(null);
          afterWindow(then.run);
        },
        () => notify('Não deu para salvar. Confira a internet.', { bad: true }),
      )
      .finally(() => setBusy(false));
  };
  return {
    run: (next) => (permit ? next() : permit === undefined ? notify('Não deu para carregar. Confira a internet.', { bad: true }) : setThen({ run: next })),
    dialog: then && (
      <Dialog
        title="Usar inteligência artificial?" onClose={busy ? undefined : () => setThen(null)}
        text="Para montar sua dieta e analisar suas fotos, o app envia a um provedor de inteligência artificial: a foto do prato, suas metas e refeições, o que você não come e o que você escrever. Seu nome não vai. Dá para desligar em Configurações.">
        <Cta label="Autorizar" color={color} busy={busy} onPress={allow} />
        <DialogOption label="Agora não" onPress={() => !busy && setThen(null)} />
      </Dialog>
    ),
  };
}
