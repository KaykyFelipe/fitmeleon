import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Cta, TextButton } from '@/components/onboarding/controls';
import { Ruler } from '@/components/onboarding/dials';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Field, IconButton } from '@/components/workouts/fields';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useDemo } from '@/profile/demo';
import { changeText, dateOf, MAX_KG, MIN_KG, numberText, toKg, toUnit, weightText, type Weight, type WeightLog } from '@/profile/weight';
import { allowBodyData, deleteWeight, saveWeight, useMyWeights } from '@/profile/weight-store';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { dayId, onlyDecimal, parseNumber } from '@/workouts/form';

const PROMISES = ['Só você vê. Nunca aparece no perfil nem no feed.', 'Não usamos em anúncios nem vendemos.', 'Dá para apagar cada registro quando quiser.'];
const FIRST = 8;
const MORE = 12;
/** Ponto de partida da régua para quem nunca informou o peso. */
const NO_WEIGHT_KG = 70;

/** Quem pulou os dados do corpo ao criar a conta precisa autorizar antes de qualquer pergunta sobre peso (LGPD). */
function Consent({ uid }: { uid: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle');
  const allow = async () => {
    setState('saving');
    try {
      await allowBodyData(uid);
    } catch {
      setState('error');
    }
  };
  return (
    <View style={styles.content}>
      <View style={card.box}>
        <Text style={card.title} accessibilityRole="header">
          Posso guardar o seu peso?
        </Text>
        <Text style={card.text}>Peso é um dado sensível, por isso só entra com a sua autorização.</Text>
        {PROMISES.map((p) => (
          <View key={p} style={styles.promise}>
            <MaterialCommunityIcons name="check" size={18} color={colors.action} />
            <Text style={styles.promiseText}>{p}</Text>
          </View>
        ))}
      </View>
      {state === 'error' && (
        <Text style={styles.message} accessibilityRole="alert">
          Não deu para salvar a autorização. Confira a internet e tente de novo.
        </Text>
      )}
      <Cta label="Pode guardar" onPress={allow} busy={state === 'saving'} />
      <TextButton label="Agora não" onPress={() => (router.canGoBack() ? router.back() : router.replace('/evolucao'))} disabled={state === 'saving'} />
    </View>
  );
}

type RowProps = { entry: Weight; before: Weight | undefined; unit: WeightLog['unit']; now: Date; onEdit: () => void; onDelete: () => Promise<void>; locked: boolean };

function Row({ entry, before, unit, now, onEdit, onDelete, locked }: RowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [state, setState] = useState<'idle' | 'asking' | 'deleting' | 'error'>('idle');
  const when = relativeDay(dateOf(entry.day), now);
  const value = weightText(entry.weightKg, unit);
  const remove = async () => {
    setState('deleting');
    try {
      await onDelete();
    } catch {
      setState('error');
    }
  };
  if (state === 'asking' || state === 'deleting')
    return (
      <View style={[styles.row, styles.asking]}>
        <Text style={[styles.when, styles.flex]}>Apagar {value}?</Text>
        {state === 'deleting' ? (
          <ActivityIndicator style={styles.busy} color={colors.text} />
        ) : (
          <>
            <TextButton label="Voltar" onPress={() => setState('idle')} />
            <TextButton label="Apagar" onPress={remove} />
          </>
        )}
      </View>
    );
  return (
    <View>
      <View style={styles.row}>
        <Pressable style={({ pressed }) => [styles.entry, pressed && styles.pressed]} onPress={onEdit} accessibilityRole="button" accessibilityLabel={`${when}: ${value}. Corrigir`}>
          <View style={styles.flex}>
            <Text style={styles.when}>{when}</Text>
            {entry.start && <Text style={styles.small}>Ao criar a conta</Text>}
          </View>
          {before && <Text style={styles.small}>{changeText(entry.weightKg, before.weightKg, unit)}</Text>}
          <Text style={styles.weight}>{value}</Text>
        </Pressable>
        {!locked && <IconButton icon="trash-can-outline" label={`Apagar o peso de ${when}`} onPress={() => setState('asking')} />}
      </View>
      {state === 'error' && (
        <Text style={styles.message} accessibilityRole="alert">
          Não deu para apagar. Confira a internet e tente de novo.
        </Text>
      )}
    </View>
  );
}

function Editor({ log, uid }: { log: WeightLog; uid: string | undefined }) {
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const demo = useDemo();
  const { entries, unit } = log;
  const [now] = useState(() => new Date());
  const [day, setDay] = useState(() => dayId(now));
  // O que a pessoa digitou ou marcou na régua neste dia; sem isso, vale o que já está salvo.
  const [typed, setTyped] = useState<string | null>(null);
  // Digitar leva a régua para o número: ela é montada de novo no lugar certo.
  const [turn, setTurn] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [shown, setShown] = useState(FIRST);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const [min, max] = [Math.ceil(toUnit(MIN_KG, unit)), Math.floor(toUnit(MAX_KG, unit))];
  const saved = entries.find((e) => e.day === day);
  // O mais perto antes do dia escolhido; para um dia antes de todos, o primeiro.
  const near = saved ?? entries.findLast((e) => e.day < day) ?? entries[0];
  const initial = toUnit(near?.weightKg ?? NO_WEIGHT_KG, unit);
  const text = typed ?? numberText(initial);
  const parsed = parseNumber(text, max, 1);
  const value = parsed !== null && parsed >= min ? parsed : null;
  const week = Array.from({ length: 7 }, (_, i) => dayId(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
  const days = week.includes(day) ? week : [day, ...week];

  const choose = (next: string) => {
    setDay(next);
    setTyped(null);
    setTurn((t) => t + 1);
    setMessage(null);
  };

  const save = async () => {
    if (!uid) return;
    if (value === null) {
      setMessage(`Digite um peso entre ${min} e ${max} ${unit}.`);
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await saveWeight(uid, day, toKg(value, unit));
      haptic.success();
      if (router.canGoBack()) router.back();
      else router.replace('/evolucao');
    } catch {
      setMessage('Não deu para salvar. Confira a internet e toque em Salvar de novo.');
      setSaving(false);
    }
  };

  const list = [...entries].reverse();
  return (
    <>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Field label="Quando foi">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.chips}>
            {days.map((d) => (
              <Chip key={d} single label={relativeDay(dateOf(d), now)} selected={d === day} onPress={() => choose(d)} />
            ))}
          </ScrollView>
        </Field>

        <View style={styles.number}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={(t) => {
              // Uma casa basta: algumas balanças mostram duas.
              setTyped(onlyDecimal(t).replace(/(,\d).+/, '$1'));
              setTurn((n) => n + 1);
              setMessage(null);
            }}
            inputMode="decimal"
            maxLength={5}
            selectTextOnFocus
            accessibilityLabel={unit === 'kg' ? 'Peso em quilos' : 'Peso em libras'}
          />
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <Ruler
          key={`${day}-${turn}`}
          label="peso"
          min={min}
          max={max}
          step={0.1}
          major={10}
          value={value ?? initial}
          onChange={(v) => {
            haptic.select();
            setTyped(numberText(v));
            setMessage(null);
          }}
          format={numberText}
        />
        <Text style={[card.text, styles.center]}>
          {saved ? 'Já existe um peso neste dia: salvar troca o número.' : 'Toque no número para digitar. Variar um pouco de um dia para o outro é normal.'}
        </Text>

        {list.length > 0 && (
          <View style={card.box}>
            <Text style={card.title} accessibilityRole="header">
              Seus registros
            </Text>
            <View>
              {list.slice(0, shown).map((e, i) => (
                <Row
                  key={e.day}
                  entry={e}
                  before={list[i + 1]}
                  unit={unit}
                  now={now}
                  locked={demo || !uid}
                  onEdit={() => {
                    choose(e.day);
                    scroll.current?.scrollTo({ y: 0, animated: true });
                  }}
                  onDelete={async () => {
                    if (!uid) return;
                    await deleteWeight(uid, e);
                    if (e.day === day) choose(day);
                  }}
                />
              ))}
            </View>
            {list.length > shown && <TextButton label="Ver registros mais antigos" onPress={() => setShown(shown + MORE)} />}
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {message && (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        )}
        {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
        <Cta label="Salvar peso" onPress={save} busy={saving} disabled={demo || !uid} />
      </View>
    </>
  );
}

/** Registrar, corrigir e apagar o peso. Um por dia, sempre privado (docs/especificacao.md, seção 3). */
export default function PesoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const { user } = useAuth();
  const weights = useMyWeights(user?.uid);
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Peso" fallback="/evolucao" />
      {weights.status === 'loading' ? (
        <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando seus registros" />
      ) : weights.status === 'error' ? (
        <Text style={[card.text, styles.notice]}>Não deu para carregar seus registros. Confira a internet e tente de novo.</Text>
      ) : weights.value ? (
        <Editor log={weights.value} uid={user?.uid} />
      ) : (
        user && <Consent uid={user.uid} />
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  center: { textAlign: 'center' },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  chips: { gap: 8 },
  promise: { flexDirection: 'row', gap: 10 },
  promiseText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  /** A unidade fica fora da conta, para o número parar em cima da agulha da régua. */
  number: { alignSelf: 'center' },
  input: {
    width: 170, height: 76, padding: 0, textAlign: 'center', borderBottomWidth: 1.5, borderBottomColor: colors.glassStrong,
    fontFamily: fonts.title, fontSize: 56, color: colors.text, outlineStyle: 'solid', outlineWidth: 0,
  },
  unit: { position: 'absolute', left: '100%', bottom: 12, marginLeft: 8, fontFamily: fonts.titleMedium, fontSize: 20, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 56, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  asking: { gap: 18 },
  entry: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH },
  pressed: { opacity: 0.7 },
  when: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  weight: { minWidth: 70, textAlign: 'right', fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  busy: { width: MIN_TOUCH },
  footer: {
    paddingHorizontal: 16, paddingTop: 12, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center',
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider,
  },
  message: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.danger },
}));
