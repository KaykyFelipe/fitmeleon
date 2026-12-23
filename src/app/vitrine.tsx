import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountUp } from '@/components/count-up';
import { DarkMural } from '@/components/feed/dark-mural';
import { Empty, Flame, Folder, GlowCard, Liquid, NeonSwitch, Ring, Sign, Stamp, Tail, Tube, Wire } from '@/components/neon';
import { modalityLabel } from '@/components/profile/modality-picker';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { Papers, PAPERS_ABOVE } from '@/components/workouts/folder-papers';
import { useMoveClock } from '@/components/workouts/move-figure';
import { StillContext, useReduceMotion } from '@/lib/motion';
import { DEMO_PLANS } from '@/profile/demo';
import { MODALITY_ORDER } from '@/profile/stats';
import { colors, fonts, MIN_TOUCH, MODALITIES, SPRING, type WorkoutModality } from '@/theme';
import { planSize } from '@/workouts/plans';

/** Desenhos de exemplo. Nas telas, o traço vem sempre de um dado da pessoa. */
const LAP = 'M40 118C18 92 34 52 70 40C104 28 128 52 164 40C206 26 262 34 272 72C282 108 246 112 236 132C224 158 180 150 150 142C112 132 64 148 40 118Z';
const DUMBBELL = 'M22 30V70M34 22V78M34 50H86M86 22V78M98 30V70';
const DROP = 'M50 6C72 38 88 54 88 78A38 38 0 0 1 12 78C12 54 28 38 50 6Z';
/** Uma cauda de 23 dias, com folgas. */
const DAYS = Array.from({ length: 23 }, (_, i) => (i % 5 === 3 || i === 9 ? null : MODALITY_ORDER[(i * 3) % 4]));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={card.title} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Option({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.option}>
      <Text style={styles.label}>{label}</Text>
      <NeonSwitch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

function FolderDemo({ modality, lit, width }: { modality: WorkoutModality; lit: boolean; width: number }) {
  const plan = DEMO_PLANS.filter((p) => p.modality === modality)[2];
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const [opened, setOpened] = useState(false);
  const open = useSharedValue(0);
  const toggle = () => {
    open.set(reduce ? (opened ? 0 : 1) : withSpring(opened ? 0 : 1, SPRING));
    setOpened(!opened);
  };
  return (
    <View style={{ paddingTop: PAPERS_ABOVE }}>
      <Tap onPress={toggle} accessibilityLabel={opened ? 'Fechar a pasta' : 'Abrir a pasta'}>
        <Folder name={plan.name} meta={planSize(plan)} modality={modality} width={width} height={250} side={0} nameSize={30} ghost={!lit} open={open}>
          <Papers plan={plan} history={[]} open={open} width={width} clock={clock} />
        </Folder>
      </Tap>
    </View>
  );
}

/** Só no desenvolvimento: todas as peças em neon, para conferir cor, brilho e movimento em um lugar só. */
export default function VitrineScreen() {
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 560) - 32;
  const [on, setOn] = useState(true);
  const [still, setStill] = useState(false);
  const [modality, setModality] = useState<WorkoutModality>('gym');
  const [round, setRound] = useState(0);
  const { color } = MODALITIES[modality];

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Vitrine" />
      <View style={styles.controls}>
        <View style={styles.colors}>
          {MODALITY_ORDER.map((m) => (
            <Tap
              key={m}
              onPress={() => setModality(m)}
              accessibilityLabel={modalityLabel(m)}
              accessibilityState={{ selected: m === modality }}
              style={[styles.color, { borderColor: m === modality ? MODALITIES[m].color : colors.cardBorder }]}>
              <MaterialCommunityIcons name={MODALITY_ICON[m]} size={22} color={MODALITIES[m].color} />
            </Tap>
          ))}
          <Tap onPress={() => setRound(round + 1)} accessibilityLabel="Repetir as animações" style={styles.color}>
            <MaterialCommunityIcons name="replay" size={22} color={colors.text} />
          </Tap>
        </View>
        <Option label="Aceso" value={on} onChange={setOn} />
        <Option label="Sem movimento" value={still} onChange={setStill} />
      </View>

      <StillContext.Provider value={still}>
        <ScrollView key={`${round}-${still}`} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
          <Section title="Letreiro">
            <Sign text="Treinar" color={color} on={on} size={56} />
          </Section>
          <Section title="Pasta">
            <FolderDemo modality={modality} lit={on} width={width} />
          </Section>
          <Section title="Tubo que se desenha">
            <Tube path={LAP} box={[20, 24, 264, 136]} width={width} color={color} on={on} stroke={5} duration={1400} />
          </Section>
          <Section title="Chama, líquido e anéis">
            <View style={styles.row}>
              <Flame on={on} width={92}>
                <CountUp to={7} style={styles.number} />
              </Flame>
              <Flame on={on} width={92} level={on ? 0.62 : 0}>
                <CountUp to={612} style={styles.numberSmall} />
              </Flame>
              <Ring
                size={112}
                on={on}
                values={[
                  { color: MODALITIES.meal.color, progress: 0.86 },
                  { color, progress: 0.58 },
                  { color: MODALITIES.home.color, progress: 0.4 },
                ]}
              />
            </View>
            <Liquid path={DROP} box={[12, 6, 76, 110]} width={64} color={color} level={on ? 0.45 : 0} on={on} style={styles.center} />
          </Section>
          <Section title="Fio do post">
            <View style={styles.row}>
              {[0, 1, 2].map((i) => (
                <Wire key={i} color={color} on={on} delay={i * 200} spark={round + i} style={styles.wire} />
              ))}
            </View>
          </Section>
          <Section title="Mural sem posts">
            <DarkMural title="Este mural está apagado" text="O primeiro post acende a luz." color={color} onLight={() => setRound(round + 1)} />
          </Section>
          <Section title="Cauda">
            <View style={styles.center}>
              <Tail pieces={DAYS.map((m) => m && MODALITIES[m].color)} width={230} on={on} />
            </View>
          </Section>
          <Section title="Cartão">
            <GlowCard color={color} on={on}>
              <Text style={card.title}>Hoje abre a B</Text>
              <Text style={card.text}>O texto de leitura é sempre chapado, sem brilho.</Text>
            </GlowCard>
          </Section>
          <Section title="Carimbo">{on && <Stamp text="recorde!" color={color} />}</Section>
          <View style={card.box}>
            <Empty
              path={DUMBBELL}
              box={[18, 18, 84, 64]}
              width={96}
              title="Nada aceso ainda"
              text="O primeiro treino liga este letreiro."
              action={{ label: 'Treinar', onPress: () => setOn(true) }}
            />
          </View>
        </ScrollView>
      </StillContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  controls: { paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.divider, width: '100%', maxWidth: 560, alignSelf: 'center' },
  colors: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  color: { width: MIN_TOUCH + 4, height: MIN_TOUCH, borderRadius: 14, borderWidth: 1.5, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  content: { paddingHorizontal: 16, paddingTop: 20, gap: 36, width: '100%', maxWidth: 560, alignSelf: 'center' },
  section: { gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { alignSelf: 'center' },
  wire: { height: 120, marginHorizontal: 50 },
  number: { fontFamily: fonts.title, fontSize: 38, color: colors.text },
  numberSmall: { fontFamily: fonts.title, fontSize: 24, color: colors.text },
});
