import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View, type TextInput } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AVATAR } from '@/components/feed/avatar';
import { CommentRow } from '@/components/feed/comment-row';
import { Composer, COMPOSER_SPACE } from '@/components/feed/composer';
import { PostCard } from '@/components/feed/post-card';
import { BehindGlass, newTarget } from '@/components/glass';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { useAuthor } from '@/feed/author';
import { addComment, useComments, usePost } from '@/feed/data';
import { conversation, postTone } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { openOnce } from '@/lib/leave';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { useDemo } from '@/profile/demo';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';

/** Um post aberto, com os comentários. Com `c`, a conversa a partir de um comentário: o que veio antes em cima, as respostas embaixo. */
export default function PostScreen() {
  const theme = useTheme();
  const { colors, lift } = theme;
  const styles = useStyles();
  const card = useCard();
  const { id, c } = useLocalSearchParams<{ id: string; c?: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const demo = useDemo();
  const uid = user?.uid;
  const author = useAuthor(uid);
  const post = usePost(id, uid);
  const comments = useComments(id, uid);
  const now = useNow(60_000);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const moved = useRef(false);
  const sent = useRef(false);
  const [under] = useState(newTarget);
  const list = comments.status === 'ready' ? comments.value : null;
  const { above, focus, replies } = useMemo(() => conversation(list ?? [], c ?? null), [c, list]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const found = post.status === 'ready' ? post.value : null;
  if (!found) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Post" fallback="/" />
        {post.status === 'loading' ? (
          <ActivityIndicator color={colors.action} style={styles.loading} />
        ) : (
          <Text style={[card.text, styles.message]}>Este post não está mais aqui.</Text>
        )}
      </View>
    );
  }

  const color = postTone(found.type, found.attachment, theme);
  /** Limpa o campo e fecha o teclado. Ao fechar, o corretor do iPhone ainda troca a última palavra e a devolveria ao campo: até ele ser tocado de novo, nada entra. */
  const clear = () => {
    sent.current = true;
    setText('');
    field.current?.blur();
  };
  const body = text.trim();
  const send = async () => {
    if (!body || busy || (!uid && !demo)) return;
    setBusy(true);
    setMessage(null);
    // O comentário aparece na hora: o cartão já fecha, e o texto volta se não gravar.
    clear();
    if (!focus) setTimeout(() => scroll.current?.scrollToEnd({ animated: !reduce }), TIME.swap);
    try {
      await addComment(uid ?? '', id, focus?.id ?? null, author.name, body);
      haptic.success();
      notify('Resposta enviada', { color });
    } catch (error) {
      // Sem internet, o Firestore guarda a resposta e manda depois: devolver o texto faria a pessoa publicar duas.
      if (error instanceof Error && error.message === 'tempo esgotado') notify('Sem internet. A resposta sai sozinha quando ela voltar.', { bad: true });
      else {
        setText(body);
        setMessage('O comentário não saiu. Confira a internet e tente de novo.');
      }
    } finally {
      setBusy(false);
    }
  };

  const row = { post: found, uid, now: new Date(now) };
  return (
    <BehindGlass>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScreenHeader title={c ? 'Conversa' : 'Post'} fallback="/" />
        <View style={styles.flex}>
          <BehindGlass target={under}>
            <ScrollView ref={scroll} onScrollBeginDrag={() => (moved.current = true)} style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + COMPOSER_SPACE }}>
              <PostCard post={found} uid={uid} now={new Date(Math.max(now, found.at.getTime()))} open={!c} linked={focus !== null} onReply={() => field.current?.focus()} onDeleted={close} />
              {above.map((a) => (
                <CommentRow key={a.id} {...row} comment={a} linked />
              ))}
              {focus && (
                // A tela abre no comentário tocado; o que veio antes fica logo acima, para quem rolar.
                <View onLayout={(e) => !moved.current && scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 64), animated: false })}>
                  <CommentRow {...row} comment={focus} focus onDeleted={close} />
                </View>
              )}
              {c && list && !focus && <Text style={[card.text, styles.center]}>Este comentário não está mais aqui.</Text>}
              <View style={styles.comments}>
                {comments.status === 'loading' && <ActivityIndicator color={color} />}
                {comments.status === 'error' && <Text style={card.text}>Não deu para carregar os comentários. Confira a internet.</Text>}
                {comments.status === 'ready' && replies.length === 0 && (!c || focus) && (
                  <Text style={[card.text, styles.center]}>{focus ? 'Ninguém respondeu ainda.' : 'Ninguém comentou ainda. Manda uma força.'}</Text>
                )}
                {replies.map(({ comment, next, more, lost }, i) => (
                  <Animated.View key={comment.id} entering={reduce || i > 8 ? undefined : FadeInDown.duration(240).delay(i * 40)}>
                    <CommentRow {...row} comment={comment} linked={next !== null} lost={lost} />
                    {next && <CommentRow {...row} comment={next} linked={more > 0} />}
                    {next && more > 0 && (
                      <Tap style={styles.moreReplies} onPress={() => router.push({ pathname: '/post/[id]', params: { id, c: comment.id } })}>
                        <View style={styles.dots}>
                          {[0, 1, 2].map((d) => (
                            <View key={d} style={styles.dot} />
                          ))}
                        </View>
                        <Text style={[styles.moreText, { color: lift(color, 0.18) }]}>{more === 1 ? 'Ver mais 1 resposta' : `Ver mais ${more} respostas`}</Text>
                      </Tap>
                    )}
                  </Animated.View>
                ))}
              </View>
            </ScrollView>
          </BehindGlass>
          <Composer
            field={field}
            to={focus ? { id: focus.authorId, name: focus.name, text: focus.text, isPost: false } : { id: found.authorId, name: found.name, text: found.text, isPost: true }}
            me={{ id: uid, name: author.name }}
            behind={under}
            color={color}
            text={text}
            onChange={(next) => !sent.current && setText(next)}
            onFocus={() => (sent.current = false)}
            busy={busy}
            message={message}
            onSend={send}
            onExpand={() => {
              openOnce({ pathname: '/responder/[id]', params: { id, ...(c && { c }), ...(body && { texto: text }) } });
              clear();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </BehindGlass>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, minWidth: 0 },
  loading: { marginTop: 60 },
  message: { marginTop: 48, textAlign: 'center' },
  center: { textAlign: 'center', marginTop: 28, paddingHorizontal: 16 },
  comments: column,
  moreReplies: { flexDirection: 'row', alignItems: 'center', gap: 10, height: MIN_TOUCH, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  dots: { width: AVATAR, alignItems: 'center', gap: 4 },
  dot: { width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: colors.glassStrong },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 14.5 },
}));
