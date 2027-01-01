import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { BirthSheet, birthText, ChoiceSheet, HeightSheet, heightText, ModalitiesSheet } from '@/components/profile/about-sheets';
import { ScreenHeader } from '@/components/profile/screen-header';
import { LossDialog } from '@/components/profile/loss-dialog';
import { notify } from '@/components/toast';
import { useAuth } from '@/lib/auth';
import { afterWindow } from '@/lib/leave';
import { weightPlace, type Goal, type WeightPlace } from '@/onboarding/flow';
import { GOALS, LEVELS, MODALITY_OPTIONS, SEXES } from '@/onboarding/options';
import { useEater } from '@/nutrition/diet-store';
import { useDemo } from '@/profile/demo';
import { saveAbout, useAbout, type About } from '@/profile/edit';
import { weightText } from '@/profile/weight';
import { useMyWeights } from '@/profile/weight-store';
import { fonts, themed, useTheme } from '@/theme';

function Part({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.part}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.box}>{children}</View>
    </View>
  );
}

function Line({ label, value, first = false, onPress }: { label: string; value: string | null | undefined; first?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={({ pressed }) => [styles.line, !first && styles.wire, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? 'adicionar'}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, !value && styles.add]} numberOfLines={1}>
        {value ?? 'Adicionar'}
      </Text>
      <MaterialCommunityIcons name="chevron-right" size={18} color={colors.icon} />
    </Pressable>
  );
}

const labelIn = <T extends string>(list: { value: T; label: string }[], value: T | null) => list.find((o) => o.value === value)?.label;
/** O nome inteiro só cabe na folha de escolha. */
const SHORT = { recomposicao: 'Gordura por músculo' } as Record<string, string>;

/** As respostas do cadastro que só a própria pessoa vê. Cada escolha já fica salva. */
export default function MeusDadosScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const about = useAbout(uid);
  const weights = useMyWeights(uid);
  const eater = useEater(uid);
  const [open, setOpen] = useState<keyof About | null>(null);
  const [place, setPlace] = useState<WeightPlace | null>(null);
  const close = () => setOpen(null);
  const tell = (patch: Partial<About>) => {
    if (!uid || demo) return notify('Os dados de exemplo estão ligados');
    saveAbout(uid, patch).catch(() => notify('Não deu para salvar. Confira a internet.'));
  };
  const me = about.status === 'ready' ? about.value : null;
  const log = weights.status === 'ready' ? weights.value : null;
  const weight = log?.entries.at(-1);
  /** Quem quer perder sem ter o que perder confirma antes. Sem nascimento, altura ou peso não dá para saber. */
  const aim = (goal: Goal) => {
    const at = goal === 'perder' && me?.birth && me.heightCm && weight ? weightPlace({ sex: me.sex, birth: me.birth, heightCm: me.heightCm, weightKg: weight.weightKg }, new Date()) : 'acima';
    if (at === 'acima') tell({ goal });
    else afterWindow(() => setPlace(at));
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Meus dados" fallback="/configuracoes" />
      {about.status === 'loading' && <ActivityIndicator style={styles.wait} color={colors.action} />}
      {about.status === 'error' && <Text style={styles.error}>Não deu para carregar. Confira a internet e tente de novo.</Text>}
      {me && (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <Part title="Corpo">
            <Line first label="Nascimento" value={birthText(me.birth)} onPress={() => setOpen('birth')} />
            <Line label="Gênero" value={labelIn(SEXES, me.sex)} onPress={() => setOpen('sex')} />
            <Line label="Altura" value={heightText(me.heightCm)} onPress={() => setOpen('heightCm')} />
            <Line label="Peso" value={weight && log && weightText(weight.weightKg, log.unit)} onPress={() => router.push('/peso')} />
          </Part>
          <Part title="Treino">
            <Line first label="Objetivo" value={(me.goal && SHORT[me.goal]) ?? labelIn(GOALS, me.goal)} onPress={() => setOpen('goal')} />
            <Line label="Experiência" value={labelIn(LEVELS, me.level)} onPress={() => setOpen('level')} />
            <Line label="Modalidades" value={MODALITY_OPTIONS.filter((m) => me.modalities.includes(m.value)).map((m) => m.label).join(', ') || null} onPress={() => setOpen('modalities')} />
          </Part>
          <Part title="Alimentação">
            <Line first label="Minha rotina" value={eater.status === 'ready' ? `${eater.value.routine.length} ${eater.value.routine.length === 1 ? 'refeição' : 'refeições'}` : ' '} onPress={() => router.push('/rotina')} />
          </Part>
        </ScrollView>
      )}
      {me && open === 'sex' && <ChoiceSheet title="Gênero" options={SEXES} value={me.sex} onChange={(sex) => tell({ sex })} onClose={close} />}
      {me && open === 'goal' && <ChoiceSheet title="Objetivo" options={GOALS} value={me.goal} onChange={aim} onClose={close} />}
      {place && place !== 'acima' && (
        <LossDialog
          place={place} onClose={() => setPlace(null)}
          onPick={(goal) => {
            setPlace(null);
            tell({ goal });
          }}
        />
      )}
      {me && open === 'level' && <ChoiceSheet title="Experiência" options={LEVELS} value={me.level} onChange={(level) => tell({ level })} onClose={close} />}
      {me && open === 'modalities' && <ModalitiesSheet value={me.modalities} onChange={(modalities) => tell({ modalities })} onClose={close} />}
      {me && open === 'birth' && <BirthSheet value={me.birth} onChange={(birth) => tell({ birth })} onClose={close} />}
      {me && uid && open === 'heightCm' && <HeightSheet uid={uid} value={me.heightCm} onChange={(heightCm) => tell({ heightCm })} onClose={close} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  wait: { marginTop: 120 },
  error: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  content: { paddingHorizontal: 16, paddingTop: 6, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  part: { gap: 6 },
  title: { marginLeft: 6, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  box: { borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.card, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 46, paddingLeft: 14, paddingRight: 10 },
  wire: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  pressed: { backgroundColor: colors.veil },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  value: { flex: 1, textAlign: 'right', fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.textSecondary },
  add: { color: colors.action },
}));
