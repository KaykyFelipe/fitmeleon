import { BlurTargetView, BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { createContext, createRef, useContext, useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

export type Target = RefObject<ComponentRef<typeof View> | null>;
export const newTarget = (): Target => createRef<ComponentRef<typeof View>>();

/** O iPhone com iOS 26 ou superior desenha o vidro sozinho. */
const LIQUID = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
/** No Android 11 ou anterior o desfoque pesa: fica só o fundo, quase fechado. */
const CAN_BLUR = Platform.OS !== 'android' || Platform.Version >= 31;

const Behind = createContext<Target | undefined>(undefined);

/**
 * O que o vidro desfoca. O Android precisa saber; o iPhone e o navegador olham sozinhos o que está atrás.
 * Em volta da tela inteira, serve às janelas que abrem por cima dela. Vidro que mora na própria tela recebe o `target` do que
 * passa por baixo dele: ele não pode desfocar a si mesmo.
 */
export function BehindGlass({ target, children }: { target?: Target; children: ReactNode }) {
  const [own] = useState(newTarget);
  const view = (
    <BlurTargetView ref={target ?? own} style={styles.behind}>
      {children}
    </BlurTargetView>
  );
  return target ? view : <Behind.Provider value={own}>{view}</Behind.Provider>;
}

/** Se dá para desfocar o que está atrás. Sem isso, o fundo precisa ser mais fechado para o texto continuar legível. */
export function useCanBlur(target?: Target): boolean {
  const around = useContext(Behind);
  return CAN_BLUR && (Platform.OS !== 'android' || Boolean(target ?? around));
}

/**
 * Desfoque puro. No Android, só com algo marcado por `BehindGlass`.
 * Lá, a biblioteca perde a força do desfoque toda vez que recebe o que desfocar: ela precisa mudar logo depois para valer.
 */
export function Blur({ intensity, target }: { intensity: number; target?: Target }) {
  const around = useContext(Behind);
  const behind = target ?? around;
  const [known, setKnown] = useState<Target>();
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const timer = setTimeout(() => setKnown(behind), 60);
    return () => clearTimeout(timer);
  }, [behind]);
  if (!useCanBlur(target)) return null;
  const force = Platform.OS === 'android' && known !== behind ? intensity - 1 : intensity;
  return <BlurView style={StyleSheet.absoluteFill} intensity={force} tint="dark" blurTarget={behind} blurMethod="dimezisBlurViewSdk31Plus" />;
}

/**
 * O vidro que forra o que flutua por cima do conteúdo: barra, menu, campo de comentar e avisos.
 * No iPhone é o Liquid Glass do sistema, sem tinta nossa: vale o que a pessoa escolheu nos Ajustes. Nos outros, desfoque escuro.
 * Quem recebe o vidro não pode ter cor de fundo.
 */
export function Glass({ radius, target }: { radius: number; target?: Target }) {
  const blurs = useCanBlur(target);
  if (LIQUID) return <GlassView style={[StyleSheet.absoluteFill, { borderRadius: radius }]} glassEffectStyle="regular" colorScheme="dark" />;
  return (
    <View style={[StyleSheet.absoluteFill, styles.glass, { borderRadius: radius }]}>
      <Blur intensity={60} target={target} />
      <View style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: radius, backgroundColor: blurs ? 'rgba(19, 21, 26, 0.62)' : 'rgba(28, 31, 36, 0.96)' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  behind: { flex: 1, backgroundColor: colors.background },
  glass: { overflow: 'hidden', pointerEvents: 'none' },
  /** Um fio de luz em volta faz o desfoque parecer vidro. */
  rim: { boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.18), inset 0 -10px 22px rgba(255, 255, 255, 0.05)' },
});
