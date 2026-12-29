import { useState } from 'react';
import { Text } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { notify } from '@/components/toast';
import { withdrawBodyData } from '@/profile/weight-store';
import { fonts, themed } from '@/theme';

/** Retirar a autorização dos dados do corpo (LGPD): apaga tudo o que veio dela, depois de perguntar. */
export function ForgetBody({ uid, onClose }: { uid: string; onClose: () => void }) {
  const styles = useStyles();
  const [state, setState] = useState<'asking' | 'deleting' | 'error'>('asking');
  const deleting = state === 'deleting';
  const forget = async () => {
    setState('deleting');
    try {
      await withdrawBodyData(uid);
    } catch {
      return setState('error');
    }
    onClose();
    notify('Dados do corpo apagados.');
  };
  return (
    <Dialog
      title="Apagar os dados do corpo?"
      text="Silhueta, altura, metas, alergias e todos os registros de peso saem da sua conta, e o app perde a autorização para guardar esses dados. Sem o peso, ele também deixa de estimar calorias. Não dá para desfazer."
      onClose={deleting ? undefined : onClose}>
      {state === 'error' && (
        <Text style={styles.error} accessibilityRole="alert">
          Não deu para apagar tudo. Confira a internet e tente de novo.
        </Text>
      )}
      <Cta label="Manter" onPress={onClose} busy={deleting} />
      {!deleting && <DialogOption label="Retirar autorização e apagar" danger onPress={forget} />}
    </Dialog>
  );
}

const useStyles = themed(({ colors }) => ({
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.danger, textAlign: 'center' },
}));
