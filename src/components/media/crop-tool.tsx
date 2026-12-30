import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fit, largest, place, pull, quarter, ratioOf, RATIOS, settle, slide, turned, turnRight, whole, zoom, type Box, type Crop, type Point, type RatioId, type Size } from '@/media/crop';
import { cropOf, NO_SHAPE, shaped, type Shape } from '@/media/edit';
import { fonts, MIN_TOUCH, TIME } from '@/theme';
import { AngleDial } from './angle-dial';
import { Chip, DARK, IconButton, SaveButton, TopBar } from './bar';
import { useBack } from './leave';

/** Folga em volta do corte, para o dedo alcançar os cantos sem sair da tela. */
const PAD = 26;
/** Quão perto da borda o dedo pega nela. */
const GRAB = 28;

type Props = {
  size: Size;
  value: Shape;
  /** O que está sendo cortado, nas medidas da imagem original. */
  children: ReactNode;
  /** Vídeo não vira nem inclina. */
  turnable?: boolean;
  onDone: (shape: Shape) => void;
  onCancel: () => void;
};

/** Cortar, virar e endireitar. Nada se perde: a imagem inteira continua atrás do corte, e um toque volta a ela. */
export function CropTool(props: Props) {
  const [stage, setStage] = useState<Size | null>(null);
  const [shape, setShape] = useState(props.value);
  useBack(props.onCancel);
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <TopBar title="Cortar" onClose={props.onCancel} closeLabel="Cancelar o corte" right={<SaveButton label="Pronto" onPress={() => props.onDone(shape)} />} />
      <View style={styles.stage} onLayout={(e) => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {stage && <Stage key={`${stage.width}x${stage.height}`} {...props} stage={stage} shape={shape} setShape={setShape} />}
      </View>
      <View style={{ height: Math.max(insets.bottom, 10) }} />
    </View>
  );
}

function Stage({ size, children, turnable = true, stage: outer, shape, setShape }: Props & { stage: Size; shape: Shape; setShape: (update: (s: Shape) => Shape) => void }) {
  const reduce = useReduceMotion();
  // Embaixo da imagem ficam o voltar, a régua e as proporções.
  const stage = { width: outer.width, height: Math.max(120, outer.height - (turnable ? 140 : 88)) };
  const now = turned(size, shape.turns);
  const first = cropOf(shape, size);

  const crop = useSharedValue<Crop>(first);
  const base = useSharedValue<Crop>(first);
  const angle = useSharedValue(shape.angle);
  const turns = useSharedValue(shape.turns);
  const area = useSharedValue<Size>(now);
  const box = useSharedValue<Box>(fit(first.w / first.h, stage, PAD));
  const start = useSharedValue<{ crop: Crop; box: Box; side: Point }>({ crop: first, box: fit(first.w / first.h, stage, PAD), side: { x: 0, y: 0 } });
  const fixed = ratioOf(shape.ratio, now);

  /** Leva o quadro de volta ao meio, no maior tamanho que cabe. */
  const settleBox = (to: Crop) => {
    'worklet';
    const next = fit(to.w / to.h, stage, PAD);
    box.set(reduce ? next : withTiming(next, { duration: TIME.fade }));
  };
  const keep = (next: Crop) => setShape((s) => ({ ...s, base: next }));

  const hold = () => {
    'worklet';
    start.set({ crop: crop.get(), box: box.get(), side: { x: 0, y: 0 } });
  };
  const finish = () => {
    'worklet';
    base.set(crop.get());
    settleBox(crop.get());
    scheduleOnRN(keep, crop.get());
  };
  const drag = Gesture.Pan()
    .maxPointers(1)
    .minDistance(2)
    .onBegin((e) => {
      const b = box.get();
      const near = e.x > b.x - GRAB && e.x < b.x + b.width + GRAB && e.y > b.y - GRAB && e.y < b.y + b.height + GRAB;
      const x = Math.abs(e.x - b.x) < GRAB ? -1 : Math.abs(e.x - b.x - b.width) < GRAB ? 1 : 0;
      const y = Math.abs(e.y - b.y) < GRAB ? -1 : Math.abs(e.y - b.y - b.height) < GRAB ? 1 : 0;
      start.set({ crop: crop.get(), box: b, side: near ? { x, y } : { x: 0, y: 0 } });
    })
    .onUpdate((e) => {
      const s = start.get();
      const k = s.crop.w / s.box.width;
      if (s.side.x === 0 && s.side.y === 0) {
        crop.set(slide(s.crop, e.translationX * k, e.translationY * k, area.get(), angle.get()));
        return;
      }
      const next = pull(s.crop, s.side, e.translationX * k, e.translationY * k, area.get(), angle.get(), fixed);
      const width = next.w / k;
      const height = next.h / k;
      crop.set(next);
      box.set({
        x: s.box.x + (s.side.x === -1 ? s.box.width - width : s.side.x === 0 ? (s.box.width - width) / 2 : 0),
        y: s.box.y + (s.side.y === -1 ? s.box.height - height : s.side.y === 0 ? (s.box.height - height) / 2 : 0),
        width,
        height,
      });
    })
    .onEnd(finish);
  const pinch = Gesture.Pinch()
    .onStart(hold)
    .onUpdate((e) => crop.set(zoom(start.get().crop, 1 / Math.max(0.05, e.scale), area.get(), angle.get())))
    .onEnd(finish);

  /** Troca o corte de uma vez, pelos botões. */
  const put = (next: Shape) => {
    const to = cropOf(next, size);
    turns.set(next.turns);
    area.set(turned(size, next.turns));
    angle.set(next.angle);
    base.set(next.base ?? whole(turned(size, next.turns)));
    crop.set(to);
    const spot = fit(to.w / to.h, stage, PAD);
    box.set(next.turns !== shape.turns || reduce ? spot : withTiming(spot, { duration: TIME.fade }));
    setShape(() => next);
  };
  const choose = (ratio: RatioId) => {
    haptic.select();
    put({ ...shape, ratio, base: ratio === 'free' ? crop.get() : largest(now, ratioOf(ratio, now), shape.angle, ratio === 'original' ? undefined : crop.get()) });
  };
  const turn = () => {
    const after = turned(size, shape.turns + 1);
    const flat = ratioOf(shape.ratio, after);
    const right = turnRight(crop.get(), now);
    put({ ...shape, turns: (shape.turns + 1) % 4, base: flat === null ? right : largest(after, flat, shape.angle, right) });
  };
  const tilt = (next: number) => {
    const to = settle(base.get(), now, next);
    crop.set(to);
    setShape((s) => ({ ...s, angle: next, base: base.get() }));
  };

  const outside = useDerivedValue(() => place(box.get(), crop.get(), angle.get()));
  const spin = useDerivedValue(() => quarter(turns.get(), size));
  const shade = useDerivedValue(() => {
    const b = box.get();
    return `M0 0H${stage.width}V${stage.height}H0ZM${b.x} ${b.y}V${b.y + b.height}H${b.x + b.width}V${b.y}Z`;
  });
  const grid = useDerivedValue(() => {
    const { x, y, width: w, height: h } = box.get();
    let d = `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
    for (const t of [1 / 3, 2 / 3]) d += `M${x + w * t} ${y}V${y + h}M${x} ${y + h * t}H${x + w}`;
    return d;
  });
  const corners = useDerivedValue(() => {
    const { x, y, width: w, height: h } = box.get();
    const n = Math.min(20, w / 3, h / 3);
    return `M${x} ${y + n}V${y}H${x + n}M${x + w - n} ${y}H${x + w}V${y + n}M${x + w} ${y + h - n}V${y + h}H${x + w - n}M${x + n} ${y + h}H${x}V${y + h - n}`;
  });
  const changed = shaped(shape, size);
  return (
    <>
      <GestureDetector gesture={Gesture.Simultaneous(drag, pinch)}>
        <View style={{ height: stage.height }} collapsable={false} accessible accessibilityRole="image" accessibilityLabel="Arraste a imagem ou os cantos para cortar">
          <Canvas style={styles.canvas}>
            <Group transform={outside}>
              <Group transform={spin}>{children}</Group>
            </Group>
            <Path path={shade} color="rgba(11, 12, 13, 0.68)" />
            <Path path={grid} style="stroke" strokeWidth={0.75} color="rgba(255, 255, 255, 0.45)" />
            <Path path={corners} style="stroke" strokeWidth={3} strokeCap="round" strokeJoin="round" color="#ffffff" />
          </Canvas>
        </View>
      </GestureDetector>
      <View style={styles.back}>
        {changed && (
          <Tap style={styles.backButton} hitSlop={8} onPress={() => put(NO_SHAPE)} accessibilityLabel="Voltar ao original">
            <Text style={styles.backText}>Voltar ao original</Text>
          </Tap>
        )}
      </View>
      {turnable && (
        <View style={styles.dial}>
          <IconButton icon="rotate-right" label="Virar para a direita" onPress={turn} />
          <AngleDial angle={angle} shown={shape.angle} onChange={tilt} />
          <View style={styles.even} />
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.ratios} contentContainerStyle={styles.ratiosIn}>
        {RATIOS.map(({ id, label }) => (
          <Chip key={id} label={label} selected={shape.ratio === id} onPress={() => choose(id)} />
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: DARK.background },
  stage: { flex: 1 },
  canvas: { flex: 1 },
  back: { height: 40, alignItems: 'center', justifyContent: 'center' },
  backButton: { height: 30, paddingHorizontal: 12, justifyContent: 'center' },
  backText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: DARK.action },
  dial: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8, width: '100%', maxWidth: 480, alignSelf: 'center' },
  even: { width: MIN_TOUCH },
  ratios: { flexGrow: 0, height: 48 },
  ratiosIn: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
});
