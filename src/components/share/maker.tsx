import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShareUp } from '@/components/feed/icons';
import { Cta, Segmented, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { pickPhotos, takePhoto } from '@/feed/photos';
import { attachmentOf, musclesOf, type Attachment } from '@/feed/post';
import type { Point } from '@/lib/geo';
import { haptic } from '@/lib/haptics';
import type { Activity } from '@/profile/types';
import { inkOf, type Ink } from '@/share/brush';
import { INKED, SHARE_MODELS, shareContent, type ShareContent, type ShareModel } from '@/share/content';
import { drawModel, FRAME, sidesOf, type Drawn } from '@/share/draw';
import { loadKit, type Kit, type Mark } from '@/share/kit';
import { fileName, stepModel } from '@/share/place';
import { renderAlone, renderOnPhoto, type Spot } from '@/share/render';
import { saveShot, sendShot } from '@/share/send';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { Alone, OnPhoto } from './stage';
import { Strip } from './strip';

const MARKS: { value: Mark; label: string }[] = [
  { value: 'name', label: 'Nome' },
  { value: 'icon', label: 'Ícone' },
];
const HOME: Spot = { x: 0, y: 0, scale: 1 };

type Loaded = { content: ShareContent; kit: Kit };

/** Carrega as peças do desenho e abre o montador da imagem. */
export function ShareMaker({ activity, route }: { activity: Activity; route: Point[][] }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [loaded, setLoaded] = useState<Loaded | 'error' | null>(null);
  const [tries, setTries] = useState(0);

  // Pelo texto: a lista de treinos chega de novo do servidor sem ter mudado, e o desenho não precisa recomeçar.
  const wanted = JSON.stringify(attachmentOf(activity, route));

  useEffect(() => {
    let alive = true;
    const attachment = JSON.parse(wanted) as Attachment;
    const muscles = musclesOf(attachment);
    loadKit(sidesOf(attachment.modality, muscles.size), muscles).then(
      (kit) => alive && setLoaded({ content: shareContent(attachment), kit }),
      () => alive && setLoaded('error'),
    );
    return () => {
      alive = false;
    };
  }, [tries, wanted]);

  if (loaded === 'error')
    return (
      <View style={styles.wait}>
        <Text style={styles.text}>Não deu para montar a imagem.</Text>
        <TextButton
          label="Tentar de novo"
          onPress={() => {
            setLoaded(null);
            setTries((n) => n + 1);
          }}
        />
      </View>
    );
  if (!loaded) return <ActivityIndicator style={styles.wait} color={colors.action} />;
  return <Studio {...loaded} />;
}

function Studio({ content, kit }: Loaded) {
  const { colors, modalities, sports } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const color = content.sport ? sports[content.sport] : modalities[content.modality].color;
  const [model, setModel] = useState<ShareModel>('list');
  const [ink, setInk] = useState<Ink>('white');
  const [mark, setMark] = useState<Mark>('name');
  const [mode, setMode] = useState<'alone' | 'photo'>('alone');
  const [uri, setUri] = useState<string | null>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const [busy, setBusy] = useState<'save' | 'send' | 'photo' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const spot = useSharedValue<Spot>(HOME);
  const photo = useImage(uri, () => setMessage('Não deu para abrir essa foto. Tente outra.'));

  const drawn = useMemo(() => Object.fromEntries(SHARE_MODELS.map(({ id }) => [id, drawModel(id, content, 'white', kit, mark)])) as Record<ShareModel, Drawn>, [content, kit, mark]);
  const current = useMemo(() => (ink === 'black' && INKED.has(model) ? drawModel(model, content, 'black', kit, mark) : drawn[model]), [content, drawn, ink, kit, mark, model]);
  const label = `Modelo ${SHARE_MODELS.find((m) => m.id === model)!.label}. ${content.title}: ${content.lines.map(([name, value]) => `${name} ${value}`).join(', ')}`;

  const choose = (next: ShareModel) => {
    // Cada modelo tem o seu lugar: o arrastado de um não serve para o outro.
    spot.set(HOME);
    setModel(next);
  };

  const add = async (from: 'gallery' | 'camera') => {
    setMessage(null);
    setBusy('photo');
    try {
      const found = from === 'gallery' ? await pickPhotos(1) : await takePhoto();
      if (!found) setMessage('O Fitmeleon está sem acesso à câmera. Libere nos Ajustes do celular ou escolha uma foto da galeria.');
      else if (found[0]) {
        spot.set(HOME);
        setUri(found[0].uri);
      }
    } catch {
      setMessage('Não deu para abrir essa foto. Tente outra.');
    } finally {
      setBusy(null);
    }
  };

  const deliver = async (how: 'save' | 'send') => {
    setMessage(null);
    setBusy(how);
    // Dá tempo de o botão mostrar que está trabalhando: montar a imagem segura a linha do app por um instante.
    await new Promise((resolve) => setTimeout(resolve, 40));
    try {
      const shot = mode === 'photo' && photo ? renderOnPhoto(current, photo, spot.get()) : renderAlone(current);
      const name = fileName(content.modality, model, shot.type);
      if (how === 'send') await sendShot(shot, name);
      else if (await saveShot(shot, name)) {
        haptic.success();
        notify('Imagem salva na galeria', { color });
      } else setMessage('O Fitmeleon está sem permissão para salvar. Libere nos Ajustes do celular.');
    } catch {
      setMessage(how === 'send' ? 'Não deu para compartilhar. Tente de novo.' : 'Não deu para salvar. Tente de novo.');
    } finally {
      setBusy(null);
    }
  };

  const empty = mode === 'photo' && !photo;
  const hint = message ?? (mode === 'alone' ? 'O quadriculado não sai na imagem' : photo ? 'Arraste, ou use dois dedos para mudar o tamanho' : 'A foto fica só no seu celular');

  return (
    <View style={[styles.body, { paddingBottom: insets.bottom + 14 }]}>
      <Segmented
        options={[{ value: 'alone', label: 'Sem fundo' }, { value: 'photo', label: 'Com minha foto' }]}
        value={mode}
        onChange={(next) => {
          setMessage(null);
          setMode(next);
        }}
      />

      <View style={styles.room} onLayout={(e) => setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {room &&
          (empty ? (
            <View style={[styles.empty, { width: room.width - 32 }]}>
              {busy === 'photo' || uri ? (
                <ActivityIndicator color={color} />
              ) : (
                <>
                  <Cta label="Escolher da galeria" icon="image-outline" color={color} onPress={() => add('gallery')} />
                  <TextButton label="Tirar uma foto" onPress={() => add('camera')} />
                </>
              )}
            </View>
          ) : mode === 'photo' && photo ? (
            <OnPhoto drawn={current} photo={photo} spot={spot} width={Math.min(room.width - 32, (room.height * FRAME.width) / FRAME.height)} label={label} />
          ) : (
            <Alone drawn={current} ink={INKED.has(model) ? ink : 'white'} width={room.width - 32} height={room.height} label={label} onStep={(by) => choose(stepModel(model, by))} />
          ))}
      </View>

      <View style={styles.under}>
        <Text style={[styles.hint, message !== null && styles.message]} accessibilityLiveRegion="polite" accessibilityRole={message ? 'alert' : undefined}>
          {hint}
        </Text>
        <View style={styles.tools}>
          {!empty && (
            <View style={styles.marks} accessibilityRole="radiogroup" accessibilityLabel="Marca do Fitmeleon">
              {MARKS.map(({ value, label: name }) => (
                <Pressable key={value} style={[styles.mark, value === mark && styles.marked]} onPress={() => setMark(value)} accessibilityRole="radio" aria-checked={value === mark}>
                  <Text style={[styles.markText, value === mark && styles.markedText]} maxFontSizeMultiplier={1.1}>
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {!empty && INKED.has(model) && (
            <Tap
              style={[styles.tool, { backgroundColor: inkOf(ink === 'white' ? 'black' : 'white'), borderColor: inkOf(ink) }]}
              onPress={() => setInk(ink === 'white' ? 'black' : 'white')}
              accessibilityLabel={ink === 'white' ? 'Trocar para letra preta' : 'Trocar para letra branca'}>
              <Text style={[styles.toolText, { color: inkOf(ink) }]} maxFontSizeMultiplier={1}>
                Aa
              </Text>
            </Tap>
          )}
          {mode === 'photo' && photo && (
            <Tap style={[styles.tool, { backgroundColor: colors.raised, borderColor: colors.line }]} onPress={() => add('gallery')} disabled={busy !== null} accessibilityLabel="Trocar a foto">
              <MaterialCommunityIcons name="image-sync-outline" size={22} color={colors.text} />
            </Tap>
          )}
        </View>
      </View>

      <Strip drawn={drawn} value={model} color={color} onChange={choose} />

      <View style={styles.actions}>
        <Tap style={[styles.button, { borderColor: color }, empty && styles.off]} onPress={() => deliver('save')} disabled={busy !== null || empty} accessibilityState={{ disabled: empty, busy: busy === 'save' }}>
          {busy === 'save' ? <ActivityIndicator color={color} /> : <MaterialCommunityIcons name="tray-arrow-down" size={21} color={colors.text} />}
          <Text style={styles.buttonText}>Salvar</Text>
        </Tap>
        <View style={styles.main}>
          <Tap
            style={[styles.button, { borderColor: color, backgroundColor: color }, empty && styles.off]}
            onPress={() => deliver('send')}
            disabled={busy !== null || empty}
            accessibilityState={{ disabled: empty, busy: busy === 'send' }}>
            {busy === 'send' ? <ActivityIndicator color={colors.onColor} /> : <ShareUp size={21} color={colors.onColor} />}
            <Text style={[styles.buttonText, { color: colors.onColor }]}>Compartilhar</Text>
          </Tap>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  wait: { marginTop: 120, alignItems: 'center', gap: 8 },
  text: { fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
  body: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', alignItems: 'stretch', gap: 10 },
  room: { flex: 1, minHeight: 180, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, justifyContent: 'center', gap: 6, paddingHorizontal: 24, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  under: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH, paddingHorizontal: 20 },
  tools: { flexDirection: 'row', gap: 8 },
  tool: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  toolText: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22 },
  marks: { flexDirection: 'row', height: MIN_TOUCH, padding: 3, borderRadius: MIN_TOUCH / 2, borderWidth: 1, borderColor: colors.line },
  mark: { justifyContent: 'center', paddingHorizontal: 12, borderRadius: MIN_TOUCH / 2 },
  marked: { backgroundColor: colors.text },
  markText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  markedText: { color: colors.onColor },
  hint: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  message: { color: colors.danger },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
  button: { flexDirection: 'row', gap: 8, minHeight: 54, paddingHorizontal: 20, borderRadius: 27, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  main: { flexGrow: 1 },
  off: { opacity: 0.45 },
  buttonText: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 22, color: colors.text },
}));
