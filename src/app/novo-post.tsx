import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Avatar, AVATAR as FACE } from '@/components/feed/avatar';
import { POST_ICON } from '@/components/feed/post-head';
import { WorkoutChip } from '@/components/feed/workout-chip';
import { WorkoutSheet } from '@/components/feed/workout-sheet';
import { Wire } from '@/components/neon';
import { Cta, OptionCard, type IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { Pressable } from '@/components/pressable';
import { Toggle } from '@/components/toggle';
import { Light } from '@/components/training/light';
import { rememberAudience, useAudience } from '@/feed/audience';
import { useAuthor } from '@/feed/author';
import { momentOf } from '@/feed/new-post';
import { newPostId, PhotoError, publish } from '@/feed/data';
import { setJustPosted } from '@/feed/just-posted';
import { pickMedia, takePhoto, type LocalMedia } from '@/feed/photos';
import { feedPhotos, positionOf, spareSide } from '@/feed/photo-size';
import { attachmentOf, goesInPost, labelOf, lastToPost, MAX_PHOTOS, MAX_PLACE, MAX_TEXT, readyToPost, type Visibility } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { afterWindow, useClose } from '@/lib/leave';
import { useReduceMotion } from '@/lib/motion';
import { editMedia, frameMedia } from '@/media/session';
import { clock, MAX_VIDEO_S } from '@/media/trim';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { fonts, MIN_TOUCH, POST_TYPE_ORDER, type PostType, themed, TIME, useTheme } from '@/theme';
import { useRoute } from '@/workouts/route';
import { toneOf } from '@/workouts/more-sports';

const FADE = { transitionProperty: ['backgroundColor', 'borderColor', 'opacity', 'transform'] as string[], transitionDuration: TIME.swap };
const AUDIENCE: Record<Visibility, { label: string; icon: IconName; hint: string }> = {
  public: { label: 'Todos', icon: 'earth', hint: 'Quem tem conta no Fitmeleon' },
  followers: { label: 'Só seguidores', icon: 'account-multiple-outline', hint: 'Seguir pessoas ainda não existe: por enquanto, só você vê' },
};
const SIDE = 16;
const GAP = 12;
const PHOTOS_GAP = 8;

/** Uma cor do dia. A escolhida cresce e ganha o anel branco; as outras ficam mais apagadas. */
function Ball({ type, on, onPress }: { type: PostType; on: boolean; onPress: () => void }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { color, label } = modalities[type];
  return (
    <View style={styles.flex}>
      <Tap style={styles.ballBox} onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}>
        <Animated.View
          style={[
            styles.ball,
            FADE,
            { backgroundColor: color, opacity: on ? 1 : 0.55, transform: [{ scale: on ? 1.1 : 1 }] },
            on && { boxShadow: `0 0 0 1.5px ${colors.background}, 0 0 0 3px ${colors.text}, 0 0 14px 3px ${color}88` },
          ]}>
          <MaterialCommunityIcons name={POST_ICON[type]} size={14} color={colors.onColor} />
        </Animated.View>
      </Tap>
    </View>
  );
}

/** Novo post: a tela inteira pega a cor do que a pessoa fez, como um camaleão. */
export default function NovoPostScreen() {
  const theme = useTheme();
  const { colors, lift, modalities } = theme;
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const window = useWindowDimensions();
  const width = Math.min(window.width, 560);
  /** `treino`: o que a pessoa escolheu no perfil, de qualquer dia. */
  const { tipo, treino } = useLocalSearchParams<{ tipo?: string; treino?: string }>();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const author = useAuthor(uid);
  const activities = useMyActivities(uid);
  const remembered = useAudience(uid);

  // O id nasce com a tela: tentar de novo depois de uma falha não publica duas vezes.
  const [id, setId] = useState<string | null>(null);
  const [opened] = useState(() => Date.now());
  const [picked, setPicked] = useState<PostType | null>(POST_TYPE_ORDER.find((t) => t === tipo) ?? null);
  const [text, setText] = useState('');
  // No celular o campo cresce sozinho; no navegador, não.
  const [tall, setTall] = useState(0);
  const [place, setPlace] = useState<string | null>(null);
  const [photos, setPhotos] = useState<LocalMedia[]>([]);
  // O treino entra sozinho, à vista e com um "x". Aqui ficam os que a pessoa tirou.
  const [removed, setRemoved] = useState<string[]>([]);
  const [seeing, setSeeing] = useState(false);
  const [chosen, setChosen] = useState<Visibility | null>(null);
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [state, setState] = useState<'idle' | 'photos' | 'posting' | 'queued'>('idle');
  /** O que o vídeo está fazendo enquanto o post sai. */
  const [step, setStep] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; photos?: boolean } | null>(null);

  const done = useMemo(() => (activities.status === 'ready' ? activities.value : []), [activities]);
  // Quem chega sem ter respondido sobre o treino encontra o último já anexado; sem treino, o post normal.
  const type = picked ?? lastToPost(done, opened)?.modality ?? 'free';
  const ready = readyToPost(done, type, opened, treino);
  const { label, prompt } = modalities[type];
  const color = ready ? toneOf(ready, theme) : modalities[type].color;
  const light = lift(color, 0.18);
  const workout = goesInPost(ready, removed) ? ready : undefined;
  const route = useRoute(uid, workout);
  const attachment = useMemo(() => (workout ? attachmentOf(workout, route) : null), [route, workout]);
  const [withMap, setWithMap] = useState(true);

  const audience = chosen ?? remembered ?? (author.private ? 'followers' : 'public');
  const body = text.trim();
  const busy = state !== 'idle' && state !== 'queued';
  // Postar antes de os treinos chegarem deixaria o de hoje de fora, sem ninguém notar. Sem internet, a espera acaba sozinha.
  const searching = uid !== undefined && activities.status === 'loading';
  const canPost = (body !== '' || photos.length > 0 || attachment !== null) && !busy && !searching && author.ready && remembered !== undefined;
  // Enquanto o post sobe, sair não perde nada: ele continua, e um aviso conta o fim.
  const dirty = (body !== '' || photos.length > 0) && state !== 'posting' && state !== 'queued';

  const { close, gone } = useClose();
  const leave = () => (dirty ? setLeaving(true) : close());
  const discard = () => {
    setLeaving(false);
    afterWindow(close);
  };
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dirty) setLeaving(true);
      else close();
      return true;
    });
    return () => back.remove();
  }, [close, dirty]);

  const edit = (media: LocalMedia) => {
    Keyboard.dismiss();
    // Cortada em outro formato, a foto volta a mostrar o meio.
    const same = (next: LocalMedia) => Math.abs((next.width * media.height) / (next.height * media.width) - 1) < 0.01;
    editMedia(media, (next) => setPhotos((all) => all.map((m) => (m === media ? { ...next, focus: same(next) ? media.focus : undefined } : m))));
  };
  /** Qual pedaço de cada foto aparece no feed. */
  const frame = (media: LocalMedia[], first: number) => {
    Keyboard.dismiss();
    frameMedia(media, first, (focus) => setPhotos((all) => all.map((m) => (media.includes(m) ? { ...m, focus: focus[media.indexOf(m)] } : m))));
  };
  const add = async (from: 'gallery' | 'camera') => {
    if (busy || photos.length >= MAX_PHOTOS) return;
    setMessage(null);
    setState('photos');
    try {
      const found = from === 'gallery' ? await pickMedia(MAX_PHOTOS - photos.length) : await takePhoto();
      if (found) {
        const all = [...photos, ...found].slice(0, MAX_PHOTOS);
        setPhotos(all);
        // Vídeo comprido precisa de um trecho: o editor já abre para a pessoa escolher.
        const long = found.find((m) => m.video && m.video.duration > MAX_VIDEO_S + 0.5);
        const loose = all.findIndex((m, i) => i >= photos.length && spareSide(m) !== null);
        if (long) edit(long);
        else if (loose >= 0) frame(all, loose);
      } else setMessage({ text: 'O Fitmeleon está sem acesso à câmera. Libere nos Ajustes do celular ou escolha uma foto da galeria.' });
    } catch {
      setMessage({ text: 'Não deu para abrir esse arquivo. Tente outro.' });
    } finally {
      setState('idle');
    }
  };

  const post = async (visibility: Visibility, pictures: LocalMedia[]) => {
    setMessage(null);
    if (!uid && !demo) {
      setMessage({ text: 'Entre na sua conta para postar.' });
      return;
    }
    const postId = id ?? newPostId();
    setId(postId);
    setState('posting');
    setStep(null);
    try {
      await publish(uid ?? '', {
        id: postId, name: author.name, type, text: body, place: place?.trim() || null, visibility, attachment: attachment && !withMap ? { ...attachment, route: [] } : attachment, activityId: workout?.id ?? null, photos: pictures,
      }, setStep);
      rememberAudience(uid, visibility);
      haptic.success();
      setJustPosted(postId);
      if (gone.current) notify('Post publicado', { color });
      else router.dismissTo('/');
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      const late = error instanceof Error && error.message === 'tempo esgotado';
      if (gone.current) return notify(late ? 'Sem internet. O post sai sozinho quando ela voltar.' : 'O post não saiu. Tente de novo em instantes.', { bad: true });
      setState(late ? 'queued' : 'idle');
      setMessage(
        error instanceof PhotoError
          ? { text: pictures.some((m) => m.video) ? 'O vídeo não subiu. Tente de novo ou poste sem ele.' : 'As fotos não subiram. Tente de novo ou poste sem elas.', photos: true }
          : {
              text: late
                ? 'Sem internet. O post sai sozinho quando ela voltar, se o app continuar aberto.'
                : code === 'permission-denied'
                  ? 'O servidor do Fitmeleon recusou o post. Não é a sua internet. (permission-denied)'
                  : `O post não saiu. Tente de novo em instantes.${typeof code === 'string' ? ` (${code})` : ''}`,
            },
      );
    }
  };
  const submit = () => (state === 'queued' ? close() : post(audience, photos));
  const see = () => {
    Keyboard.dismiss();
    setSeeing(true);
  };
  const when = (at: Date) => momentOf(at, new Date(opened));

  // O mesmo quadro do feed. A foto se ajusta para o post inteiro caber acima do teclado.
  const tallest = typing ? 170 : Math.max(280, window.height / 2);
  const room = width - SIDE * 2 - FACE - GAP;
  const sizes = feedPhotos(photos.length, room, tallest, PHOTOS_GAP);
  const { icon, label: who } = AUDIENCE[audience];
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <Animated.View key={type} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} exiting={reduce ? undefined : FadeOut.duration(TIME.swap)} style={styles.light}>
        <Light color={color} />
      </Animated.View>

      <View style={[styles.head, { paddingTop: insets.top }]}>
        <Tap style={styles.close} onPress={leave} accessibilityLabel="Fechar">
          <MaterialCommunityIcons name="close" size={23} color={colors.text} />
        </Tap>
        <View style={styles.flex} />
        {text.length > MAX_TEXT - 100 && <Text style={styles.count}>{MAX_TEXT - text.length}</Text>}
        <Tap hitSlop={8} onPress={submit} disabled={!canPost && state !== 'queued'} accessibilityState={{ disabled: !canPost && state !== 'queued', busy }}>
          <Animated.View style={[styles.post, FADE, { backgroundColor: color, opacity: canPost || busy || state === 'queued' ? 1 : 0.4 }]}>
            {state === 'posting' ? <ActivityIndicator size="small" color={colors.onColor} /> : <Text style={styles.postText}>{state === 'queued' ? 'Fechar' : 'Postar'}</Text>}
          </Animated.View>
        </Tap>
      </View>

      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.side}>
          <Avatar id={uid} name={author.name} color={color} size={FACE} />
          <Wire key={type} color={color} style={styles.wire} />
        </View>
        <View style={styles.main}>
          <View style={styles.who}>
            <Tap style={[styles.audience, { borderColor: `${color}99` }]} hitSlop={9} onPress={() => setAsking(true)} accessibilityLabel={`Quem pode ver: ${who}. Trocar`}>
              <MaterialCommunityIcons name={icon} size={14} color={light} />
              <Text style={[styles.audienceText, { color: light }]}>{who}</Text>
              <MaterialCommunityIcons name="chevron-down" size={15} color={light} />
            </Tap>
            <Text style={styles.type} numberOfLines={1}>
              {labelOf(type, modalities, attachment)}
            </Text>
          </View>
          <TextInput
            style={[styles.input, Platform.OS === 'web' && { height: Math.max(34, tall) }]}
            onContentSizeChange={(e) => Platform.OS === 'web' && setTall(e.nativeEvent.contentSize.height)}
            value={text}
            onChangeText={setText}
            maxLength={MAX_TEXT}
            multiline
            autoFocus
            scrollEnabled={false}
            placeholder={prompt}
            placeholderTextColor={colors.placeholder}
            selectionColor={color}
            cursorColor={color}
            accessibilityLabel="Texto do post"
          />
          {place !== null && (
            <View style={styles.place}>
              <MaterialCommunityIcons name="map-marker-outline" size={19} color={light} />
              <TextInput
                style={styles.placeInput}
                value={place}
                onChangeText={setPlace}
                maxLength={MAX_PLACE}
                autoFocus
                placeholder="Onde foi? Escreva o lugar"
                placeholderTextColor={colors.placeholder}
                selectionColor={color}
                cursorColor={color}
                accessibilityLabel="Lugar"
              />
              <Tap style={styles.remove} onPress={() => setPlace(null)} accessibilityLabel="Tirar o lugar">
                <MaterialCommunityIcons name="close" size={17} color={colors.textSecondary} />
              </Tap>
            </View>
          )}
          {attachment && workout ? (
            <Animated.View key={workout.id} entering={reduce ? undefined : FadeIn.duration(TIME.swap)}>
              <WorkoutChip attachment={attachment} color={color} onPress={see} onRemove={() => setRemoved((all) => [...all, workout.id])} />
            </Animated.View>
          ) : (
            ready && (
              <Tap style={[styles.suggest, { borderColor: `${color}77` }]} onPress={() => setRemoved((all) => all.filter((x) => x !== ready.id))} accessibilityLabel={`Adicionar ao post: ${ready.title || label}, ${when(ready.startAt)}`}>
                <MaterialCommunityIcons name="plus" size={18} color={light} />
                <Text style={[styles.suggestText, { color: light }]} numberOfLines={1}>
                  {ready.title || label}
                </Text>
                <Text style={styles.when}>{when(ready.startAt)}</Text>
              </Tap>
            )
          )}
          {photos.length > 0 && (
            <View style={styles.photos}>
              {photos.map((p, i) => (
                <Animated.View key={p.uri} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={[styles.photo, sizes[i]]}>
                  <Pressable style={StyleSheet.absoluteFill} onPress={() => edit(p)} disabled={busy} accessibilityRole="button" accessibilityLabel={`Editar ${p.video ? 'o vídeo' : 'a foto'} ${i + 1}`}>
                    <Image source={p.uri} style={styles.flex} contentFit="cover" contentPosition={positionOf(p)} />
                  </Pressable>
                  <View style={styles.pen}>
                    <MaterialCommunityIcons name="pencil" size={14} color="#ffffff" />
                    {(p.video || sizes[i].width > 110) && <Text style={styles.penText}>{p.video ? clock(p.video.edit.end - p.video.edit.start) : 'Editar'}</Text>}
                  </View>
                  {spareSide(p) && (
                    <View style={styles.corner}>
                      <Tap style={styles.frame} hitSlop={9} onPress={() => frame(photos, i)} disabled={busy} accessibilityLabel={`Ajustar ${p.video ? 'o vídeo' : 'a foto'} ${i + 1} no feed`}>
                        <MaterialCommunityIcons name={spareSide(p) === 'y' ? 'arrow-up-down' : 'arrow-left-right'} size={14} color="#ffffff" />
                        {sizes[i].width > 200 && <Text style={styles.penText}>Ajustar</Text>}
                      </Tap>
                    </View>
                  )}
                  <Tap style={styles.drop} onPress={() => setPhotos(photos.filter((x) => x !== p))} accessibilityLabel={`Tirar ${p.video ? 'o vídeo' : 'a foto'} ${i + 1}`}>
                    <MaterialCommunityIcons name="close" size={18} color="#ffffff" />
                  </Tap>
                </Animated.View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.foot}>
        {(state === 'photos' || (state === 'posting' && step)) && (
          <View style={styles.message} accessibilityLiveRegion="polite">
            <Text style={card.text}>{state === 'photos' ? 'Abrindo…' : step}</Text>
          </View>
        )}
        {message && (
          <View style={styles.message} accessibilityLiveRegion="polite">
            <Text style={card.text}>{message.text}</Text>
            {message.photos && (body !== '' || attachment !== null) && (
              <Tap style={styles.messageAction} onPress={() => post(audience, [])}>
                <Text style={[styles.messageText, { color: light }]}>{photos.some((m) => m.video) ? 'Postar sem o vídeo' : 'Postar sem fotos'}</Text>
              </Tap>
            )}
          </View>
        )}
        <View style={[styles.tools, { paddingBottom: typing ? 4 : Math.max(insets.bottom, 4) }]}>
          <Tap style={styles.tool} onPress={() => add('gallery')} disabled={photos.length >= MAX_PHOTOS} accessibilityLabel="Escolher fotos ou vídeos">
            <MaterialCommunityIcons name="image-outline" size={24} color={photos.length >= MAX_PHOTOS ? colors.glassStrong : color} />
          </Tap>
          {Platform.OS !== 'web' && (
            <Tap style={styles.tool} onPress={() => add('camera')} disabled={photos.length >= MAX_PHOTOS} accessibilityLabel="Tirar foto">
              <MaterialCommunityIcons name="camera-outline" size={24} color={photos.length >= MAX_PHOTOS ? colors.glassStrong : color} />
            </Tap>
          )}
          <Tap style={styles.tool} onPress={() => setPlace(place === null ? '' : place)} accessibilityLabel="Dizer o lugar">
            <MaterialCommunityIcons name="map-marker-outline" size={24} color={color} />
          </Tap>
          <View style={styles.split} />
          <View style={styles.balls} accessibilityRole="radiogroup" accessibilityLabel="Que cor tem seu dia?">
            {POST_TYPE_ORDER.map((t) => (
              <Ball
                key={t}
                type={t}
                on={t === type}
                onPress={() => {
                  haptic.select();
                  setPicked(t);
                }}
              />
            ))}
          </View>
        </View>
      </View>

      <Sheet visible={asking} title="Quem pode ver?" onClose={() => setAsking(false)}>
        <View style={styles.options} accessibilityRole="radiogroup">
          {(['public', 'followers'] as const).map((v) => (
            <OptionCard
              key={v}
              {...AUDIENCE[v]}
              color={color}
              selected={audience === v}
              onPress={() => {
                setChosen(v);
                setAsking(false);
              }}
            />
          ))}
        </View>
        <Text style={card.text}>O app lembra a escolha. Seu nome aparece como {author.name}.</Text>
      </Sheet>
      {seeing && attachment && (
        <WorkoutSheet attachment={withMap ? attachment : { ...attachment, route: [] }} color={color} onClose={() => setSeeing(false)}>
          {attachment.route.length > 0 ? (
            <View style={styles.mapRow}>
              <Text style={styles.safe}>{withMap ? 'O mapa vai no post sem os 200 m do começo e do fim.' : 'Vão só os números, sem o mapa.'}</Text>
              <Toggle color={color} value={withMap} onValueChange={setWithMap} accessibilityLabel="Mostrar o mapa no post" />
            </View>
          ) : (
            route.length > 0 && <Text style={styles.safe}>Com menos de 400 m o mapa não vai: ele mostraria de onde você saiu.</Text>
          )}
        </WorkoutSheet>
      )}
      {leaving && (
        <Dialog title="Sair sem postar?" text="O que você escreveu e as fotos se perdem." onClose={() => setLeaving(false)}>
          <Cta label="Continuar escrevendo" color={color} onPress={() => setLeaving(false)} />
          <DialogOption label="Sair" danger onPress={discard} />
        </Dialog>
      )}
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 330, pointerEvents: 'none' },
  head: { ...column, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: -11, alignItems: 'center', justifyContent: 'center' },
  post: { minWidth: 74, height: 32, paddingHorizontal: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  postText: { fontFamily: fonts.title, fontSize: 14.5, lineHeight: 19, color: colors.onColor },
  content: { ...column, flexGrow: 1, flexDirection: 'row', gap: GAP, paddingHorizontal: SIDE, paddingTop: 8, paddingBottom: 12 },
  side: { width: FACE, alignItems: 'center', gap: 10 },
  wire: { flex: 1, minHeight: 28 },
  main: { flex: 1, minWidth: 0, gap: 12 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 26 },
  type: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  audience: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13, borderWidth: 1 },
  audienceText: { fontFamily: fonts.bodySemiBold, fontSize: 12.5 },
  input: { minHeight: 30, padding: 0, fontFamily: fonts.body, fontSize: 18, lineHeight: 24, color: colors.text, textAlignVertical: 'top' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingLeft: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.thread },
  placeInput: { flex: 1, minWidth: 0, minHeight: MIN_TOUCH, fontFamily: fonts.body, fontSize: 15, color: colors.text },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -8, alignItems: 'center', justifyContent: 'center' },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed' },
  suggestText: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 13.5 },
  when: { flexShrink: 0, fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  safe: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  photos: { flexDirection: 'row', gap: PHOTOS_GAP },
  photo: { borderRadius: 18, overflow: 'hidden', backgroundColor: colors.card },
  drop: { alignSelf: 'flex-end', margin: 6, width: MIN_TOUCH - 8, height: MIN_TOUCH - 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.7)' },
  pen: { position: 'absolute', left: 6, bottom: 6, height: 26, paddingHorizontal: 9, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(11, 12, 13, 0.7)', pointerEvents: 'none' },
  corner: { position: 'absolute', right: 6, bottom: 6 },
  frame: { height: 26, paddingHorizontal: 9, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(11, 12, 13, 0.7)' },
  penText: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, color: '#ffffff', fontVariant: ['tabular-nums'] },
  foot: { ...column },
  message: { paddingHorizontal: SIDE, paddingVertical: 8, gap: 2 },
  messageAction: { minHeight: MIN_TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
  messageText: { fontFamily: fonts.bodySemiBold, fontSize: 15 },
  balls: { flex: 1, flexDirection: 'row' },
  split: { width: 1, height: 22, marginHorizontal: 5, backgroundColor: colors.divider },
  ballBox: { height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  ball: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.divider },
  tool: { width: 36, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, marginRight: 12, fontVariant: ['tabular-nums'] },
  options: { gap: 10 },
}));
