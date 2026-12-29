import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { AccountForm } from '@/components/account-form';
import { useAuth } from '@/lib/auth';
import { askNotifications, canNotify } from '@/lib/notifications';
import { FIRST, SOURCE } from '@/lib/steps/device';
import { ask, stepSources } from '@/lib/steps/store';
import type { StepSource } from '@/lib/steps/types';
import { useDraft } from '@/onboarding/draft';
import { firstName } from '@/onboarding/flow';
import { MODALITY_OPTIONS } from '@/onboarding/options';
import { fonts, themed, useTheme } from '@/theme';
import { Chameleon } from '../chameleon';
import type { IconName } from '../controls';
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

const HUB = 230;
const ORBIT = 84;
const NODE = 44;
const NODE_W = 80;
const LABEL = 20;

const READS: { icon: IconName; label: string }[] = [
  { icon: 'shoe-print', label: 'Passos' },
  { icon: 'dumbbell', label: 'Treinos' },
  { icon: 'fire', label: 'Calorias' },
];

/** Camaleão no centro, ligado a cada dado que o app vai ler. */
function HealthHub({ reads, color }: { reads: typeof READS; color: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const nodes = reads.map((r, i) => {
    const angle = (i / reads.length) * Math.PI * 2 - Math.PI / 2;
    return { ...r, x: HUB / 2 + Math.cos(angle) * ORBIT, y: HUB / 2 + Math.sin(angle) * ORBIT };
  });
  return (
    <View style={styles.hub} aria-hidden>
      <Svg width={HUB} height={HUB} style={StyleSheet.absoluteFill}>
        {nodes.map((n) => (
          <Line key={n.label} x1={HUB / 2} y1={HUB / 2} x2={n.x} y2={n.y} stroke={color} strokeWidth={2} />
        ))}
      </Svg>
      <View style={styles.hubCenter}>
        <Chameleon size={52} color={color} />
      </View>
      {nodes.map((n, i) => (
        <Reveal key={n.label} index={i + 4} pop style={[styles.node, i === 0 ? styles.above : null, { left: n.x - NODE_W / 2, top: n.y - NODE / 2 - (i === 0 ? LABEL : 0) }]}>
          <View style={[styles.nodeCircle, { borderColor: color }]}>
            <MaterialCommunityIcons name={n.icon} size={20} color={color} />
          </View>
          <Text style={[styles.nodeLabel, { color: colors.text }]} maxFontSizeMultiplier={1.2}>
            {n.label}
          </Text>
        </Reveal>
      ))}
    </View>
  );
}

/** O botão abre direto a tela do Apple Saúde, no iPhone, ou a do Health Connect, no Android. Sem nenhum dos dois, a permissão do contador do celular. */
export function HealthStep() {
  const styles = useStyles();
  const { next, color } = useStep();
  const [source, setSource] = useState<StepSource | null>(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    let alive = true;
    void stepSources().then((can) => {
      if (alive) setSource(FIRST.find((s) => (s === 'health' ? can.health === 'available' : can.phone)) ?? FIRST[0]);
    });
    return () => {
      alive = false;
    };
  }, []);
  const phone = source === 'phone';
  const connect = async () => {
    if (asking) return;
    setAsking(true);
    // Negar no celular não trava o caminho.
    const asked = await ask(['steps', 'calories']).catch(() => null);
    setAsking(false);
    next({ health: asked && asked.parts.length > 0 ? asked : null });
  };
  return (
    <Step
      eyebrow="Só leitura"
      title={phone ? 'Posso contar seus passos?' : `Conectar o ${SOURCE}?`}
      cta={phone ? 'Pode contar' : `Conectar o ${SOURCE}`}
      onCta={connect}
      skip={{ label: 'Agora não', onPress: () => next({ health: null }) }}>
      <Reveal index={2}>
        <Text style={styles.small}>
          {phone
            ? 'O próprio celular conta, mesmo com o app fechado. Os números ficam nele, e dá para desligar quando quiser.'
            : 'Ao conectar, você autoriza o Fitmeleon a ler seus passos, seus treinos e as calorias deles para mostrar o seu dia. Os números ficam no celular, nada é publicado sozinho, e dá para desligar quando quiser.'}
        </Text>
      </Reveal>
      <Reveal index={3}>
        <HealthHub reads={phone ? READS.slice(0, 1) : READS} color={color} />
      </Reveal>
    </Step>
  );
}

export function AccountStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { answers, color } = useStep();
  const { finish } = useDraft();
  const { user } = useAuth();
  const mine = MODALITY_OPTIONS.filter((m) => answers.modalities.includes(m.value));
  /** Entrou com o Google ou a Apple antes do cadastro: a conta já existe. */
  const connected = user !== null;
  return (
    <Step
      eyebrow={`Tudo pronto, ${firstName(answers.name)}`} title={connected ? 'Sua conta está conectada' : 'Agora é só criar sua conta'}
      cta={connected ? 'Concluir' : undefined} onCta={finish}>
      <Reveal index={2} pop style={styles.center}>
        <Chameleon size={92} color={color} look={{ x: 0, y: 0.8 }} />
        <View style={styles.dots}>
          {mine.map((m) => (
            <View key={m.value} style={[styles.dot, { backgroundColor: modalities[m.value].color }]} />
          ))}
        </View>
      </Reveal>
      <WriteOn text="suas respostas vão junto" size={22} color={colors.textSecondary} delay={700} />
      {connected ? <Text style={styles.email}>{user.email}</Text> : <AccountForm mode="criar" color={color} onSubmit={finish} />}
      <Text style={styles.small}>Na próxima tela você lê e aceita os Termos de Uso e a Política de Privacidade.</Text>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  center: { alignItems: 'center', gap: 12 },
  email: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text, textAlign: 'center' },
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
    position: 'absolute', left: HUB / 2 - 36, top: HUB / 2 - 36, width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.background,
  },
  node: { position: 'absolute', width: NODE_W, alignItems: 'center', gap: 4 },
  /** O nome do dado de cima vai por cima dele, para a linha não passar no meio. */
  above: { flexDirection: 'column-reverse' },
  nodeLabel: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: LABEL - 4 },
  nodeCircle: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
