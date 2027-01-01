import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Cta } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { addWater, useDiary } from '@/nutrition/diet-store';
import { MAX_WATER } from '@/nutrition/diet';
import { fonts, GLIDE, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { HEIGHT, Wash } from './cards';

const BLUE = '#3d8bff';
const GLASS = 250;
const QUICK = [250, 500, 1000];
/** Enche de baixo para cima. No máximo, ainda sobra um fio de ar. */
const FULL = 0.96;

const litres = (ml: number) => formatNumber(ml / 1000, 2);
const amount = (ml: number) => (ml % 1000 === 0 ? `${ml / 1000} litro${ml > 1000 ? 's' : ''}` : `${formatNumber(ml, 0)} ml`);

/** Duas ondas que balançam quando a água sobe e depois param. */
function Waves({ share, width, height, tones }: { share: number; width: number; height: number; tones: [string, string] }) {
  const reduce = useReduceMotion();
  const level = useSharedValue(reduce ? share : 0);
  const sway = useSharedValue(0);
  useEffect(() => {
    if (reduce) return level.set(share);
    level.set(withSpring(share, { ...GLIDE, damping: 12, stiffness: 60 }));
    sway.set(withSequence(withTiming(1, { duration: 2600, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 0 })));
  }, [level, reduce, share, sway]);
  const wide = width * 2;
  const wave = (shift: number) => {
    let d = `M0 ${8 + shift}`;
    for (let x = 0; x <= wide; x += 8) d += `L${x} ${(8 + shift + Math.sin((x / width) * Math.PI * 2 + shift) * 3.4).toFixed(1)}`;
    return `${d}V${height + 40}H0Z`;
  };
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: height * (1 - Math.max(0, level.get()) * FULL) - (level.get() > 0.001 ? 8 : -2) }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: -width * (1 - sway.get()) }] }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: -width * sway.get() }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, up]} aria-hidden>
      {([[back, wave(4), tones[0]], [front, wave(0), tones[1]]] as const).map(([style, d, fill], i) => (
        <Animated.View key={i} style={[styles.wave, style]}>
          <Svg width={wide} height={height + 40}>
            <Path d={d} fill={fill} />
          </Svg>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

type Props = { uid: string | undefined; /** `aaaa-mm-dd` */ day: string; /** `null` sem os dados do corpo. */ goalMl: number | null; width: number };

/** A água do dia. O botão soma um copo; tocar no resto do cartão abre a tela para digitar. */
export function WaterCard({ uid, day, goalMl, width }: Props) {
  const { colors, dark } = useTheme();
  const look = useStyles();
  const diary = useDiary(uid, day);
  const [open, setOpen] = useState(false);
  const ready = diary.status === 'ready';
  const water = ready ? diary.value.water : 0;
  const add = (ml: number) => {
    if (!ready) return notify('Não deu para ler a água. Confira a internet.', { bad: true });
    addWater(uid, day, ml, water);
    if (goalMl && water < goalMl && water + ml >= goalMl) haptic.success();
  };
  return (
    <View style={{ width }}>
      <Tap
        style={[look.box, { borderColor: mix(BLUE, colors.card, 0.45) }]}
        onPress={() => setOpen(true)}
        accessibilityLabel={`Água: ${litres(water)}${goalMl ? ` de ${litres(goalMl)}` : ''} litros. Digitar quanto bebeu`}>
        <Wash from={mix(BLUE, colors.card, dark ? 0.72 : 0.78)} to={mix(BLUE, colors.card, 0.88)} />
        <Waves share={Math.min(1, water / (goalMl ?? 2500))} width={width} height={HEIGHT} tones={dark ? ['#2a63bd', '#1f5fc9'] : ['#c3dafd', '#a9cbfb']} />
        <View style={look.head}>
          <MaterialCommunityIcons name="cup-water" size={17} color={dark ? '#a9cbff' : '#1a69dc'} />
          <Text style={look.title}>Água</Text>
        </View>
        <Text style={look.value} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
          {litres(water)}
          <Text style={look.of}> {goalMl ? `de ${litres(goalMl)} L` : 'L'}</Text>
        </Text>
      </Tap>
      {/* Por fora do cartão: um botão dentro do outro confunde o leitor de tela. */}
      <View style={styles.corner}>
        <Tap style={look.add} onPress={() => add(GLASS)} accessibilityLabel={`Somar ${GLASS} ml de água`}>
          <Text style={look.addText} maxFontSizeMultiplier={1.1}>
            +{GLASS} ml
          </Text>
        </Tap>
      </View>
      {open && <WaterSheet water={water} goalMl={goalMl} onAdd={add} onUndo={(ml) => addWater(uid, day, -ml, water + ml)} onClose={() => setOpen(false)} />}
    </View>
  );
}

/** Só a folha de digitar, por cima de qualquer tela: é o que o lembrete de água abre. */
export function WaterNow({ uid, day, goalMl, onClose }: Omit<Props, 'uid' | 'width'> & { uid: string; onClose: () => void }) {
  const diary = useDiary(uid, day);
  const failed = diary.status === 'error';
  useEffect(() => {
    if (!failed) return;
    notify('Não deu para ler a água. Confira a internet.', { bad: true });
    onClose();
  }, [failed, onClose]);
  if (diary.status !== 'ready') return null;
  const { water } = diary.value;
  return <WaterSheet water={water} goalMl={goalMl} onAdd={(ml) => addWater(uid, day, ml, water)} onUndo={(ml) => addWater(uid, day, -ml, water + ml)} onClose={onClose} />;
}

function WaterSheet({ water, goalMl, onAdd, onUndo, onClose }: { water: number; goalMl: number | null; onAdd: (ml: number) => void; onUndo: (ml: number) => void; onClose: () => void }) {
  const { colors, dark } = useTheme();
  const look = useStyles();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const ml = Number(text) || 0;
  const put = (n: number) => {
    onAdd(n);
    if (n > 0) notify(`+${amount(n)} de água`, { color: dark ? BLUE : '#1a69dc', action: { label: 'Desfazer', onPress: () => onUndo(n) } });
    onClose();
  };
  return (
    <Sheet visible title="Água" color={BLUE} onClose={onClose} right={<Text style={look.total}>{`${litres(water)}${goalMl ? ` de ${litres(goalMl)}` : ''} L`}</Text>}>
      <Pressable style={look.typed} onPress={() => field.current?.focus()} accessible={false}>
        <TextInput
          ref={field} style={[look.input, { width: 14 + 34 * Math.max(1, text.length) }]} value={text} onChangeText={(t) => setText(t.replace(/\D/g, '').slice(0, 4))} placeholder="0" placeholderTextColor={colors.placeholder}
          keyboardType="number-pad" accessibilityLabel="Quanto você bebeu, em mililitros" maxFontSizeMultiplier={1}
        />
        <Text style={look.ml} maxFontSizeMultiplier={1.1}>ml</Text>
      </Pressable>
      <View style={styles.quick}>
        {QUICK.map((n) => (
          <View key={n} style={styles.flex}>
            <Tap style={look.option} onPress={() => put(n)} accessibilityLabel={`Somar ${amount(n)}`}>
              <MaterialCommunityIcons name={n === 250 ? 'cup-water' : n === 500 ? 'bottle-soda-outline' : 'bottle-soda-classic-outline'} size={24} color={dark ? '#a9cbff' : '#1a69dc'} />
              <Text style={look.optionText} maxFontSizeMultiplier={1.2}>
                {amount(n)}
              </Text>
            </Tap>
          </View>
        ))}
      </View>
      <Cta label={ml > 0 ? `Adicionar ${formatNumber(ml, 0)} ml` : 'Adicionar'} color={dark ? BLUE : '#1a69dc'} disabled={ml === 0 || water + ml > MAX_WATER} onPress={() => put(ml)} />
      {water > 0 && (
        <Tap style={styles.zero} onPress={() => put(-Math.min(water, GLASS))}>
          <Text style={look.zeroText}>Tirar {formatNumber(Math.min(water, GLASS), 0)} ml</Text>
        </Tap>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wave: { position: 'absolute', left: 0, top: 0 },
  corner: { position: 'absolute', left: 12, bottom: 11 },
  flex: { flex: 1 },
  quick: { flexDirection: 'row', gap: 10 },
  zero: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});

const useStyles = themed(({ colors, dark }) => ({
  box: { height: HEIGHT, borderRadius: 22, borderWidth: 1, paddingVertical: 13, paddingHorizontal: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, color: colors.text },
  value: { marginTop: 3, fontFamily: fonts.title, fontSize: 28, lineHeight: 33, letterSpacing: -0.5, color: colors.text, fontVariant: ['tabular-nums'] },
  of: { fontFamily: fonts.bodyMedium, fontSize: 12.5, letterSpacing: 0, color: colors.soft },
  add: { minHeight: 34, paddingHorizontal: 14, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(11, 12, 13, 0.55)' : '#ffffff' },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 17, color: colors.text },
  total: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  typed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  input: { height: 72, padding: 0, textAlign: 'center', fontFamily: fonts.title, fontSize: 54, letterSpacing: -1, color: colors.text, fontVariant: ['tabular-nums'] },
  ml: { marginTop: 16, fontFamily: fonts.titleMedium, fontSize: 22, color: colors.textSecondary },
  option: { height: 76, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 5 },
  optionText: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 19, color: colors.text },
  zeroText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary },
}));
