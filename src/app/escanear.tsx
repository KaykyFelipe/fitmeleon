import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FoodSheet } from '@/components/diet/food-sheet';
import { OwnFoodSheet } from '@/components/diet/own-food-sheet';
import { PlateSheet } from '@/components/diet/plate-sheet';
import { useTarget } from '@/components/diet/target';
import { LeonMini } from '@/components/leon/mini';
import { Cta } from '@/components/onboarding/controls';
import { PlanSheet } from '@/components/plan-invite';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import type { Cue } from '@/leon/engine';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { inMeal } from '@/nutrition/diet';
import { ownItem, saveOwnFood, useEater, useOwnFoods } from '@/nutrition/diet-store';
import { nameOf, type Item } from '@/nutrition/foods';
import { PLATE_FAILS, type Plate, type PlateFail } from '@/nutrition/plate';
import { grant } from '@/nutrition/ask';
import { findBarcode, readPhoto, useAllowance, type Allowance } from '@/nutrition/plate-store';
import { fonts, MIN_TOUCH, TIME, useTheme } from '@/theme';

type Mode = 'prato' | 'codigo';
type Photo = { uri: string; width: number; height: number };
const GREEN = '#3ecb74';
const PLEASE: Cue[] = [{ do: 'look', x: 0, y: -0.7 }, { do: 'face', at: 0.2, face: 'happy' }];
const THINK: Cue[] = [{ do: 'look', x: 0.2, y: 0.6 }, { do: 'face', at: 0.2, face: 'focus' }, { do: 'hop', at: 0.4, power: 0.5 }];

/** A câmera: a foto do prato para a IA ou o código de barras para achar o produto na lista. Sempre escura, como toda câmera. */
export default function EscanearScreen() {
  const { modo } = useLocalSearchParams<{ modo?: string }>();
  const { colors, modalities } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const { uid, fixed, option, next, put, record, close } = useTarget();
  const { color } = modalities.meal;
  const eater = useEater(uid);
  const avoid = eater.status === 'ready' ? eater.value.avoid : new Set<never>();
  const own = useOwnFoods(uid);
  const allowance = useAllowance(uid);
  const [permission, request] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>(modo === 'codigo' ? 'codigo' : 'prato');
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<Item | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [plate, setPlate] = useState<Plate | null>(null);
  const [fail, setFail] = useState<PlateFail | null>(null);
  const [asking, setAsking] = useState<Photo | null>(null);
  const [invite, setInvite] = useState(false);
  const camera = useRef<CameraView>(null);
  /** A câmera lê o mesmo código várias vezes por segundo. */
  const busy = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) void request();
  }, [permission, request]);

  const scan = async (raw: string) => {
    if (busy.current || found || missing !== null) return;
    busy.current = true;
    const hit = await findBarcode(raw, own).catch(() => null);
    busy.current = false;
    if (!hit) return;
    haptic.success();
    if (hit.item) setFound(hit.item);
    else setMissing(hit.code);
  };

  const analyse = async (shot: Photo, who: Allowance) => {
    setPhoto(shot);
    setFail(null);
    const job = readPhoto(uid, who, shot);
    stop.current = job.stop;
    const said = await job.answer;
    if (stop.current !== job.stop) return;
    stop.current = null;
    if (typeof said === 'string') return setFail(said);
    haptic.success();
    setPlate(said);
  };
  const send = (shot: Photo) => {
    if (!allowance) return setFail(allowance === null ? 'plano' : 'sem-rede');
    if (allowance.left <= 0) return setFail('limite');
    setFail(null);
    setAsking(shot);
  };
  /** A pessoa viu a foto e deixou. Na primeira vez, é aqui que a autorização fica registrada. */
  const allow = () => {
    if (!asking || !allowance) return;
    const shot = asking;
    haptic.tap();
    setAsking(null);
    if (allowance.consent) return void analyse(shot, allowance);
    setPhoto(shot);
    grant(uid!).then((consent) => analyse(shot, { ...allowance, consent }), () => setFail('sem-rede'));
  };
  const shoot = async () => {
    if (busy.current) return;
    busy.current = true;
    haptic.tap();
    const shot = await camera.current?.takePictureAsync({ quality: 0.9, exif: false, shutterSound: false }).catch(() => null);
    busy.current = false;
    if (shot) send({ uri: shot.uri, width: shot.width, height: shot.height });
    else setFail('foto');
  };
  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false, quality: 1 });
    const shot = result.assets?.[0];
    if (shot) send({ uri: shot.uri, width: shot.width, height: shot.height });
  };
  const again = () => {
    const job = stop.current;
    stop.current = null;
    job?.();
    setPhoto(null);
    setAsking(null);
    setPlate(null);
    setFail(null);
  };

  const photoMode = mode === 'prato';
  const side = Math.min(window.width - 60, window.height * 0.46);
  const frame = photoMode ? { width: side, height: side } : { width: Math.min(300, side), height: Math.min(300, side) * 0.56 };
  const granted = permission?.granted === true;
  const shown = asking ?? photo;
  const live = granted && focused && !shown && !found && missing === null;
  const locked = photoMode && allowance === null;
  const target = fixed && option ? { meal: fixed, option: option.id } : next ? { meal: next, option: next.options[0]!.id } : null;

  return (
    <View style={styles.screen}>
      {granted && focused && (
        <CameraView
          ref={camera} style={StyleSheet.absoluteFill} facing="back" active={live} enableTorch={torch && live} mute animateShutter={false}
          barcodeScannerSettings={photoMode ? undefined : { barcodeTypes: ['ean13', 'ean8', 'upc_a'] }} onBarcodeScanned={photoMode || !live ? undefined : ({ data }) => void scan(data)}
        />
      )}
      {shown && <Image source={shown.uri} style={[StyleSheet.absoluteFill, styles.black]} contentFit="contain" />}
      {!asking && <View style={[StyleSheet.absoluteFill, styles.shade]} />}

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Round icon="close" label="Fechar" onPress={close} />
        <Text style={styles.count} maxFontSizeMultiplier={1.2} numberOfLines={1}>
          {photoMode && allowance && !shown ? `${allowance.left} ${allowance.left === 1 ? 'foto restante' : 'fotos restantes'}` : ''}
        </Text>
        {live ? <Round icon={torch ? 'flash' : 'flash-off'} label={torch ? 'Desligar a lanterna' : 'Ligar a lanterna'} on={torch} onPress={() => setTorch(!torch)} /> : <View style={styles.round} />}
      </View>

      <View style={styles.middle}>
        {permission && !granted && !shown ? (
          <View style={styles.message}>
            <Text style={styles.title}>Preciso da câmera</Text>
            <Text style={styles.text}>Só para ler o código ou tirar a foto do seu prato.</Text>
            <Cta label={permission.canAskAgain ? 'Permitir' : 'Abrir os Ajustes'} color={color} onPress={() => (permission.canAskAgain ? void request() : void Linking.openSettings())} />
          </View>
        ) : fail ? (
          <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.message}>
            <Text style={styles.title}>{PLATE_FAILS[fail]}</Text>
            {fail !== 'plano' && fail !== 'limite' && <Text style={styles.text}>Esta foto não contou.</Text>}
            <Cta label={fail === 'plano' || fail === 'limite' ? 'Entendi' : 'Tentar de novo'} color={color} onPress={again} />
          </Animated.View>
        ) : photo && !plate ? (
          <View style={styles.waiting} accessibilityLiveRegion="polite">
            <LeonMini size={96} mood="olhando" cues={THINK} />
            <Text style={styles.title}>Olhando o seu prato</Text>
            <Beam width={side} color={color} />
          </View>
        ) : (
          !shown && (
            <>
              <View style={frame}>
                <Corners color={photoMode ? '#ffffff' : GREEN} />
              </View>
              <Text style={styles.hint} maxFontSizeMultiplier={1.2}>
                {locked ? PLATE_FAILS.plano : photoMode ? 'O prato inteiro, com o garfo ao lado' : 'Aponte para o código de barras'}
              </Text>
            </>
          )
        )}
      </View>

      {asking && (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[styles.ask, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          <Pressable style={({ pressed }) => [styles.may, pressed && styles.off]} onPress={allow} accessibilityRole="button" accessibilityLabel="Pode analisar">
            <LeonMini size={50} mood="pedindo" cues={PLEASE} />
            <Text style={[styles.mayText, { color }]} maxFontSizeMultiplier={1.2}>
              Pode analisar?
            </Text>
          </Pressable>
          <Pressable style={styles.retake} onPress={again} accessibilityRole="button">
            <Text style={styles.retakeText}>Tirar outra</Text>
          </Pressable>
          {!allowance?.consent && <Text style={styles.where}>A foto vai para um provedor de inteligência artificial reconhecer a comida. Aqui ela é apagada na hora; lá, pode ficar por até 30 dias.</Text>}
        </Animated.View>
      )}

      {!shown && (
        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          <View style={styles.modes} accessibilityRole="radiogroup">
            {([['prato', 'camera', 'Foto do prato'], ['codigo', 'barcode-scan', 'Código']] as const).map(([id, icon, label]) => {
              const on = mode === id;
              return (
                <Pressable
                  key={id} style={[styles.mode, on && { backgroundColor: color }]} accessibilityRole="radio" aria-checked={on}
                  onPress={() => {
                    haptic.select();
                    setMode(id);
                    setFail(null);
                  }}>
                  <MaterialCommunityIcons name={icon} size={18} color={on ? colors.onColor : '#ffffff'} />
                  <Text style={[styles.modeText, on && { color: colors.onColor }]} maxFontSizeMultiplier={1.1}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.shutterRow}>
            {photoMode && !fail && (
              <>
                <Round icon="image-outline" label="Escolher uma foto" onPress={() => (locked ? setInvite(true) : void pick())} />
                <Tap style={[styles.shutter, (!live || locked) && styles.off]} onPress={() => (locked ? setInvite(true) : live ? void shoot() : undefined)} accessibilityLabel="Tirar a foto do prato">
                  <View style={styles.shutterIn} />
                </Tap>
                <View style={styles.round} />
              </>
            )}
          </View>
        </View>
      )}

      {found && (
        <FoodSheet
          item={found} avoid={avoid} color={color} action={fixed ? `Colocar ${inMeal(fixed)}` : 'Comi isso'} onClose={() => setFound(null)}
          onDone={(item) => {
            if (fixed && option) put(fixed, option.id, [item]);
            else record([item], nameOf(item));
            close();
          }}
          other={
            fixed ? { label: 'Já comi, só anotar', onPress: (item) => { record([item], nameOf(item)); close(); } }
              : target ? { label: `Colocar ${inMeal(target.meal)}`, onPress: (item) => { put(target.meal, target.option, [item]); close(); } } : undefined
          }
        />
      )}
      {missing !== null && (
        <OwnFoodSheet
          note="Este produto não está na nossa lista. Cadastre uma vez, e na próxima ele já aparece." color={color} onClose={() => setMissing(null)}
          onSave={(food) => {
            saveOwnFood(uid, missing, food);
            setMissing(null);
            setFound(ownItem(food));
          }}
        />
      )}
      {plate && (
        <PlateSheet
          plate={plate} avoid={avoid} color={color} meal={fixed ?? next} onClose={again}
          onDone={(items, as) => {
            record(items, 'Foto do prato', as);
            close();
          }}
        />
      )}
      {invite && <PlanSheet first="plus" onClose={() => setInvite(false)} />}
    </View>
  );
}

function Round({ icon, label, on = false, onPress }: { icon: 'close' | 'flash' | 'flash-off' | 'image-outline'; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.round, styles.glass, on && styles.lit]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={24} color={on ? '#0b0c0d' : '#ffffff'} />
    </Pressable>
  );
}

const CORNERS = [
  { left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 14 },
  { right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 14 },
  { left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 14 },
  { right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 14 },
] as const;
const Corners = ({ color }: { color: string }) => CORNERS.map((place, i) => <View key={i} style={[styles.corner, place, { borderColor: color }]} />);

/** A linha que passa enquanto a IA olha: não dá para saber quanto falta. */
function Beam({ width, color }: { width: number; color: string }) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (!reduce) x.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(x);
  }, [reduce, x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * (width - 90) }] }));
  return (
    <View style={[styles.track, { width }]}>
      <Animated.View style={[styles.beam, { backgroundColor: color }, move]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0c0d' },
  shade: { backgroundColor: 'rgba(5, 6, 7, 0.28)', pointerEvents: 'none' },
  black: { backgroundColor: '#000000' },
  ask: { alignItems: 'center', paddingHorizontal: 24, gap: 2 },
  may: { flexDirection: 'row', alignItems: 'center', height: 58, paddingLeft: 8, paddingRight: 24, borderRadius: 29, backgroundColor: 'rgba(11, 12, 13, 0.78)' },
  mayText: { fontFamily: fonts.handwriting, fontSize: 27, lineHeight: 34 },
  retake: { minHeight: MIN_TOUCH, paddingHorizontal: 18, justifyContent: 'center' },
  retakeText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: '#ffffff', textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowRadius: 8 },
  where: { maxWidth: 340, textAlign: 'center', fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: '#c9ccd1', textShadowColor: 'rgba(0, 0, 0, 0.9)', textShadowRadius: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  count: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15, color: '#ffffff', textShadowColor: 'rgba(0, 0, 0, 0.7)', textShadowRadius: 6 },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  glass: { backgroundColor: 'rgba(11, 12, 13, 0.62)' },
  lit: { backgroundColor: '#ffffff' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 24 },
  corner: { position: 'absolute', width: 38, height: 38 },
  hint: { textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 21, color: '#ffffff', textShadowColor: 'rgba(0, 0, 0, 0.8)', textShadowRadius: 8 },
  message: { width: '100%', maxWidth: 360, padding: 20, gap: 14, borderRadius: 26, backgroundColor: 'rgba(11, 12, 13, 0.86)' },
  waiting: { alignItems: 'center', gap: 14, paddingVertical: 18, paddingHorizontal: 22, borderRadius: 28, overflow: 'hidden', backgroundColor: 'rgba(11, 12, 13, 0.78)' },
  title: { textAlign: 'center', fontFamily: fonts.titleMedium, fontSize: 19, lineHeight: 25, color: '#ffffff' },
  text: { textAlign: 'center', fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: '#c9ccd1' },
  track: { maxWidth: '100%', height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.16)' },
  beam: { width: 90, height: 5, borderRadius: 3 },
  bottom: { alignItems: 'center', gap: 22, paddingHorizontal: 24 },
  modes: { flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: 'rgba(11, 12, 13, 0.72)' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 17, borderRadius: 22 },
  modeText: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, color: '#ffffff' },
  shutterRow: { height: 72, width: '100%', maxWidth: 280, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shutter: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  shutterIn: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff' },
  off: { opacity: 0.4 },
});
