import { Canvas, DashPathEffect, Group, RoundedRect, useFonts as useFaces, useImage } from '@shopify/react-native-skia';
import { useFonts } from 'expo-font';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { fit, hit, place, quarter, toImage, type Size, type Spot, type View as Look } from '@/media/crop';
import { cropOf, edited, NO_EDIT, strokeStart, strokeTo, type PhotoEdit, type TextMark } from '@/media/edit';
import { EXTRA_FACES, FACES } from '@/media/faces';
import { fonts } from '@/theme';
import { DARK, IconButton, Inks, INKS, SaveButton, Tool, Tools, TopBar } from './bar';
import { CropTool } from './crop-tool';
import { useBack, useLeave } from './leave';
import { renderPhoto } from './render';
import { PhotoScene, spotOf, type Moving } from './scene';
import { TypeText, type Written } from './type-text';

type Photo = Size & { uri: string };
type Props = {
  photo: Photo;
  edit: PhotoEdit;
  /** Sem o arquivo novo, a foto voltou a ser a original. */
  onDone: (edit: PhotoEdit, made: Photo | null) => void;
  onClose: () => void;
};

/** Grossura do traço, em parte da largura da foto como aparece. */
const NIBS = [0.006, 0.013, 0.026, 0.05];
const NIB_NAMES = ['Fino', 'Médio', 'Grosso', 'Bem grosso'];
let marks = 0;
const newId = () => `m${(marks += 1)}`;

/** Editar a foto do post: cortar, escrever e desenhar. A original fica guardada, e cada passo se desfaz. */
export function PhotoEditor({ photo, edit: first, onDone, onClose }: Props) {
  const [failed, setFailed] = useState(false);
  const image = useImage(photo.uri, () => setFailed(true));
  const faces = useFaces(FACES);
  useFonts(EXTRA_FACES);
  const size = useMemo(() => ({ width: photo.width, height: photo.height }), [photo.height, photo.width]);

  const [steps, setSteps] = useState<PhotoEdit[]>([first]);
  const edit = steps[steps.length - 1];
  const [stage, setStage] = useState<Size | null>(null);
  const [mode, setMode] = useState<'move' | 'draw' | 'crop'>('move');
  const [picked, setPicked] = useState<string | null>(null);
  const [writing, setWriting] = useState<{ id: string | null; value: Written } | null>(null);
  const [ink, setInk] = useState(INKS[2]);
  const [nib, setNib] = useState(1);
  const [erase, setErase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const step = (patch: Partial<PhotoEdit>) => {
    setMessage(null);
    setSteps((all) => [...all, { ...all[all.length - 1], ...patch }]);
  };
  const undo = () => {
    haptic.tap();
    setPicked(null);
    setSteps((all) => (all.length > 1 ? all.slice(0, -1) : all));
  };

  const { leave, question } = useLeave(steps.length > 1 && !busy, onClose);
  const back = mode === 'move' ? leave : () => setMode('move');
  useBack(back);

  const crop = cropOf(edit, size);
  const box = stage ? fit(crop.w / crop.h, stage) : null;
  const look: Look | null = box && { box, crop, angle: edit.angle, turns: edit.turns, size };
  /** Um ponto da tela, em pontos da foto. */
  const unit = box ? crop.w / box.width : 1;
  const spots: Spot[] = faces ? edit.texts.map((t) => spotOf(t, faces)) : [];
  const width = NIBS[nib] * crop.w * (erase ? 1.6 : 1);

  const moving = useSharedValue<Moving>(null);
  const line = useSharedValue('');
  const last = useSharedValue({ x: 0, y: 0 });
  // O passo novo já está na tela: o que estava no dedo pode soltar.
  useEffect(() => {
    moving.set(null);
    line.set('');
  }, [edit, line, moving]);

  const move = (now: NonNullable<Moving>) =>
    step({
      texts: edit.texts.map((t) => (t.id === now.id ? { ...t, x: t.x + now.x, y: t.y + now.y, turn: t.turn + now.turn, size: t.size * now.scale, room: t.room * now.scale } : t)),
    });
  const draw = (d: string) => step({ strokes: [...edit.strokes, { id: newId(), d, color: ink, width, erase }] });
  const tapped = (id: string | null) => {
    if (id !== null && id === picked) {
      const { text, font, color } = edit.texts.find((t) => t.id === id)!;
      setWriting({ id, value: { text, font, color } });
    } else {
      if (id !== null) haptic.select();
      setPicked(id);
    }
  };
  const write = ({ text, font, color }: Written) => {
    const id = writing?.id ?? null;
    setWriting(null);
    if (text === '') {
      if (id !== null) step({ texts: edit.texts.filter((t) => t.id !== id) });
      return setPicked(null);
    }
    if (id !== null) return step({ texts: edit.texts.map((t) => (t.id === id ? { ...t, text, font, color } : t)) });
    const center = look ? toImage({ x: look.box.x + look.box.width / 2, y: look.box.y + look.box.height / 2 }, look) : { x: size.width / 2, y: size.height / 2 };
    // Reto na tela, mesmo com a foto virada ou inclinada.
    const mark: TextMark = { id: newId(), text, font, color, size: crop.w * 0.085, ...center, turn: -(edit.angle + edit.turns * 90), room: crop.w * 0.92 };
    step({ texts: [...edit.texts, mark] });
    setPicked(mark.id);
  };

  // Mexer nos textos: um dedo arrasta, dois mudam o tamanho e giram.
  const still = { x: 0, y: 0, scale: 1, turn: 0 };
  const drag = Gesture.Pan()
    .maxPointers(1)
    .minDistance(4)
    .onStart((e) => {
      if (!look) return;
      const id = hit(toImage({ x: e.x - e.translationX, y: e.y - e.translationY }, look), spots, 14 * unit);
      if (id === null) return;
      moving.set({ id, ...still });
      scheduleOnRN(setPicked, id);
    })
    .onUpdate((e) => {
      const m = moving.get();
      if (!m || !look) return;
      const a = toImage({ x: e.x - e.translationX, y: e.y - e.translationY }, look);
      const b = toImage({ x: e.x, y: e.y }, look);
      moving.set({ ...m, x: b.x - a.x, y: b.y - a.y });
    })
    .onEnd(() => {
      const m = moving.get();
      if (m) scheduleOnRN(move, m);
    });
  const pinch = Gesture.Pinch()
    .onStart(() => {
      if (picked !== null) moving.set({ id: picked, ...still });
    })
    .onUpdate((e) => {
      const m = moving.get();
      if (m) moving.set({ ...m, scale: Math.max(0.3, Math.min(6, e.scale)) });
    })
    .onEnd(() => {
      const m = moving.get();
      if (m) scheduleOnRN(move, m);
    });
  const spin = Gesture.Rotation().onUpdate((e) => {
    const m = moving.get();
    if (m) moving.set({ ...m, turn: (e.rotation * 180) / Math.PI });
  });
  const tap = Gesture.Tap().onEnd((e) => {
    if (look) scheduleOnRN(tapped, hit(toImage({ x: e.x, y: e.y }, look), spots, 14 * unit));
  });

  // Desenhar.
  const pen = Gesture.Pan()
    .maxPointers(1)
    .minDistance(0)
    .onBegin((e) => {
      if (!look) return;
      const p = toImage({ x: e.x, y: e.y }, look);
      last.set(p);
      line.set(strokeStart(p.x, p.y));
    })
    .onUpdate((e) => {
      if (!look) return;
      const p = toImage({ x: e.x, y: e.y }, look);
      const l = last.get();
      if (Math.hypot(p.x - l.x, p.y - l.y) < 2 * unit) return;
      line.set(line.get() + strokeTo(l, p));
      last.set(p);
    })
    .onFinalize(() => {
      if (line.get() !== '') scheduleOnRN(draw, line.get());
    });
  const touch = mode === 'draw' ? pen : Gesture.Race(Gesture.Simultaneous(drag, Gesture.Simultaneous(pinch, spin)), tap);

  const save = async () => {
    if (!image) return;
    setBusy(true);
    setMessage(null);
    try {
      onDone(edit, edited(edit, size) ? await renderPhoto(image, size, edit, faces) : null);
    } catch {
      setMessage('Não deu para guardar a foto. Tente de novo.');
      setBusy(false);
    }
  };

  const chosen = spots.find((s) => s.id === picked);
  const outline = useDerivedValue(() => {
    const m = moving.get();
    if (!chosen) return [];
    const now = m?.id === chosen.id ? m : null;
    return [{ translateX: chosen.x + (now?.x ?? 0) }, { translateY: chosen.y + (now?.y ?? 0) }, { rotate: ((chosen.turn + (now?.turn ?? 0)) * Math.PI) / 180 }, { scale: now?.scale ?? 1 }];
  });
  const scene = (still: boolean) =>
    image && (
      <PhotoScene
        image={image} size={size} strokes={edit.strokes} texts={edit.texts} faces={faces} hidden={writing?.id}
        {...(!still && { moving, drawing: mode === 'draw' ? { d: line, color: ink, width, erase } : undefined })}
      />
    );

  if (mode === 'crop' && image) {
    return (
      <CropTool
        size={size} value={edit} onCancel={() => setMode('move')}
        onDone={(shape) => {
          step(shape);
          setMode('move');
        }}>
        {scene(true)}
      </CropTool>
    );
  }
  const changed = edited(edit, size);
  return (
    <View style={styles.screen}>
      <TopBar
        onClose={back} back={mode === 'draw' ? 'chevron-left' : 'close'} closeLabel={mode === 'draw' ? 'Terminar o desenho' : 'Fechar sem salvar'}
        left={<IconButton icon="undo-variant" label="Desfazer" onPress={undo} disabled={steps.length < 2} />}
        right={
          <>
            {chosen && mode === 'move' && (
              <IconButton
                icon="trash-can-outline" label="Apagar o texto" color={DARK.danger}
                onPress={() => {
                  step({ texts: edit.texts.filter((t) => t.id !== picked) });
                  setPicked(null);
                }}
              />
            )}
            {mode === 'move' ? <SaveButton busy={busy} onPress={save} /> : <SaveButton label="Pronto" onPress={() => setMode('move')} />}
          </>
        }
      />
      <View style={styles.stage} onLayout={(e) => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {failed ? (
          <Text style={styles.failed}>Não deu para abrir essa foto.</Text>
        ) : !image || !look ? (
          <ActivityIndicator color={DARK.action} />
        ) : (
          <GestureDetector gesture={touch}>
            <View style={StyleSheet.absoluteFill} collapsable={false} accessible accessibilityRole="image" accessibilityLabel="Foto do post">
              <Canvas style={styles.canvas}>
                <Group clip={{ rect: { x: look.box.x, y: look.box.y, width: look.box.width, height: look.box.height }, rx: 12, ry: 12 }}>
                  <Group transform={place(look.box, crop, edit.angle)}>
                    <Group transform={quarter(edit.turns, size)}>
                      {scene(false)}
                      {chosen && mode === 'move' && !writing && (
                        <Group transform={outline}>
                          <RoundedRect x={-chosen.width / 2 - 8 * unit} y={-chosen.height / 2 - 5 * unit} width={chosen.width + 16 * unit} height={chosen.height + 10 * unit} r={8 * unit} style="stroke" strokeWidth={1.4 * unit} color="#ffffff">
                            <DashPathEffect intervals={[6 * unit, 5 * unit]} />
                          </RoundedRect>
                        </Group>
                      )}
                    </Group>
                  </Group>
                </Group>
              </Canvas>
            </View>
          </GestureDetector>
        )}
      </View>
      <View style={styles.under}>
        {message ? (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        ) : (
          mode === 'move' &&
          changed && (
            <Tap
              style={styles.back} hitSlop={8} accessibilityLabel="Voltar à foto original"
              onPress={() => {
                setPicked(null);
                step(NO_EDIT);
              }}>
              <Text style={styles.backText}>Voltar à original</Text>
            </Tap>
          )
        )}
      </View>
      {mode === 'draw' ? (
        <>
          <Inks
            value={erase ? '' : ink}
            onChange={(next) => {
              setErase(false);
              setInk(next);
            }}
          />
          <Tools>
            <View style={styles.nibs}>
              <IconButton icon="pencil" label="Caneta" selected={!erase} onPress={() => setErase(false)} />
              <IconButton icon="eraser" label="Borracha" selected={erase} onPress={() => setErase(true)} />
              <View style={styles.split} />
              {NIBS.map((n, i) => (
                <Tap key={n} style={[styles.nib, nib === i && styles.nibOn]} onPress={() => setNib(i)} accessibilityLabel={`Traço: ${NIB_NAMES[i]}`} accessibilityState={{ selected: nib === i }}>
                  <View style={[styles.point, { width: 5 + i * 5, height: 5 + i * 5, backgroundColor: erase ? DARK.textSecondary : ink }]} />
                </Tap>
              ))}
            </View>
          </Tools>
        </>
      ) : (
        <Tools>
          <Tool icon="crop-rotate" label="Cortar" onPress={() => image && setMode('crop')} />
          <Tool icon="format-text" label="Texto" onPress={() => setWriting({ id: null, value: { text: '', font: 'SpaceGrotesk_700Bold', color: INKS[0] } })} />
          <Tool
            icon="draw" label="Desenho"
            onPress={() => {
              setPicked(null);
              setMode('draw');
            }}
          />
        </Tools>
      )}
      {question}
      {writing && <TypeText key={writing.id ?? 'new'} value={writing.value} onDone={write} onCancel={() => setWriting(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DARK.background },
  stage: { flex: 1, marginHorizontal: 12, marginTop: 6, justifyContent: 'center' },
  canvas: { flex: 1 },
  failed: { fontFamily: fonts.body, fontSize: 15, color: DARK.textSecondary, textAlign: 'center' },
  under: { height: 38, alignItems: 'center', justifyContent: 'center' },
  back: { height: 30, paddingHorizontal: 12, justifyContent: 'center' },
  backText: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, color: DARK.action },
  message: { fontFamily: fonts.body, fontSize: 13.5, color: DARK.danger },
  nibs: { flexDirection: 'row', alignItems: 'center', height: 52 },
  split: { width: 1, height: 22, marginHorizontal: 8, backgroundColor: DARK.line },
  nib: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  nibOn: { backgroundColor: DARK.veil },
  point: { borderRadius: 12 },
});
