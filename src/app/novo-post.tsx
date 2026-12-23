import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Avatar, AVATAR } from '@/components/feed/avatar';
import { POST_ICON } from '@/components/feed/post-card';
import { Numbers } from '@/components/feed/post-media';
import { RoutePhoto } from '@/components/map/route-photo';
import { Wire } from '@/components/neon';
import { Cta, OptionCard, type IconName } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { Light } from '@/components/training/light';
import { rememberAudience, useAudience } from '@/feed/audience';
import { useAuthor } from '@/feed/author';
import { newPostId, PhotoError, publish } from '@/feed/data';
import { setJustPosted } from '@/feed/just-posted';
import { pickPhotos, takePhoto, type LocalPhoto } from '@/feed/photos';
import { attachmentOf, contentsOf, MAX_PHOTOS, MAX_PLACE, MAX_TEXT, readyToPost, type Visibility } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { MODALITY_ORDER } from '@/profile/stats';
import { colors, fonts, MIN_TOUCH, mix, MODALITIES, POST_TYPE_ORDER, TIME, type PostType } from '@/theme';
import { useRoute } from '@/workouts/route';
import { useSport } from '@/workouts/sport';

const FADE = { transitionProperty: ['backgroundColor', 'borderColor', 'opacity', 'transform'] as string[], transitionDuration: TIME.swap };
const AUDIENCE: Record<Visibility, { label: string; icon: IconName; hint: string }> = {
  public: { label: 'Todos', icon: 'earth', hint: 'Quem tem conta no Fitmeleon' },
  followers: { label: 'Só seguidores', icon: 'account-multiple-outline', hint: 'Seguir pessoas ainda não existe: por enquanto, só você vê' },
};
const SIDE = 16;

/** Uma cor do dia. A escolhida cresce e ganha o anel branco; as outras ficam mais apagadas. */
function Ball({ type, on, onPress }: { type: PostType; on: boolean; onPress: () => void }) {
  const { color, label } = MODALITIES[type];
  return (
    <Tap onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <Animated.View
        style={[
          styles.ball,
          FADE,
          { backgroundColor: color, opacity: on ? 1 : 0.55, transform: [{ scale: on ? 1.14 : 1 }] },
          on && { boxShadow: `0 0 0 2.5px ${colors.background}, 0 0 0 5px #ffffff, 0 0 20px 4px ${color}88` },
        ]}>
        <MaterialCommunityIcons name={POST_ICON[type]} size={24} color={colors.onColor} />
      </Animated.View>
    </Tap>
  );
}

/** Novo post: a tela inteira pega a cor do que a pessoa fez, como um camaleão. */
export default function NovoPostScreen() {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const width = Math.min(useWindowDimensions().width, 560);
  const { tipo } = useLocalSearchParams<{ tipo?: string }>();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const author = useAuthor(uid);
  const activities = useMyActivities(uid);
  const sport = useSport();
  const remembered = useAudience(uid);

  // O id nasce com a tela: tentar de novo depois de uma falha não publica duas vezes.
  const [id, setId] = useState<string | null>(null);
  const [opened] = useState(() => Date.now());
  const [picked, setPicked] = useState<PostType | null>(POST_TYPE_ORDER.find((t) => t === tipo) ?? null);
  const [text, setText] = useState('');
  // No celular o campo cresce sozinho; no navegador, não.
  const [tall, setTall] = useState(0);
  const [place, setPlace] = useState<string | null>(null);
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [without, setWithout] = useState<string[]>([]);
  const [chosen, setChosen] = useState<Visibility | null>(null);
  const [asking, setAsking] = useState<'change' | 'first' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [state, setState] = useState<'idle' | 'photos' | 'posting' | 'queued'>('idle');
  const [message, setMessage] = useState<{ text: string; photos?: boolean } | null>(null);

  const done = useMemo(() => (activities.status === 'ready' ? activities.value : []), [activities]);
  // A cor já vem do treino de hoje; sem treino, da aba que a pessoa mais usa.
  const waiting = MODALITY_ORDER.map((m) => readyToPost(done, m, opened)).filter((a) => a !== undefined);
  const newest = waiting.sort((a, b) => b.startAt.getTime() - a.startAt.getTime())[0];
  const type = picked ?? newest?.modality ?? sport ?? 'gym';
  const { color, label, prompt } = MODALITIES[type];
  const light = mix(color, '#ffffff', 0.18);

  const ready = readyToPost(done, type, opened);
  const workout = ready && !without.includes(ready.id) ? ready : undefined;
  const route = useRoute(uid, workout);
  const attachment = useMemo(() => (workout ? attachmentOf(workout, route) : null), [route, workout]);
  const [withMap, setWithMap] = useState(true);

  const audience = chosen ?? remembered ?? (author.private ? 'followers' : 'public');
  const body = text.trim();
  const busy = state !== 'idle' && state !== 'queued';
  const canPost = (body !== '' || photos.length > 0 || attachment !== null) && !busy && author.ready && remembered !== undefined;
  const dirty = body !== '' || photos.length > 0;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const leave = () => (dirty && state !== 'queued' ? setLeaving(true) : close());
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!dirty || state === 'queued') return false;
      setLeaving(true);
      return true;
    });
    return () => back.remove();
  }, [dirty, state]);

  const add = async (from: 'gallery' | 'camera') => {
    if (busy || photos.length >= MAX_PHOTOS) return;
    setMessage(null);
    setState('photos');
    try {
      const found = from === 'gallery' ? await pickPhotos(MAX_PHOTOS - photos.length) : await takePhoto();
      if (found) setPhotos((all) => [...all, ...found].slice(0, MAX_PHOTOS));
      else setMessage({ text: 'O Fitmeleon está sem acesso à câmera. Libere nos Ajustes do celular ou escolha uma foto da galeria.' });
    } catch {
      setMessage({ text: 'Não deu para abrir essa foto. Tente outra.' });
    } finally {
      setState('idle');
    }
  };

  const post = async (visibility: Visibility, pictures: LocalPhoto[]) => {
    setAsking(null);
    setMessage(null);
    if (!uid && !demo) {
      setMessage({ text: 'Entre na sua conta para postar.' });
      return;
    }
    const postId = id ?? newPostId();
    setId(postId);
    setState('posting');
    try {
      await publish(uid ?? '', {
        id: postId, name: author.name, type, text: body, place: place?.trim() || null, visibility, attachment: attachment && !withMap ? { ...attachment, route: [] } : attachment, activityId: workout?.id ?? null, photos: pictures,
      });
      rememberAudience(uid, visibility);
      haptic.success();
      setJustPosted(postId);
      router.dismissTo('/');
    } catch (error) {
      const late = error instanceof Error && error.message === 'tempo esgotado';
      setState(late ? 'queued' : 'idle');
      setMessage(
        error instanceof PhotoError
          ? { text: 'As fotos não subiram. Tente de novo ou poste sem elas.', photos: true }
          : { text: late ? 'Sem internet. O post sai sozinho quando ela voltar, se o app continuar aberto.' : 'O post não saiu. Confira a internet e tente de novo.' },
      );
    }
  };
  // No primeiro post, o app pergunta quem pode ver.
  const submit = () => {
    if (state === 'queued') close();
    else if (remembered === null && chosen === null) setAsking('first');
    else post(audience, photos);
  };

  const room = Math.min(width, 560) - SIDE * 2 - AVATAR - 12;
  const contents = attachment ? contentsOf(attachment) : '';
  const { icon, label: who } = AUDIENCE[audience];
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <Animated.View key={type} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} exiting={reduce ? undefined : FadeOut.duration(TIME.swap)} style={styles.light}>
        <Light color={color} />
      </Animated.View>

      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        <Tap style={styles.close} onPress={leave} accessibilityLabel="Fechar">
          <MaterialCommunityIcons name="close" size={24} color={colors.text} />
        </Tap>
        <Tap onPress={submit} disabled={!canPost && state !== 'queued'} accessibilityState={{ disabled: !canPost && state !== 'queued', busy }}>
          <Animated.View style={[styles.post, FADE, { backgroundColor: color, opacity: canPost || busy || state === 'queued' ? 1 : 0.4 }]}>
            {state === 'posting' ? <ActivityIndicator color={colors.onColor} /> : <Text style={styles.postText}>{state === 'queued' ? 'Fechar' : 'Postar'}</Text>}
          </Animated.View>
        </Tap>
      </View>

      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.side}>
          <Avatar name={author.name} color={color} />
          <Wire key={type} color={color} style={styles.wire} />
        </View>
        <View style={styles.main}>
          <View style={styles.who}>
            <Text style={styles.name} numberOfLines={1}>
              {author.name}
            </Text>
            <Tap style={styles.audience} hitSlop={8} onPress={() => setAsking('change')} accessibilityLabel={`Quem pode ver: ${who}. Trocar`}>
              <MaterialCommunityIcons name={icon} size={14} color="#d5d8dc" />
              <Text style={styles.audienceText}>{who}</Text>
              <MaterialCommunityIcons name="chevron-down" size={14} color="#d5d8dc" />
            </Tap>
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
            placeholderTextColor="#7b8188"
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
                placeholderTextColor="#7b8188"
                selectionColor={color}
                cursorColor={color}
                accessibilityLabel="Lugar"
              />
              <Tap style={styles.remove} onPress={() => setPlace(null)} accessibilityLabel="Tirar o lugar">
                <MaterialCommunityIcons name="close" size={17} color={colors.textSecondary} />
              </Tap>
            </View>
          )}
          {attachment && workout && (
            <Animated.View
              key={workout.id}
              entering={reduce ? undefined : FadeIn.duration(TIME.swap)}
              layout={reduce ? undefined : LinearTransition.duration(TIME.fade)}
              style={[styles.workout, { borderColor: color, backgroundColor: mix(color, '#101214', 0.86), boxShadow: `0 0 20px ${color}44` }]}>
              <View style={styles.workoutHead}>
                <MaterialCommunityIcons name={POST_ICON[type]} size={18} color={color} />
                <Text style={styles.workoutTitle} numberOfLines={1}>
                  {attachment.title || label}
                </Text>
                <Tap style={styles.remove} onPress={() => setWithout([...without, workout.id])} accessibilityLabel="Tirar o treino do post">
                  <MaterialCommunityIcons name="close" size={18} color={colors.textSecondary} />
                </Tap>
              </View>
              {attachment.route.length > 0 && withMap && (
                <View style={styles.route}>
                  <RoutePhoto route={attachment.route} color={color} width={room - 30} height={Math.round((room - 30) * 0.62)} />
                </View>
              )}
              {contents !== '' && (
                <Text style={styles.contents} numberOfLines={2}>
                  {contents}
                </Text>
              )}
              <Numbers attachment={attachment} />
              {attachment.route.length > 0 ? (
                <View style={styles.mapRow}>
                  <Text style={styles.safe}>{withMap ? 'O mapa mostra as ruas, sem os 200 m do começo e do fim.' : 'Vão só os números, sem o mapa.'}</Text>
                  <Toggle color={color} value={withMap} onValueChange={setWithMap} accessibilityLabel="Mostrar o mapa no post" />
                </View>
              ) : (
                route.length > 0 && <Text style={styles.short}>Com menos de 400 m o mapa não vai: ele mostraria de onde você saiu.</Text>
              )}
            </Animated.View>
          )}
          {photos.length > 0 && (
            <View style={styles.photos}>
              {photos.map((p, i) => (
                <Animated.View key={p.uri} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={[styles.photo, { aspectRatio: photos.length > 1 ? 0.8 : Math.min(1.6, Math.max(0.8, p.width / p.height)) }]}>
                  <Image source={p.uri} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Foto ${i + 1}`} />
                  <Tap style={styles.drop} onPress={() => setPhotos(photos.filter((x) => x !== p))} accessibilityLabel={`Tirar a foto ${i + 1}`}>
                    <MaterialCommunityIcons name="close" size={18} color={colors.text} />
                  </Tap>
                </Animated.View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.foot}>
        {message && (
          <View style={styles.message} accessibilityLiveRegion="polite">
            <Text style={card.text}>{message.text}</Text>
            {message.photos && (body !== '' || attachment !== null) && (
              <Tap style={styles.messageAction} onPress={() => post(audience, [])}>
                <Text style={[styles.messageText, { color: light }]}>Postar sem fotos</Text>
              </Tap>
            )}
          </View>
        )}
        <View style={styles.ask}>
          <Text style={styles.question}>Que cor tem seu dia?</Text>
          <Text style={[styles.answer, { color: light }]}>{label}</Text>
        </View>
        <View style={styles.balls} accessibilityRole="radiogroup">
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
        <View style={[styles.tools, { paddingBottom: typing ? 6 : Math.max(insets.bottom, 6) }]}>
          <Tap style={styles.tool} onPress={() => add('gallery')} disabled={photos.length >= MAX_PHOTOS} accessibilityLabel="Escolher fotos">
            <MaterialCommunityIcons name="image-outline" size={27} color={photos.length >= MAX_PHOTOS ? colors.glassStrong : color} />
          </Tap>
          {Platform.OS !== 'web' && (
            <Tap style={styles.tool} onPress={() => add('camera')} disabled={photos.length >= MAX_PHOTOS} accessibilityLabel="Tirar foto">
              <MaterialCommunityIcons name="camera-outline" size={27} color={photos.length >= MAX_PHOTOS ? colors.glassStrong : color} />
            </Tap>
          )}
          <Tap style={styles.tool} onPress={() => setPlace(place === null ? '' : place)} accessibilityLabel="Dizer o lugar">
            <MaterialCommunityIcons name="map-marker-outline" size={27} color={color} />
          </Tap>
          {state === 'photos' && <ActivityIndicator color={color} />}
          <View style={styles.flex} />
          {text.length > MAX_TEXT - 100 && <Text style={styles.count}>{MAX_TEXT - text.length}</Text>}
        </View>
      </View>

      <Sheet visible={asking !== null} title="Quem pode ver?" onClose={() => setAsking(null)}>
        <View style={styles.options} accessibilityRole="radiogroup">
          {(['public', 'followers'] as const).map((v) => (
            <OptionCard
              key={v}
              {...AUDIENCE[v]}
              color={color}
              selected={audience === v}
              onPress={() => {
                setChosen(v);
                if (asking === 'change') setAsking(null);
              }}
            />
          ))}
        </View>
        {asking === 'first' && (
          <>
            <Text style={card.text}>O app lembra a escolha, e dá para trocar em cada post. Seu nome aparece como {author.name}.</Text>
            <Cta label="Postar" color={color} onPress={() => post(audience, photos)} />
          </>
        )}
      </Sheet>
      {leaving && (
        <Dialog title="Sair sem postar?" text="O que você escreveu e as fotos se perdem." onClose={() => setLeaving(false)}>
          <Cta label="Continuar escrevendo" color={color} onPress={() => setLeaving(false)} />
          <DialogOption label="Sair" danger onPress={close} />
        </Dialog>
      )}
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 330, pointerEvents: 'none' },
  head: { ...column, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1c1f23' },
  post: { minWidth: 104, height: MIN_TOUCH, paddingHorizontal: 22, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  postText: { fontFamily: fonts.title, fontSize: 16, color: colors.onColor },
  content: { ...column, flexGrow: 1, flexDirection: 'row', gap: 12, paddingHorizontal: SIDE, paddingTop: 24, paddingBottom: 16 },
  side: { width: AVATAR, alignItems: 'center', gap: 13 },
  wire: { flex: 1, minHeight: 28 },
  main: { flex: 1, minWidth: 0, gap: 12 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 26 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15.5, color: colors.text },
  audience: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 9, borderRadius: 13, borderWidth: 1, borderColor: '#3a3e44' },
  audienceText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: '#d5d8dc' },
  input: { minHeight: 34, padding: 0, fontFamily: fonts.body, fontSize: 20, lineHeight: 27, color: colors.text, textAlignVertical: 'top' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingLeft: 12, borderRadius: 16, borderWidth: 1, borderColor: '#3a3e44' },
  placeInput: { flex: 1, minWidth: 0, minHeight: MIN_TOUCH, fontFamily: fonts.body, fontSize: 15, color: colors.text },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -8, alignItems: 'center', justifyContent: 'center' },
  workout: { borderRadius: 20, borderWidth: 1.5, paddingVertical: 12, gap: 8 },
  workoutHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14 },
  workoutTitle: { flex: 1, fontFamily: fonts.title, fontSize: 15.5, lineHeight: 20, color: colors.text },
  route: { alignSelf: 'center', borderRadius: 14, overflow: 'hidden' },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  contents: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: '#c9ccd1', paddingHorizontal: 14 },
  safe: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  short: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary, paddingHorizontal: 14 },
  photos: { flexDirection: 'row', gap: 8 },
  photo: { flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.card },
  drop: { alignSelf: 'flex-end', margin: 6, width: MIN_TOUCH - 8, height: MIN_TOUCH - 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.7)' },
  foot: { ...column },
  message: { paddingHorizontal: 20, paddingBottom: 12, gap: 2 },
  messageAction: { minHeight: MIN_TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
  messageText: { fontFamily: fonts.bodySemiBold, fontSize: 15 },
  ask: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  question: { fontFamily: fonts.titleMedium, fontSize: 14, lineHeight: 18, color: '#d5d8dc' },
  answer: { fontFamily: fonts.title, fontSize: 14, lineHeight: 18 },
  balls: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  ball: { width: 45, height: 45, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.divider },
  tool: { width: MIN_TOUCH + 4, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, marginRight: 10, fontVariant: ['tabular-nums'] },
  options: { gap: 10 },
});
