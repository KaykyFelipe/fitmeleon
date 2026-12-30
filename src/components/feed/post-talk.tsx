import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { BehindGlass, newTarget } from '@/components/glass';
import { Tap } from '@/components/tap';
import { useComments } from '@/feed/data';
import { conversation, postTone, type Comment, type Post } from '@/feed/post';
import { TALK_EDGE } from '@/feed/viewer';
import { useWriting } from '@/feed/writing';
import { useReduceMotion } from '@/lib/motion';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { fonts, SNAP, themed, TIME, useTheme } from '@/theme';
import { CommentBody } from './comment-body';
import { Composer, COMPOSER_SPACE } from './composer';
import { OpenPost } from './open-post';
import { Thread } from './thread';

/** Quanto puxar, ou a que velocidade, para a folha descer e a foto voltar a crescer. */
const LET_GO = 90;
const FLICK = 900;
/** No Android, o teclado aberto dentro de uma janela não avisa o app, e cobriria o campo: lá, tocar nele abre a tela de resposta. */
const HERE = Platform.OS !== 'android';

type Props = {
  post: Post;
  uid: string | undefined;
  now: Date;
  /** De 0 a 1: quanto a folha já subiu. A foto encolhe junto. */
  up: SharedValue<number>;
  /** De 0 a 1: o teclado abriu, e a folha sobe mais um pouco. */
  typing: SharedValue<number>;
  /** Já abre com o teclado. */
  write: boolean;
  onClose: () => void;
  /** Responder na tela inteira: ao post ou a um comentário, com o que já foi escrito. */
  onReply: (commentId?: string, text?: string) => void;
  onConversation: (commentId: string) => void;
  onShare?: () => void;
  onMenu?: (e: GestureResponderEvent, comment: Comment) => void;
};

/** O post embaixo da foto aberta: quem postou, a legenda, curtir, comentar e os comentários. Puxar para baixo devolve a foto. */
export function PostTalk({ post, uid, now, up, typing, write, onClose, onReply, onConversation, onShare, onMenu }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const keyboard = useKeyboardOpen();
  const comments = useComments(post.id, uid);
  const [under] = useState(newTarget);
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const color = postTone(post.type, post.attachment, theme);
  const words = useWriting({ uid, postId: post.id, to: null, color, onSent: () => setTimeout(() => scroll.current?.scrollToEnd({ animated: !reduce }), TIME.swap) });
  const { replies } = useMemo(() => conversation(comments.status === 'ready' ? comments.value : [], null), [comments]);

  const { field } = words;
  useEffect(() => {
    if (!write) return;
    const timer = setTimeout(() => field.current?.focus(), TIME.swap);
    return () => clearTimeout(timer);
  }, [field, write]);
  useEffect(() => typing.set(withTiming(keyboard ? 1 : 0, { duration: reduce ? 0 : TIME.swap })), [keyboard, reduce, typing]);

  const tall = window.height * (1 - TALK_EDGE.calm);
  const scrolled = useSharedValue(0);
  /** O que o dedo andou enquanto a lista ainda rolava: não conta para a folha. */
  const spent = useSharedValue(0);
  const native = Gesture.Native();
  const pull = Gesture.Pan()
    .activeOffsetY([-1000, 6])
    .failOffsetX([-28, 28])
    .simultaneousWithExternalGesture(native)
    .onStart(() => spent.set(0))
    .onUpdate((e) => {
      if (scrolled.get() > 0 && up.get() === 1) spent.set(e.translationY);
      else up.set(1 - Math.max(0, Math.min(1, (e.translationY - spent.get()) / tall)));
    })
    .onEnd((e) => {
      if (up.get() === 1) return;
      if ((1 - up.get()) * tall > LET_GO || e.velocityY > FLICK) scheduleOnRN(onClose);
      else up.set(withSpring(1, SNAP));
    });
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.set(e.contentOffset.y);
  });
  const place = useAnimatedStyle(() => ({
    marginTop: window.height * (TALK_EDGE.calm + (TALK_EDGE.typing - TALK_EDGE.calm) * typing.get()),
    transform: [{ translateY: (1 - up.get()) * window.height }],
  }));

  return (
    <KeyboardAvoidingView style={styles.all} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.View style={[styles.sheet, place]} onAccessibilityEscape={onClose}>
        <GestureDetector gesture={pull}>
          <View style={styles.flex} collapsable={false}>
            <View style={styles.grip}>
              <View style={styles.handle} />
            </View>
            <BehindGlass target={under}>
              <GestureDetector gesture={native}>
                <Animated.ScrollView ref={scroll} style={styles.flex} bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled" scrollEventThrottle={16} onScroll={onScroll} contentContainerStyle={{ paddingBottom: insets.bottom + COMPOSER_SPACE }}>
                  <View style={styles.post}>
                    <OpenPost post={post} uid={uid} onReply={() => onReply()} onShare={onShare} />
                  </View>
                  <Thread
                    status={comments.status}
                    replies={replies}
                    color={color}
                    empty="Ninguém comentou ainda. Manda uma força."
                    onMore={onConversation}
                    row={(comment, look) => (
                      <CommentBody {...look} comment={comment} post={post} uid={uid} now={now} onOpen={() => onConversation(comment.id)} onReply={() => onReply(comment.id)} onMenu={onMenu && ((e) => onMenu(e, comment))} />
                    )}
                  />
                </Animated.ScrollView>
              </GestureDetector>
            </BehindGlass>
          </View>
        </GestureDetector>
        {HERE ? (
          <Composer
            field={field}
            to={{ id: post.authorId, name: post.name, text: post.text, isPost: true }}
            me={words.me}
            behind={under}
            color={color}
            text={words.text}
            onChange={words.change}
            onFocus={words.focus}
            busy={words.busy}
            message={words.message}
            onSend={words.send}
            onExpand={() => onReply(undefined, words.body ? words.text : undefined)}
          />
        ) : (
          <View style={[styles.low, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Tap style={styles.write} onPress={() => onReply()} accessibilityLabel="Escrever um comentário">
              <Text style={styles.hint} maxFontSizeMultiplier={1.3}>
                Escreva um comentário
              </Text>
            </Tap>
          </View>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  all: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  flex: { flex: 1 },
  sheet: { flex: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', backgroundColor: colors.background },
  grip: { height: 22, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 38, height: 4.5, borderRadius: 3, backgroundColor: colors.glassStrong },
  post: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 10, paddingTop: 4, paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  low: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, paddingTop: 8, backgroundColor: colors.background },
  write: { minHeight: 48, borderRadius: 24, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.card },
  hint: { fontFamily: fonts.body, fontSize: 16, color: colors.textSecondary },
}));
