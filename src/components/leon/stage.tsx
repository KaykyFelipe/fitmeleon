import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Canvas, ClipOp, createPicture, Picture, Skia, type SkPicture } from '@shopify/react-native-skia';
import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { Reveal } from '@/components/onboarding/reveal';
import { newKit, type Kit } from '@/leon/brushes';
import { drawScene } from '@/leon/draw';
import { advance, finish, newLeon, perform, type Cue, type Leon, type Place } from '@/leon/engine';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, useTheme } from '@/theme';

type Box = ComponentRef<typeof View>;
/** Ícone e texto que ficam por cima do desenho, como o nome da refeição em um bloco. */
export type Tag = { icon: ComponentProps<typeof MaterialCommunityIcons>['name']; text: string; x: number; y: number; width: number };

type Stage = {
  /** Entrega um roteiro. `fresh` larga o que faltava do anterior. */
  act: (cues: Cue[], fresh?: boolean) => void;
  /** A área toda em que ele anda. Os lugares são medidos a partir dela. */
  tag: (tags: Tag[]) => void;
  root: RefObject<Box | null>;
  /** Quanto a tela rolou: ele fica junto do que estava embaixo dele. */
  scroll: SharedValue<number>;
  /** Algo mudou de lugar, como quando o teclado abre: quem marcou um ponto mede de novo. */
  moved: () => void;
  onMoved: (measure: () => void) => () => void;
};
const StageContext = createContext<Stage | null>(null);

export function useLeon(): Stage {
  const stage = useContext(StageContext);
  if (!stage) throw new Error('useLeon precisa estar dentro de <LeonStage>.');
  return stage;
}

/** Até 60 quadros por segundo. Nas telas de 120, o dobro gastaria bateria sem aparecer. */
const FRAME = 1000 / 70;

/** O palco do Leon: ele vive por cima das telas e pula de uma para a outra, sem sumir no caminho. */
export function LeonStage({ children, header = 0 }: { children: ReactNode; /** Altura do topo fixo: rolando a tela, ele some por baixo dele, como o resto. */ header?: number }) {
  const reduce = useReduceMotion();
  const { colors, dark } = useTheme();
  const styles = useStyles();
  const [tags, setTags] = useState<Tag[]>([]);
  const root = useRef<Box>(null);
  const measures = useRef(new Set<() => void>());
  const [empty] = useState<SkPicture>(() => createPicture(() => {}));
  const picture = useSharedValue(empty);
  const leon = useSharedValue<Leon | null>(null);
  const kit = useSharedValue<Kit | null>(null);
  const scroll = useSharedValue(0);
  const wait = useSharedValue(0);

  const show = () => {
    'worklet';
    const [l, brushes] = [leon.get(), kit.get()];
    if (!l || !brushes) return;
    const y = scroll.get();
    picture.set(
      createPicture((canvas) => {
        if (y > 0) canvas.clipRect(Skia.XYWHRect(-100, header, 3000, 5000), ClipOp.Intersect, false);
        canvas.translate(0, -y);
        drawScene(canvas, brushes, l, dark);
      }),
    );
  };

  useFrameCallback(({ timeSincePreviousFrame }) => {
    const l = leon.get();
    if (!l || reduce) return;
    const spent = wait.get() + (timeSincePreviousFrame ?? 0);
    wait.set(spent);
    if (spent < FRAME) return;
    wait.set(0);
    advance(l, spent / 1000);
    show();
  });

  // Parado, o desenho só muda quando a tela rola ou troca de modo.
  useEffect(() => {
    if (reduce) scheduleOnUI(show);
  });

  const [stage] = useState(() => ({
    moved: () => measures.current.forEach((measure) => measure()),
    onMoved: (measure: () => void) => {
      measures.current.add(measure);
      return () => void measures.current.delete(measure);
    },
  }));

  const act = (cues: Cue[], fresh = false) => {
    scheduleOnUI(() => {
      'worklet';
      if (!leon.get()) {
        leon.set(newLeon());
        kit.set(newKit());
      }
      const l = leon.get()!;
      perform(l, cues, fresh);
      if (!reduce) return;
      finish(l);
      show();
    });
  };

  return (
    <StageContext.Provider value={{ act, tag: setTags, root, scroll, ...stage }}>
      <View ref={root} style={styles.root} collapsable={false}>
        {children}
        <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
          <Canvas style={StyleSheet.absoluteFill}>
            <Picture picture={picture} />
          </Canvas>
          {tags.map((t) => (
            <Reveal key={t.icon} pop style={[styles.tag, { left: t.x - t.width / 2, top: t.y, width: t.width }]}>
              <MaterialCommunityIcons name={t.icon} size={Math.min(34, t.width * 0.5)} color={colors.ink} />
              <Text style={styles.tagText} maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit>
                {t.text}
              </Text>
            </Reveal>
          ))}
        </View>
      </View>
    </StageContext.Provider>
  );
}

/** Tempo do salto de uma tela para a outra. Os roteiros contam a partir da chegada. */
export const ARRIVE = 0.75;

type SpotProps = {
  size: number;
  /** O que ele faz ao chegar, em segundos a partir da chegada. */
  cues?: Cue[] | ((place: Place) => Cue[]);
  /** Altura reservada para ele. Sem ela, a dele. */
  height?: number;
  onPlace?: (place: Place) => void;
  spin?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Um lugar para o Leon na tela: ele pula até aqui e fica com os pés no fim desta caixa. */
export function LeonSpot({ size, cues, height = size, onPlace, spin, style }: SpotProps) {
  const { act, root, scroll, onMoved } = useLeon();
  const spot = useRef<Box>(null);
  const placed = useRef<Place | null>(null);

  const measure = () => {
    if (!root.current) return;
    spot.current?.measureLayout(root.current, (x, y, width, tall) => {
      const place = { x: x + width / 2, y: y + tall + scroll.get(), size };
      const last = placed.current;
      if (width === 0 || (last && Math.abs(last.x - place.x) + Math.abs(last.y - place.y) < 1)) return;
      placed.current = place;
      onPlace?.(place);
      if (last) return act([{ do: 'glide', to: place, time: 0.2 }]);
      const after = typeof cues === 'function' ? cues(place) : (cues ?? []);
      act([{ do: 'jump', at: 0.15, to: place, time: ARRIVE - 0.15, high: Math.max(90, size), spin }, { do: 'face', at: ARRIVE - 0.1, face: 'calm' }, ...after.map((c) => ({ ...c, at: (c.at ?? 0) + ARRIVE }))], true);
    });
  };
  const latest = useRef(measure);
  useEffect(() => {
    latest.current = measure;
  });
  useEffect(() => onMoved(() => latest.current()), [onMoved]);

  return <View ref={spot} collapsable={false} onLayout={measure} style={[{ height, width: size * 1.25, alignSelf: 'center' }, style]} aria-hidden />;
}

const useStyles = themed(({ colors }) => ({
  root: { flex: 1 },
  tag: { position: 'absolute', alignItems: 'center', gap: 2 },
  tagText: { fontFamily: fonts.title, fontSize: 18, color: colors.ink },
}));
