import { StyleSheet, Text, View } from 'react-native';

import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { colors, fonts } from '@/theme';

/** Destino do botão de escrever. O menu com os seis tipos de post e a publicação chegam com o feed, na etapa 3. */
export default function NovoPostScreen() {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Novo post" fallback="/" />
      <View style={styles.content}>
        <View style={card.box}>
          <Text style={styles.title}>Os posts chegam junto com o feed</Text>
          <Text style={card.text}>Aqui você vai publicar refeição, treino, corrida, crossfit, treino em casa e progresso. Por enquanto, nada é publicado.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
});
