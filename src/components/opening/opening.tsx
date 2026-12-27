import { BlurMask, Canvas, Circle, Fill, Group, LinearGradient, Path, RoundedRect, SweepGradient, vec } from '@shopify/react-native-skia';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Pressable } from '@/components/pressable';
import { back, both, lerp, out, part, shake, there } from '@/components/streak/pace';
import { haptic } from '@/lib/haptics';
import { BEAT, CUT, EDGES, EYE, GLASS, LEAVES, LEFT, MIDDLE, NIGHT, PUPIL, RAINBOW, RIGHT, SMILE, SPREAD, TAIL, UNIT } from './drawing';

type Clock = SharedValue<number>;

/** Quanto o peso puxa para baixo (ou ele empurra para cima) em cada instante. */
function lift(t: number): number {
  'worklet';
  if (t < BEAT.low) return 26 * out(part(t, BEAT.slam, BEAT.low));
  if (t < BEAT.high) return lerp(26, -30, both(part(t, BEAT.low, BEAT.high)));
  return -30 * (1 - both(part(t, BEAT.high, BEAT.rest)));
}

/** A luz correndo por um lado do rosto, com a ponta mais quente. */
function Tube({ path, clock }: { path: string; clock: Clock }) {
  const end = useDerivedValue(() => both(part(clock.get(), 40, BEAT.lit)));
  const tip = useDerivedValue(() => Math.max(0, end.get() - 0.09));
  const on = useDerivedValue(() => (end.get() > 0.004 ? 1 : 0));
  const hot = useDerivedValue(() => (end.get() > 0.004 ? 1 - part(clock.get(), BEAT.lit - 40, BEAT.lit + 140) : 0));
  const line = { path, style: 'stroke', strokeJoin: 'round', strokeCap: 'round', end } as const;
  return (
    <>
      <Group opacity={on}>
        <Path {...line} strokeWidth={22} opacity={0.8}>
          <Rainbow />
          <BlurMask blur={11} style="normal" />
        </Path>
        <Path {...line} strokeWidth={13}>
          <Rainbow />
        </Path>
        <Path {...line} strokeWidth={6} color="#ffffff" opacity={0.95} />
      </Group>
      <Group opacity={hot}>
        <Path {...line} start={tip} strokeWidth={34} color="#ffffff" opacity={0.7}>
          <BlurMask blur={16} style="normal" />
        </Path>
        <Path {...line} start={tip} strokeWidth={13} color="#ffffff" />
      </Group>
    </>
  );
}

const Rainbow = () => <LinearGradient start={vec(EDGES.left, 0)} end={vec(EDGES.right, 0)} colors={RAINBOW} positions={SPREAD} />;

/** A pele muda de cor como a de um camaleão: a onda sobe do queixo, com as cores ainda andando. */
function Skin({ clock }: { clock: Clock }) {
  const r = useDerivedValue(() => 400 * out(part(clock.get(), BEAT.skin, BEAT.skin + 420)));
  const slide = useDerivedValue(() => 520 * (1 - out(part(clock.get(), BEAT.skin, BEAT.slam + 60))));
  const start = useDerivedValue(() => vec(EDGES.left - slide.get(), 0));
  const end = useDerivedValue(() => vec(EDGES.right - slide.get(), 0));
  const wave = useDerivedValue(() => there(part(clock.get(), BEAT.skin, BEAT.skin + 420)));
  const halo = useDerivedValue(() => 0.42 * part(clock.get(), BEAT.lit, BEAT.lit + 260) + 0.4 * there(part(clock.get(), BEAT.slam - 10, BEAT.slam + 260)));
  return (
    <>
      <Path path={LEAVES} opacity={halo}>
        <Rainbow />
        <BlurMask blur={30} style="normal" />
      </Path>
      <Path path={LEAVES} color={GLASS.fill} />
      <Group clip={LEAVES}>
        <Circle cx={MIDDLE.x} cy={630} r={r}>
          <LinearGradient start={start} end={end} colors={RAINBOW} positions={SPREAD} mode="mirror" />
        </Circle>
        <Circle cx={MIDDLE.x} cy={630} r={r} style="stroke" strokeWidth={30} color="#ffffff" opacity={wave}>
          <BlurMask blur={12} style="normal" />
        </Circle>
      </Group>
    </>
  );
}

/** Espiral, boca e olho: recortes escuros na pele. Ele aperta o olho no esforço e sorri quando sobe. */
function Features({ clock, idle }: { clock: Clock; idle: Clock }) {
  const curl = useDerivedValue(() => both(part(clock.get(), BEAT.eye - 60, BEAT.slam - 60)));
  const curled = useDerivedValue(() => (curl.get() > 0.004 ? 1 : 0));
  const smile = useDerivedValue(() => out(part(clock.get(), BEAT.low + 40, BEAT.high)));
  const smiling = useDerivedValue(() => (smile.get() > 0.004 ? 1 : 0));
  const lid = useDerivedValue(() => {
    const t = clock.get();
    const effort = 0.5 * (out(part(t, BEAT.slam - 20, BEAT.slam + 60)) - out(part(t, BEAT.low + 60, BEAT.high)));
    const wink = there(part(idle.get(), 0.86, 0.94));
    return Math.max(0.04, back(part(t, BEAT.eye, BEAT.eye + 190)) - effort) * (1 - 0.94 * wink);
  });
  const eye = useDerivedValue(() => [{ translateX: EYE.x }, { translateY: EYE.y }, { scaleY: lid.get() }, { translateX: -EYE.x }, { translateY: -EYE.y }]);
  const awake = useDerivedValue(() => (clock.get() > BEAT.eye ? 1 : 0));
  // Olha para a anilha que vem de um lado, para a do outro, e depois para a pessoa.
  const look = useDerivedValue(() => {
    const t = clock.get();
    const left = out(part(t, BEAT.eye + 90, BEAT.eye + 200));
    const right = both(part(t, BEAT.eye + 240, BEAT.slam - 20));
    const you = both(part(t, BEAT.low + 60, BEAT.high));
    const bored = Math.sin(idle.get() * Math.PI * 2) * 14;
    return vec(lerp(lerp(lerp(EYE.x, EYE.x - 23, left), EYE.x + 23, right), PUPIL.x, you) + bored, lerp(EYE.y, PUPIL.y, you));
  });
  const line = { style: 'stroke', strokeWidth: 15.5, strokeCap: 'round', strokeJoin: 'round', color: CUT, start: 0 } as const;
  return (
    <>
      <Group clip={LEAVES}>
        <Path {...line} path={TAIL} end={curl} opacity={curled} />
        <Path {...line} path={SMILE} end={smile} opacity={smiling} />
      </Group>
      <Group transform={eye} opacity={awake}>
        <Circle cx={EYE.x} cy={EYE.y} r={EYE.r} color={CUT} />
        <Circle c={look} r={PUPIL.r} color="#ffffff" opacity={0.6}>
          <BlurMask blur={10} style="normal" />
        </Circle>
        <Circle c={look} r={PUPIL.r} color="#ffffff" />
      </Group>
    </>
  );
}

const PLATES = [
  { x: 745, y: 298, w: 76, h: 428 },
  { x: 867, y: 417, w: 41, h: 190 },
];

/** Um lado da barra: duas anilhas de luz branca. Atrasam um pouco no sobe e desce, como barra que enverga. */
function Plates({ side, clock }: { side: 1 | -1; clock: Clock }) {
  const transform = useDerivedValue(() => {
    const t = clock.get();
    const far = 520 * (1 - part(t, BEAT.plates, BEAT.slam) ** 2) + 26 * shake(t - BEAT.slam, 60, 26);
    return [{ translateX: MIDDLE.x }, { scaleX: side }, { translateX: far - MIDDLE.x }, { translateY: lift(t - 28) * 1.3 }];
  });
  const opacity = useDerivedValue(() => (clock.get() > BEAT.plates ? 1 : 0));
  return (
    <Group transform={transform} opacity={opacity}>
      {PLATES.map((p) => {
        const box = { x: p.x, y: p.y, width: p.w, height: p.h, r: 11 };
        return (
          <Group key={p.x}>
            <RoundedRect {...box} color="#ffffff" opacity={0.42}>
              <BlurMask blur={16} style="normal" />
            </RoundedRect>
            <RoundedRect {...box} color="#dde2e8" />
            <RoundedRect {...box} color="#ffffff" style="stroke" strokeWidth={12} />
          </Group>
        );
      })}
    </Group>
  );
}

/** Faísca que pula quando a anilha encosta. */
function Spark({ i, clock }: { i: number; clock: Clock }) {
  const side = i % 2 ? 1 : -1;
  const angle = -1.25 + ((i * 37) % 100) / 42;
  const far = 90 + ((i * 53) % 90);
  const k = useDerivedValue(() => part(clock.get(), BEAT.slam, BEAT.slam + 380));
  const c = useDerivedValue(() => {
    const d = far * out(k.get());
    return vec(MIDDLE.x + side * (212 + Math.cos(angle) * d * 0.55), 490 + Math.sin(angle) * d * 1.9 + 60 * k.get() ** 2);
  });
  const r = useDerivedValue(() => (k.get() > 0 && k.get() < 1 ? (8 + (i % 3) * 3) * (1 - k.get()) : 0));
  return <Circle c={c} r={r} color={i % 4 < 2 ? '#ffffff' : side < 0 ? RAINBOW[0]! : RAINBOW[4]!} />;
}

type Props = {
  /** O app já pode aparecer. Enquanto não pode, ele espera olhando em volta. */
  ready: boolean;
  onDone: () => void;
};

/**
 * A abertura do app, em 2,2 segundos. Começa na mesma imagem que o celular mostra ao abrir, com os tubos apagados:
 * a luz corre, o camaleão muda de cor, abre o olho, recebe as anilhas, faz uma repetição e a pessoa entra no app
 * pela pupila dele. O app carrega por trás. Um toque pula para o fim.
 */
export function Opening({ ready, onDone }: Props) {
  const screen = useWindowDimensions();
  const [size, setSize] = useState({ width: screen.width, height: screen.height });
  const { width, height } = size;
  const clock = useSharedValue(0);
  const idle = useSharedValue(0);
  const [arrived, setArrived] = useState(false);
  const thud = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    // Espera o primeiro desenho sair para tirar a imagem do sistema: as duas são iguais, e a troca não aparece.
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        SplashScreen.hideAsync().catch(() => {});
        thud.current = setTimeout(haptic.tap, BEAT.slam);
        clock.set(
          withTiming(BEAT.dive, { duration: BEAT.dive, easing: Easing.linear }, (finished) => {
            if (finished) scheduleOnRN(setArrived, true);
          }),
        );
      }),
    );
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(thud.current);
    };
  }, [clock]);

  useEffect(() => {
    if (!arrived) return;
    if (!ready) {
      idle.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1));
      return;
    }
    idle.set(0);
    clock.set(
      withTiming(BEAT.end, { duration: BEAT.end - BEAT.dive, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [arrived, ready, clock, idle, onDone]);

  const skip = () => {
    if (arrived) return;
    clearTimeout(thud.current);
    clock.set(
      withTiming(BEAT.dive, { duration: 140 }, (finished) => {
        if (finished) scheduleOnRN(setArrived, true);
      }),
    );
  };

  const dive = useDerivedValue(() => part(clock.get(), BEAT.dive, BEAT.end));
  /** Onde a pupila está na tela. No mergulho, ela vai para o meio. */
  const pupil = useDerivedValue(() => {
    const rest = 1 - both(part(dive.get(), 0.05, 0.75));
    return vec(width / 2 + (PUPIL.x - MIDDLE.x) * UNIT * rest, height / 2 + (PUPIL.y - MIDDLE.y) * UNIT * rest);
  });
  /** O rosto inteiro. No mergulho, tudo cresce em volta da pupila. */
  const face = useDerivedValue(() => {
    const k = dive.get();
    const scale = UNIT * (1 - 0.07 * there(part(k, 0, 0.3)) + 7 * k ** 3);
    const { x, y } = pupil.get();
    return [{ translateX: x }, { translateY: y }, { scale }, { translateX: -PUPIL.x }, { translateY: -PUPIL.y }];
  });
  /** Só o rosto amassa e estica: o queixo é o pé da mola. */
  const body = useDerivedValue(() => {
    const t = clock.get();
    const y = lift(t);
    const hit = 0.05 * there(part(t, BEAT.slam - 10, BEAT.slam + 130));
    return [
      { translateY: y }, { translateX: MIDDLE.x }, { translateY: 608 }, { scaleX: 1 + y / 520 - hit }, { scaleY: 1 - y / 330 + hit },
      { translateX: -MIDDLE.x }, { translateY: -608 },
    ];
  });
  const hole = useDerivedValue(() => {
    const k = part(dive.get(), 0.2, 1);
    return (Math.hypot(width, height) / 2 + 40) * k ** 2.4;
  });
  const rim = useDerivedValue(() => 6 + hole.get() * 0.1);
  const shine = useDerivedValue(() => (hole.get() > 0 ? 1 - part(dive.get(), 0.82, 1) : 0));
  /** Segura o fundo até o desenho estar de pé. Depois sai, porque a janela do app se abre por ali. */
  const wall = useAnimatedStyle(() => ({ opacity: clock.get() < BEAT.skin ? 1 : 0 }));

  return (
    <Pressable
      style={styles.layer}
      onPress={skip}
      accessible={false}
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width !== width || layout.height !== height) setSize({ width: layout.width, height: layout.height });
      }}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: NIGHT }, wall]} />
      <Canvas style={styles.canvas}>
        <Fill color={NIGHT} />
        <Group transform={face}>
          <Plates side={-1} clock={clock} />
          <Plates side={1} clock={clock} />
          <Group transform={body}>
            <Path path={LEAVES} color={GLASS.line} style="stroke" strokeWidth={GLASS.width} strokeJoin="round" />
            <Skin clock={clock} />
            <Features clock={clock} idle={idle} />
            <Tube path={LEFT} clock={clock} />
            <Tube path={RIGHT} clock={clock} />
          </Group>
          {Array.from({ length: 12 }, (_, i) => (
            <Spark key={i} i={i} clock={clock} />
          ))}
        </Group>
        <Circle c={pupil} r={hole} blendMode="clear" />
        <Group opacity={shine}>
          <Circle c={pupil} r={hole} style="stroke" strokeWidth={rim}>
            <SweepGradient c={pupil} colors={[...RAINBOW, RAINBOW[0]!]} />
            <BlurMask blur={14} style="normal" />
          </Circle>
          <Circle c={pupil} r={hole} style="stroke" strokeWidth={4} color="#ffffff" />
        </Group>
      </Canvas>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: 10 },
  canvas: { ...StyleSheet.absoluteFill },
});
