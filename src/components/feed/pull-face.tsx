import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { EDGES, EYE, LEFT, MIDDLE, PUPIL, RIGHT, SMILE, SPREAD, TAIL } from '@/components/opening/drawing';
import { back, part, there } from '@/components/streak/pace';
import { SLOT, TRIGGER } from '@/lib/pull';
import { useTheme } from '@/theme';
import type { PullState } from './use-pull';

/** Área do desenho na tela, com folga para o brilho e para ele esticar. */
const WIDTH = 80;
const HEIGHT = 68;
/** Pontos da tela por unidade do desenho: o rosto fica com 29 de largura, do tamanho de um ícone. */
const UNIT = 0.078;
const STROKE = 23;
/** O queixo, de onde os traços saem e em volta do qual ele estica. */
const CHIN = 608;
/** O verde, o azul, o roxo, o vermelho e o laranja, no tom do modo atual. */
const COLORS = ['home', 'run', 'gym', 'crossfit', 'meal'] as const;
const WIDE = EDGES.right - EDGES.left;

type LineProps = { path: string; end: SharedValue<number>; start: SharedValue<ReturnType<typeof vec>>; stop: SharedValue<ReturnType<typeof vec>>; colors: string[]; dark: boolean; glow: SharedValue<number> };

/** Um traço que cresce com o dedo. No claro, sem halo: ele lavaria as cores. */
function Line({ path, end, start, stop, colors, dark, glow }: LineProps) {
  // Com ponta redonda, um traço de tamanho zero ainda deixa uma bolinha.
  const on = useDerivedValue(() => (end.get() > 0.004 ? 1 : 0));
  const line = { path, end, start: 0, style: 'stroke', strokeCap: 'round', strokeJoin: 'round' } as const;
  const paint = <LinearGradient start={start} end={stop} colors={colors} positions={SPREAD} mode="mirror" />;
  return (
    <Group opacity={on}>
      <Path {...line} strokeWidth={STROKE * 1.8} opacity={glow}>
        {paint}
        <BlurMask blur={24} style="normal" />
      </Path>
      <Path {...line} strokeWidth={STROKE}>
        {paint}
      </Path>
      {dark && <Path {...line} strokeWidth={STROKE * 0.36} color="#ffffff" opacity={0.75} />}
    </Group>
  );
}

/** A luz que dá a volta no rosto enquanto a busca não termina. */
function Comet({ path, lap, busy, color, halo }: { path: string; lap: SharedValue<number>; busy: SharedValue<number>; color: string; halo: number }) {
  const end = useDerivedValue(() => Math.min(1, lap.get() * 1.3));
  const start = useDerivedValue(() => Math.max(0, Math.min(1, lap.get() * 1.3 - 0.3)));
  const on = useDerivedValue(() => (busy.get() && lap.get() > 0 && start.get() < 0.99 ? 1 : 0));
  const line = { path, start, end, color, style: 'stroke', strokeCap: 'round', strokeJoin: 'round' } as const;
  return (
    <Group opacity={on}>
      <Path {...line} strokeWidth={STROKE * 2} opacity={halo}>
        <BlurMask blur={20} style="normal" />
      </Path>
      <Path {...line} strokeWidth={STROKE * 0.9} />
    </Group>
  );
}

/**
 * O camaleão que se desenha enquanto a pessoa puxa a página: as folhas sobem do queixo, o rabo se enrola, a boca sorri e o olho abre.
 * Buscando, as cores andam pela pele, uma luz dá a volta e ele procura de um lado para o outro. No fim, pisca.
 */
export function PullFace({ gap, drawn, pull, busy, lap, done, top }: PullState & { top: number }) {
  const { dark, colors, modalities } = useTheme();
  const paint = COLORS.map((c) => modalities[c].color);

  const leaves = useDerivedValue(() => part(drawn.get(), 0, 0.62));
  const tail = useDerivedValue(() => part(drawn.get(), 0.4, 0.84));
  const smile = useDerivedValue(() => part(drawn.get(), 0.66, 0.92));
  const awake = useDerivedValue(() => (drawn.get() > 0.84 ? 1 : 0));
  const eye = useDerivedValue(() => {
    const wide = back(part(drawn.get(), 0.84, 1));
    const wink = there(part(done.get(), 0.1, 0.9));
    return [{ translateX: EYE.x }, { translateY: EYE.y }, { scaleX: Math.max(0.01, wide) }, { scaleY: Math.max(0.01, wide * (1 - 0.92 * wink)) }, { translateX: -EYE.x }, { translateY: -EYE.y }];
  });
  // Espera a luz dar a partida para começar a olhar em volta.
  const look = useDerivedValue(() => (busy.get() ? vec(EYE.x + Math.cos(lap.get() * Math.PI * 2) * 20, EYE.y - 6) : vec(PUPIL.x, PUPIL.y)));
  // O desenho das cores se repete a cada duas larguras, indo e voltando: a emenda da volta não aparece.
  const start = useDerivedValue(() => vec(EDGES.left - lap.get() * WIDE * 2, 0));
  const stop = useDerivedValue(() => vec(EDGES.right - lap.get() * WIDE * 2, 0));
  const glow = useDerivedValue(() => (dark ? 0.55 : 0) + (dark ? 0.45 : 0.4) * there(done.get()));

  /** Puxado além do ponto, ele estica como borracha. */
  const body = useDerivedValue(() => {
    const far = Math.min(1, Math.max(0, (pull.get() - TRIGGER) / 160));
    const pop = 0.1 * there(done.get());
    return [
      { translateX: WIDTH / 2 }, { translateY: HEIGHT / 2 }, { scale: UNIT },
      { translateY: CHIN - MIDDLE.y }, { scaleX: 1 - far * 0.07 + pop }, { scaleY: 1 + far * 0.2 + pop }, { translateX: -MIDDLE.x }, { translateY: -CHIN },
    ];
  });

  const place = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, gap.get() / 26)),
    transform: [{ translateY: Math.min(gap.get(), SLOT + 24) / 2 - HEIGHT / 2 }],
  }));

  const line = { start, stop, colors: paint, dark, glow };
  return (
    <Animated.View style={[styles.place, { top }, place]} aria-hidden>
      <Canvas style={styles.canvas}>
        <Group transform={body}>
          <Line {...line} path={LEFT} end={leaves} />
          <Line {...line} path={RIGHT} end={leaves} />
          <Line {...line} path={TAIL} end={tail} />
          <Line {...line} path={SMILE} end={smile} />
          <Comet path={LEFT} lap={lap} busy={busy} color={colors.text} halo={dark ? 0.6 : 0.2} />
          <Comet path={RIGHT} lap={lap} busy={busy} color={colors.text} halo={dark ? 0.6 : 0.2} />
          <Group transform={eye} opacity={awake}>
            <Circle cx={EYE.x} cy={EYE.y} r={EYE.r} color={colors.text} />
            <Circle c={look} r={PUPIL.r} color={colors.background} />
          </Group>
        </Group>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', alignSelf: 'center', width: WIDTH, height: HEIGHT, pointerEvents: 'none' },
  canvas: { flex: 1 },
});
