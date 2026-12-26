import { Text, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { fonts, themed } from '@/theme';

/** Por que esta instalação não lê o Apple Saúde. `counts`: o contador do iPhone serve no lugar. */
export const noAccessText = (counts: boolean) => [
  'Este app foi instalado com uma conta grátis da Apple, que não dá acesso ao Apple Saúde. Só a versão assinada com a conta paga de desenvolvedor consegue conectar.',
  ...(counts ? ['Enquanto isso, use o contador do iPhone.'] : []),
];

export function NoAccess({ counts, onClose }: { counts: boolean; onClose: () => void }) {
  const styles = useStyles();
  return (
    <Sheet visible title="Por que o Apple Saúde não abre?" onClose={onClose}>
      <View style={styles.words}>
        {noAccessText(counts).map((text) => (
          <Text key={text} style={styles.text}>
            {text}
          </Text>
        ))}
      </View>
      <Cta label="Entendi" onPress={onClose} />
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  words: { gap: 10 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.soft },
}));
