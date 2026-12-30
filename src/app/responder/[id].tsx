import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Avatar, AVATAR } from '@/components/feed/avatar';
import { PostHead } from '@/components/feed/post-head';
import { Wire } from '@/components/neon';
import { Cta } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { useAuthor } from '@/feed/author';
import { addComment, useComments, usePost } from '@/feed/data';
import { rowPhotos, wholePhotos } from '@/feed/photo-size';
import { MAX_COMMENT, numbersOf, postTone, timeAgo } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { afterWindow, useClose } from '@/lib/leave';
import { useNow } from '@/lib/now';
import { useDemo } from '@/profile/demo';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

const SIDE = 16;
const GAP = 12;
const PHOTOS_GAP = 6;
/** Pequena, para a resposta caber acima do teclado. */
const PHOTO_HEIGHT = 110;

/** Responder a um post ou, com `c`, a um comentário dele: ele em cima, a resposta embaixo, ligados pelo fio, e o teclado já aberto. */
export default function ReplyScreen() {
  const theme = useTheme();
  const { colors, lift } = theme;
  const styles = useStyles();
  const card = useCard();
  const { id, c, texto } = useLocalSearchParams<{ id: string; c?: string; texto?: string }>();
  const insets = useSafeAreaInsets();
  const room = Math.min(useWindowDimensions().width, 560) - SIDE * 2 - AVATAR - GAP;
  const { user } = useAuth();
  const demo = useDemo();
  const uid = user?.uid;
  const author = useAuthor(uid);
  const post = usePost(id, uid);
  const comments = useComments(id, uid);
  const now = useNow(60_000);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [text, setText] = useState(texto ?? '');
  // No celular o campo cresce sozinho; no navegador, não.
  const [tall, setTall] = useState(0);
  const [state, setState] = useState<'idle' | 'sending' | 'queued'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const body = text.trim();
  // Enquanto envia, o que a pessoa escreveu já está salvo: sair não pergunta nada.
  const dirty = body !== '' && state === 'idle';
  const { close, gone } = useClose();
  const leave = () => (dirty ? setLeaving(true) : close());
  const discard = () => {
    setLeaving(false);
    afterWindow(close);
  };
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dirty) setLeaving(true);
      return dirty;
    });
    return () => back.remove();
  }, [dirty]);

  const found = post.status === 'ready' ? post.value : null;
  const to = c && comments.status === 'ready' ? (comments.value.find((x) => x.id === c) ?? null) : null;
  const loading = post.status === 'loading' || (Boolean(c) && comments.status === 'loading');
  const target = found && (c ? to : found);
  const color = found ? postTone(found.type, found.attachment, theme) : colors.action;
  const light = lift(color, 0.18);
  const photos = found?.photos ?? [];
  const sizes = photos.length > 2 ? rowPhotos(photos, room, PHOTO_HEIGHT) : wholePhotos(photos, room, PHOTO_HEIGHT, PHOTOS_GAP);
  const ready = body !== '' && state === 'idle' && author.ready && target !== null && (Boolean(uid) || demo);

  const send = async () => {
    if (state === 'queued') return close();
    if (!ready) return;
    setMessage(null);
    setState('sending');
    try {
      await addComment(uid ?? '', id, c ?? null, author.name, body);
      haptic.success();
      close();
      notify('Resposta enviada', { color });
    } catch (error) {
      // Sem internet, o Firestore guarda a resposta e manda depois: tentar de novo publicaria duas.
      const late = error instanceof Error && error.message === 'tempo esgotado';
      const code = (error as { code?: unknown } | null)?.code;
      if (gone.current) return notify(late ? 'Sem internet. A resposta sai sozinha quando ela voltar.' : 'A resposta não saiu. Tente de novo em instantes.', { bad: true });
      setState(late ? 'queued' : 'idle');
      setMessage(
        late
          ? 'Sem internet. A resposta sai sozinha quando ela voltar, se o app continuar aberto.'
          : code === 'permission-denied'
            ? 'O servidor do Fitmeleon recusou a resposta. O post pode ter sido apagado.'
            : 'A resposta não saiu. Tente de novo em instantes.',
      );
    }
  };

  const numbers = !c && found?.attachment ? numbersOf(found.attachment).map((n) => (n.label === 'cardio' ? `${n.value} de cardio` : n.value)).join(' · ') : '';
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <View style={[styles.head, { paddingTop: insets.top }]}>
        <Tap style={styles.close} onPress={leave} accessibilityLabel="Fechar">
          <MaterialCommunityIcons name="close" size={23} color={colors.text} />
        </Tap>
        <View style={styles.flex} />
        {text.length > MAX_COMMENT - 100 && <Text style={styles.count}>{MAX_COMMENT - text.length}</Text>}
        <Tap hitSlop={8} onPress={send} disabled={!ready && state !== 'queued'} accessibilityState={{ disabled: !ready && state !== 'queued', busy: state === 'sending' }}>
          <View style={[styles.send, { backgroundColor: color, opacity: ready || state !== 'idle' ? 1 : 0.4 }]}>
            {state === 'sending' ? <ActivityIndicator size="small" color={colors.onColor} /> : <Text style={styles.sendText}>{state === 'queued' ? 'Fechar' : 'Responder'}</Text>}
          </View>
        </Tap>
      </View>

      {!found || !target ? (
        loading ? (
          <ActivityIndicator color={colors.action} style={styles.loading} />
        ) : (
          <Text style={[card.text, styles.gone]}>{c && found ? 'Este comentário não está mais aqui.' : 'Este post não está mais aqui.'}</Text>
        )
      ) : (
        <ScrollView
          ref={scroll}
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          // Post comprido sobe e a resposta fica sempre à vista, colada no teclado.
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
          onLayout={() => scroll.current?.scrollToEnd({ animated: false })}>
          <View style={styles.row}>
            <View style={styles.side}>
              <Avatar id={target.authorId} name={target.name} color={c ? undefined : color} />
              <Wire color={color} style={styles.wire} />
            </View>
            <View style={styles.post}>
              <View style={styles.line}>
                {to ? (
                  <>
                    <Text style={styles.name} numberOfLines={1}>
                      {to.name}
                    </Text>
                    <VipSeal id={to.authorId} />
                    <Text style={styles.time}>· {timeAgo(to.at, new Date(Math.max(now, to.at.getTime())))}</Text>
                  </>
                ) : (
                  <PostHead post={found} now={new Date(Math.max(now, found.at.getTime()))} />
                )}
              </View>
              {target.text !== '' && <Text style={styles.text}>{target.text}</Text>}
              {!to && photos.length > 0 && (
                <ScrollView horizontal scrollEnabled={photos.length > 2} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.strip} contentContainerStyle={styles.photos}>
                  {photos.map((p, i) => (
                    <Image key={p.url} source={p.url} style={[styles.photo, sizes[i]]} contentFit="cover" accessibilityLabel={`Foto ${i + 1} do post`} />
                  ))}
                </ScrollView>
              )}
              {numbers !== '' && (
                <Text style={styles.numbers} numberOfLines={1}>
                  {[found.attachment?.title, numbers].filter(Boolean).join(' · ')}
                </Text>
              )}
              <Text style={styles.to}>
                Respondendo a <Text style={{ color: light }}>{target.name}</Text>
              </Text>
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.side}>
              <Avatar id={uid} name={author.name} color={color} />
            </View>
            <TextInput
              style={[styles.input, Platform.OS === 'web' && { height: Math.max(40, tall) }]}
              onContentSizeChange={(e) => Platform.OS === 'web' && setTall(e.nativeEvent.contentSize.height)}
              value={text}
              onChangeText={setText}
              maxLength={MAX_COMMENT}
              multiline
              autoFocus
              editable={state !== 'queued'}
              scrollEnabled={false}
              placeholder="Escreva sua resposta"
              placeholderTextColor={colors.placeholder}
              selectionColor={color}
              cursorColor={color}
              accessibilityLabel="Sua resposta"
            />
          </View>
        </ScrollView>
      )}

      {message && (
        <View style={styles.message} accessibilityLiveRegion="polite">
          <Text style={card.text}>{message}</Text>
        </View>
      )}
      {leaving && (
        <Dialog title="Sair sem responder?" text="O que você escreveu se perde." onClose={() => setLeaving(false)}>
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
  head: { ...column, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: -11, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, marginRight: 12, fontVariant: ['tabular-nums'] },
  send: { minWidth: 96, height: 32, paddingHorizontal: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sendText: { fontFamily: fonts.title, fontSize: 14.5, lineHeight: 19, color: colors.onColor },
  loading: { marginTop: 60 },
  gone: { marginTop: 48, textAlign: 'center' },
  content: { ...column, paddingHorizontal: SIDE, paddingTop: 10, paddingBottom: 16 },
  row: { flexDirection: 'row', gap: GAP },
  side: { width: AVATAR, alignItems: 'center' },
  wire: { flex: 1, minHeight: 20, marginVertical: 9 },
  post: { flex: 1, minWidth: 0, paddingBottom: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 21 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  time: { fontFamily: fonts.body, color: colors.textSecondary },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.text, marginTop: 1 },
  strip: { flexGrow: 0, marginTop: 8, marginRight: -SIDE },
  photos: { gap: PHOTOS_GAP, paddingRight: SIDE },
  photo: { borderRadius: 12, backgroundColor: colors.card },
  numbers: { fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.soft, marginTop: 6 },
  to: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary, marginTop: 10 },
  input: { flex: 1, minHeight: 40, padding: 0, paddingTop: 8, fontFamily: fonts.body, fontSize: 18, lineHeight: 24, color: colors.text, textAlignVertical: 'top' },
  message: { ...column, paddingHorizontal: 16, paddingVertical: 10 },
}));
