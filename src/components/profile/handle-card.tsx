import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Perch } from '@/components/perch';
import { Tap } from '@/components/tap';
import type { NameCheck } from '@/profile/username-check';
import { fonts, themed, useTheme } from '@/theme';

type Props = { name: string; onChange: (text: string) => void; check: NameCheck; ideas: string[] };

/**
 * O @ com o camaleão em cima: ele muda de cor com a resposta. Verde é da pessoa ou está livre; coral já tem dono; laranja ainda falta
 * alguma coisa. O texto e o ícone dizem o mesmo, para quem não separa as cores.
 */
export function HandleCard({ name, onChange, check, ideas }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { state } = check;
  const taken = state === 'taken';
  const good = state === 'free' || state === 'same';
  const color = good ? colors.action : taken ? colors.danger : state === 'checking' ? modalities.run.color : modalities.meal.color;
  const say = {
    same: null, free: 'Livre. É só salvar.', taken: 'Esse já tem dono.', checking: 'Procurando…', empty: 'Escolha o seu. É por ele que te acham aqui.',
    unknown: 'Não deu para conferir agora. A resposta vem ao salvar.', bad: check.state === 'bad' ? check.why : null,
  }[state];
  const tints = [modalities.run.color, modalities.gym.color, modalities.meal.color];
  return (
    <View style={styles.space}>
      <Perch color={color} look={taken ? { x: 0.2, y: 1 } : good ? { x: 0.3, y: -0.6 } : { x: -1, y: 0.8 }} />
      <Animated.View style={[styles.card, { borderColor: color, transitionProperty: 'borderColor', transitionDuration: 220 }]}>
        <View style={styles.line}>
          <Text style={[styles.at, { color }]} maxFontSizeMultiplier={1.2}>
            @
          </Text>
          <TextInput
            style={styles.input} value={name} onChangeText={onChange} placeholder="seu.nome" placeholderTextColor={colors.textSecondary} maxFontSizeMultiplier={1.2}
            accessibilityLabel="Nome de usuário" autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off"
          />
          {state === 'checking' ? (
            <ActivityIndicator color={color} />
          ) : (
            (good || taken) && <MaterialCommunityIcons name={good ? 'check-bold' : 'close-thick'} size={22} color={color} />
          )}
        </View>
        {say && (
          <Text style={[styles.say, (good || taken) && { color }]} accessibilityLiveRegion="polite">
            {say}
          </Text>
        )}
        {ideas.length > 0 && (
          <View style={styles.ideas}>
            <Text style={styles.label}>Estes estão livres:</Text>
            {ideas.map((idea, i) => (
              <Tap key={idea} style={[styles.idea, { borderColor: tints[i % tints.length] }]} onPress={() => onChange(idea)} accessibilityLabel={`Usar @${idea}`}>
                <Text style={styles.ideaText} numberOfLines={1}>
                  <Text style={{ color: tints[i % tints.length] }}>@</Text>
                  {idea}
                </Text>
                <MaterialCommunityIcons name="arrow-right" size={20} color={tints[i % tints.length]} />
              </Tap>
            ))}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  // Lugar do camaleão.
  space: { marginTop: 34 },
  card: { borderRadius: 26, borderCurve: 'continuous', borderWidth: 1.5, backgroundColor: colors.background, paddingHorizontal: 18, paddingVertical: 10 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  at: { fontFamily: fonts.title, fontSize: 25 },
  input: {
    flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 0, paddingHorizontal: 3, fontFamily: fonts.title, fontSize: 25, letterSpacing: -0.5, color: colors.text,
    outlineStyle: 'solid', outlineWidth: 0,
  },
  say: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 20, color: colors.textSecondary, paddingBottom: 8 },
  ideas: { gap: 8, paddingBottom: 8 },
  label: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  idea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46, paddingHorizontal: 16, borderRadius: 23, borderWidth: 1.5 },
  ideaText: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
}));
