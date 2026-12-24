import { StyleSheet, Text, View } from 'react-native';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { openBatterySettings } from '@/lib/gps-recorder';

type Props = { visible: boolean; color: string; onClose: () => void; onStart?: () => void };

/** Como a gravação segue com a tela apagada. No Android, algumas marcas desligam o app para poupar bateria, e só a pessoa libera. */
export function BatterySheet({ visible, color, onClose, onStart }: Props) {
  const card = useCard();
  return (
    <Sheet visible={visible} onClose={onClose} title="Com a tela apagada">
      <Text style={[card.text, styles.text]}>
        Bloqueie o celular e vá: o GPS segue gravando, sem gastar internet. Só não feche o Fitmeleon na lista de apps abertos.
      </Text>
      {openBatterySettings ? (
        <>
          <Text style={[card.text, styles.text]}>
            Alguns celulares desligam apps para poupar bateria, e a gravação para no meio. Samsung, Xiaomi, Motorola e outras marcas têm essa opção. Para evitar, abra os ajustes de
            bateria, procure Fitmeleon e escolha &quot;Não otimizar&quot; ou &quot;Sem restrições&quot;.
          </Text>
          <View style={styles.actions}>
            <Cta label="Abrir ajustes de bateria" onPress={openBatterySettings} color={color} />
            {onStart ? <TextButton label="Começar assim mesmo" onPress={onStart} /> : <TextButton label="Fechar" onPress={onClose} />}
          </View>
        </>
      ) : (
        <Text style={[card.text, styles.text]}>Enquanto grava, o iPhone mostra um sinal azul no alto da tela. Tocar nele volta para o app.</Text>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 15, lineHeight: 22 }, actions: { gap: 4 } });
