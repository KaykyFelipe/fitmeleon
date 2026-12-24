import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { AccountForm } from '@/components/account-form';
import { askNotifications, canNotify } from '@/lib/notifications';
import { useDraft } from '@/onboarding/draft';
import { firstName, type HealthGroup } from '@/onboarding/flow';
import { HEALTH_GROUPS, MODALITY_OPTIONS } from '@/onboarding/options';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { Chameleon } from '../chameleon';
import { WriteOn } from '../handwriting';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function NotificationsStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, next, color } = useStep();
  const [asking, setAsking] = useState(false);
  const allow = async () => {
    if (asking) return;
    setAsking(true);
    // Negar no sistema não trava o caminho.
    const granted = await askNotifications().catch(() => false);
    setAsking(false);
    next({ notifications: canNotify ? granted : true });
  };
  return (
    <Step
      eyebrow="Prometo não encher"
      title="Posso te lembrar de treinar?"
      cta="Pode lembrar"
      onCta={allow}
      skip={{ label: 'Agora não', onPress: () => next({ notifications: false }) }}>
      <View style={styles.phone}>
        <Text style={styles.clock}>18:30</Text>
        <Reveal delay={600} pop>
          <View style={styles.push}>
            <View style={[styles.pushIcon, { backgroundColor: colors.background }]}>
              <Chameleon size={26} color={color} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.pushTitle}>Fitmeleon</Text>
              <Text style={styles.pushText}>{firstName(answers.name)}, hoje é dia de treino. Bora manter a chama?</Text>
            </View>
          </View>
        </Reveal>
      </View>
      {!canNotify && (
        <Reveal index={3}>
          <Text style={styles.small}>No navegador, só guardo sua resposta. Os avisos chegam pelo app no celular.</Text>
        </Reveal>
      )}
    </Step>
  );
}

const HUB = 164;
const ORBIT = 62;
const NODE = 38;

/** Camaleão no centro, ligado a cada tipo de dado. A linha só acende quando a chave está ligada. */
function HealthHub({ groups, color }: { groups: Record<HealthGroup, boolean>; color: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const nodes = HEALTH_GROUPS.map((g, i) => {
    const angle = (i / HEALTH_GROUPS.length) * Math.PI * 2 - Math.PI / 2;
    return { ...g, x: HUB / 2 + Math.cos(angle) * ORBIT, y: HUB / 2 + Math.sin(angle) * ORBIT, on: groups[g.value] };
  });
  return (
    <View style={styles.hub} aria-hidden>
      <Svg width={HUB} height={HUB} style={StyleSheet.absoluteFill}>
        {nodes.map((n) => (
          <Line key={n.value} x1={HUB / 2} y1={HUB / 2} x2={n.x} y2={n.y} stroke={n.on ? color : colors.cardBorder} strokeWidth={2} strokeDasharray={n.on ? undefined : '3 6'} />
        ))}
      </Svg>
      <View style={styles.hubCenter}>
        <Chameleon size={40} color={color} />
      </View>
      {nodes.map((n, i) => (
        <Reveal key={n.value} index={i + 4} pop style={[styles.node, { left: n.x - NODE / 2, top: n.y - NODE / 2 }]}>
          <View style={[styles.nodeCircle, { borderColor: n.on ? color : colors.cardBorder }]}>
            <MaterialCommunityIcons name={n.icon} size={18} color={n.on ? color : colors.textSecondary} />
          </View>
        </Reveal>
      ))}
    </View>
  );
}

function Toggle({ label, on, color, onPress }: { label: string; on: boolean; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={styles.toggleRow} onPress={onPress} accessibilityRole="switch" aria-checked={on} accessibilityLabel={label}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Animated.View style={[styles.toggle, { backgroundColor: on ? color : colors.cardBorder, transitionProperty: 'backgroundColor', transitionDuration: 200 }]}>
        <Animated.View style={[styles.knob, { transform: [{ translateX: on ? 20 : 0 }], transitionProperty: 'transform', transitionDuration: 200 }]} />
      </Animated.View>
    </Pressable>
  );
}

export function HealthStep() {
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const groups = answers.healthGroups;
  const any = Object.values(groups).some(Boolean);
  return (
    <Step
      eyebrow="Só leitura. Nada é publicado sozinho."
      title="Conectar o Apple Saúde ou o Health Connect?"
      cta={any ? 'Autorizo o que está ligado' : 'Continuar sem conectar'}
      onCta={() => next({ healthOptIn: any })}
      skip={{ label: 'Agora não', onPress: () => next({ healthOptIn: false }) }}>
      <Reveal index={2}>
        <HealthHub groups={groups} color={color} />
      </Reveal>
      <Reveal index={3}>
        <View style={styles.toggles}>
          {HEALTH_GROUPS.map((g) => (
            <Toggle key={g.value} label={g.label} on={groups[g.value]} color={color} onPress={() => set({ healthGroups: { ...groups, [g.value]: !groups[g.value] } })} />
          ))}
        </View>
      </Reveal>
      <Reveal index={4}>
        <Text style={styles.small}>
          O celular ainda confirma com você depois de criar a conta. Dá para desligar quando quiser.
        </Text>
      </Reveal>
    </Step>
  );
}

export function AccountStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { answers, color } = useStep();
  const { finish } = useDraft();
  const mine = MODALITY_OPTIONS.filter((m) => answers.modalities.includes(m.value));
  return (
    <Step eyebrow={`Tudo pronto, ${firstName(answers.name)}`} title="Agora é só criar sua conta">
      <Reveal index={2} pop style={styles.center}>
        <Chameleon size={92} color={color} look={{ x: 0, y: 0.8 }} />
        <View style={styles.dots}>
          {mine.map((m) => (
            <View key={m.value} style={[styles.dot, { backgroundColor: modalities[m.value].color }]} />
          ))}
        </View>
      </Reveal>
      <WriteOn text="suas respostas vão junto" size={22} color={colors.textSecondary} delay={700} />
      <AccountForm mode="criar" color={color} onSubmit={finish} />
      <Text style={styles.small}>Na próxima tela você lê e aceita os Termos de Uso e a Política de Privacidade.</Text>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  center: { alignItems: 'center', gap: 12 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary, textAlign: 'center' },
  phone: {
    alignSelf: 'center', width: '100%', maxWidth: 340, height: 230, padding: 14, paddingTop: 26, gap: 24, borderTopLeftRadius: 40, borderTopRightRadius: 40,
    borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.cardBorder,
  },
  clock: { fontFamily: fonts.title, fontSize: 46, color: colors.text, textAlign: 'center' },
  push: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 20, backgroundColor: colors.divider },
  pushIcon: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  pushTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  pushText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.text },
  hub: { width: HUB, height: HUB, alignSelf: 'center' },
  hubCenter: {
    position: 'absolute', left: HUB / 2 - 28, top: HUB / 2 - 28, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.background,
  },
  node: { position: 'absolute' },
  nodeCircle: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  toggles: { borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card, paddingHorizontal: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH },
  toggleLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 4 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
