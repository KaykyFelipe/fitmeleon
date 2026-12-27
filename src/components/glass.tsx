import { BlurTargetView, BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { createContext, createRef, useContext, useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { MODEST } from '@/lib/device';
import { themed, useTheme } from '@/theme';

export type Target = RefObject<ComponentRef<typeof View> | null>;
export const newTarget = (): Target => createRef<ComponentRef<typeof View>>();

/** O iPhone com iOS 26 ou superior desenha o vidro sozinho. */
export const LIQUID = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
/** No Android 11 ou anterior, e nos celulares de entrada, o desfoque pesa: fica só o fundo, quase fechado. */
const CAN_BLUR = Platform.OS !== 'android' || (Platform.Version >= 31 && !MODEST);

/** Fundo do vidro com o desfoque por trás; mais grosso, para texto comprido; e sem desfoque, quase fechado. */
const FILL = {
  dark: { blurred: 'rgba(19, 21, 26, 0.62)', thick: 'rgba(19, 21, 26, 0.78)', closed: 'rgba(28, 31, 36, 0.96)' },
  light: { blurred: 'rgba(255, 255, 255, 0.68)', thick: 'rgba(255, 255, 255, 0.82)', closed: 'rgba(250, 251, 252, 0.97)' },
};

/** Sem desfoque, não há por que guardar uma cópia do que está atrás. */
const Kept = CAN_BLUR ? BlurTargetView : View;

const Behind = createContext<Target | undefined>(undefined);

/**
 * O que o vidro desfoca. O Android precisa saber; o iPhone e o navegador olham sozinhos o que está atrás.
 * Em volta da tela inteira, serve às janelas que abrem por cima dela. Vidro que mora na própria tela recebe o `target` do que
 * passa por baixo dele: ele não pode desfocar a si mesmo.
 */
export function BehindGlass({ target, children }: { target?: Target; children: ReactNode }) {
  const styles = useStyles();
  const [own] = useState(newTarget);
  const view = (
    <Kept ref={target ?? own} style={styles.behind}>
      {children}
    </Kept>
  );
  return target ? view : <Behind.Provider value={own}>{view}</Behind.Provider>;
}

/** Janela que tapa a tela: o vidro de dentro dela fica fechado no Android, que desfocaria a tela de baixo. */
export const ClosedGlass = ({ children }: { children: ReactNode }) => <Behind.Provider value={undefined}>{children}</Behind.Provider>;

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
  const { dark } = useTheme();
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
  return <BlurView style={StyleSheet.absoluteFill} intensity={force} tint={dark ? 'dark' : 'light'} blurTarget={behind} blurMethod="dimezisBlurViewSdk31Plus" />;
}

/**
 * O vidro que forra o que flutua por cima do conteúdo: barra, menu, campo de comentar e avisos.
 * No iPhone é o Liquid Glass do sistema, sem tinta nossa: vale o que a pessoa escolheu nos Ajustes. Nos outros, desfoque com a cor do modo.
 * Quem recebe o vidro não pode ter cor de fundo.
 */
export function Glass({ radius, target, thick = false }: { radius: number; target?: Target; /** Folha com texto para ler. */ thick?: boolean }) {
  const { dark } = useTheme();
  const styles = useStyles();
  const blurs = useCanBlur(target);
  if (LIQUID) return <GlassView style={[StyleSheet.absoluteFill, { borderRadius: radius }]} glassEffectStyle="regular" colorScheme={dark ? 'dark' : 'light'} />;
  return (
    <View style={[StyleSheet.absoluteFill, styles.glass, { borderRadius: radius }]}>
      <Blur intensity={60} target={target} />
      <View style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: radius, backgroundColor: FILL[dark ? 'dark' : 'light'][!blurs ? 'closed' : thick ? 'thick' : 'blurred'] }]} />
    </View>
  );
}

const useStyles = themed(({ colors, dark }) => ({
  behind: { flex: 1, backgroundColor: colors.background },
  glass: { overflow: 'hidden', pointerEvents: 'none' },
  /** Um fio de luz em volta faz o desfoque parecer vidro. No Android é uma borda: sombra por dentro é refeita a cada quadro quando o vidro cresce. */
  rim:
    Platform.OS === 'android'
      ? { borderWidth: 1, borderColor: dark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(16, 18, 20, 0.08)' }
      : {
          boxShadow: dark
            ? 'inset 0 1px 1px rgba(255, 255, 255, 0.18), inset 0 -10px 22px rgba(255, 255, 255, 0.05)'
            : 'inset 0 0 0 1px rgba(16, 18, 20, 0.08), inset 0 -10px 22px rgba(16, 18, 20, 0.03)',
        },
}));
