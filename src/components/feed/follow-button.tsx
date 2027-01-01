import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';

import { Dialog, DialogOption } from '@/components/dialog';
import { Tap } from '@/components/tap';
import { useFollow, type FollowState } from '@/feed/follows';
import { fonts, MIN_TOUCH, THEMES, useTheme } from '@/theme';

const LABEL: Record<FollowState, string> = { none: 'Seguir', pending: 'Pedido enviado', accepted: 'Seguindo' };
const SAY: Record<FollowState, string> = { none: 'Seguir', pending: 'Cancelar o pedido para seguir', accepted: 'Deixar de seguir' };

/** Seguir, deixar de seguir e, em conta privada, pedir. Não aparece para a própria pessoa. */
export function FollowButton({ id, name, uid, dark = false, small = false, wide = false, big = false, back = false }: { id: string; name: string; uid: string | undefined; /** Sobre o preto da foto aberta. */ dark?: boolean; /** Ao lado de quem postou. */ small?: boolean; /** Ocupa a largura do cartão da pessoa. */ wide?: boolean; /** No perfil da pessoa: da altura dos outros botões, dividindo a linha com eles. */ big?: boolean; /** A pessoa já segue quem está vendo. */ back?: boolean }) {
  const theme = useTheme();
  const { colors } = dark ? THEMES.dark : theme;
  const follow = useFollow({ id, name }, uid);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  if (!follow) return null;
  const { state, warning, press } = follow;
  const on = state !== 'none';
  const following = state === 'accepted';
  const again = back && state === 'none';
  const go = () => {
    setBusy(true);
    void press().finally(() => setBusy(false));
  };
  const title = `Deixar de seguir ${name}?`;
  const tap = () => {
    if (!following) return go();
    // Sobre a foto aberta já há uma janela, e o iPhone não abre a nossa por cima dela: pergunta a do sistema.
    if (dark && Platform.OS !== 'web') return Alert.alert(title, warning, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Deixar de seguir', style: 'destructive', onPress: go }]);
    setAsking(true);
  };
  const button = (
    <Tap
      hitSlop={small ? 9 : 7}
      disabled={busy}
      onPress={tap}
      accessibilityLabel={`${again ? 'Seguir de volta' : SAY[state]} ${name}`}
      accessibilityState={{ selected: on, busy }}>
      <View style={[styles.button, small && styles.small, wide && styles.wide, big && styles.big, following ? { borderColor: colors.action, backgroundColor: `${colors.action}1f` } : on ? { borderColor: colors.cardBorder } : { borderColor: colors.text, backgroundColor: colors.text }]}>
        {following && <MaterialCommunityIcons name="check" size={small ? 14 : 16} color={colors.action} />}
        <Text style={[styles.text, small && styles.smallText, { color: following ? colors.action : on ? colors.text : colors.background }]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit={wide}>
          {again ? 'Seguir de volta' : LABEL[state]}
        </Text>
      </View>
    </Tap>
  );
  return (
    <>
      {big ? <View style={styles.fill}>{button}</View> : button}
      {asking && (
        <Dialog title={title} text={warning} onClose={() => setAsking(false)}>
          <DialogOption
            label="Deixar de seguir"
            danger
            onPress={() => {
              setAsking(false);
              go();
            }}
          />
          <DialogOption label="Cancelar" onPress={() => setAsking(false)} />
        </Dialog>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', gap: 4, height: 32, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  small: { height: 28, paddingHorizontal: 13, borderRadius: 14 },
  wide: { paddingHorizontal: 6 },
  big: { height: MIN_TOUCH, borderRadius: 12 },
  fill: { flex: 1 },
  smallText: { fontSize: 13 },
});
