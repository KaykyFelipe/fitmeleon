import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { CONTACT, LEGAL_DATE, type LegalDocument } from '@/legal/documents';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** O parágrafo, com o e-mail de contato aberto para tocar: ele abre o app de e-mail do celular. */
function Paragraph({ text }: { text: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.text}>
      {text.split(CONTACT).map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <Text style={styles.mail} onPress={() => void Linking.openURL(`mailto:${CONTACT}`).catch(() => {})} accessibilityRole="link">
              {CONTACT}
            </Text>
          )}
          {part}
        </Fragment>
      ))}
    </Text>
  );
}

/** Tela de leitura dos Termos de Uso, da Política de Privacidade e dos créditos. */
export function LegalScreen({ document }: { document: LegalDocument }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Pressable
        style={styles.back}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityRole="button"
        accessibilityLabel="Voltar">
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
      </Pressable>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.title} accessibilityRole="header">
          {document.title}
        </Text>
        {!document.final && <Text style={styles.text}>Versão de teste, de {LEGAL_DATE}. O texto ainda vai passar por revisão jurídica.</Text>}
        <Text style={styles.text}>{document.intro}</Text>
        {document.sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">
              {section.title}
            </Text>
            {section.paragraphs.map((paragraph) => (
              <Paragraph key={paragraph} text={paragraph} />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  title: { fontFamily: fonts.title, fontSize: 26, color: colors.text },
  section: { gap: 8, marginTop: 12 },
  heading: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.textSecondary },
  mail: { fontFamily: fonts.bodySemiBold, color: colors.text, textDecorationLine: 'underline' },
}));
