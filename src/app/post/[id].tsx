import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/feed/avatar';
import { PostCard } from '@/components/feed/post-card';
import { PostMenu } from '@/components/feed/post-menu';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { useAuthor } from '@/feed/author';
import { addComment, removeComment, useComments, usePost } from '@/feed/data';
import { MAX_COMMENT, timeAgo, type Comment } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useDemo } from '@/profile/demo';
import { colors, fonts, MIN_TOUCH, MODALITIES } from '@/theme';

/** Um post aberto, com os comentários. */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const { user } = useAuth();
  const demo = useDemo();
  const uid = user?.uid;
  const me = demo ? 'eu' : uid;
  const author = useAuthor(uid);
  const post = usePost(id);
  const comments = useComments(id, uid);
  const now = useNow(60_000);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [menu, setMenu] = useState<Comment | null>(null);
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

  const { color } = MODALITIES[found.type];
  const body = text.trim();
  const send = async () => {
    if (!body || busy || (!uid && !demo)) return;
    setBusy(true);
    setFailed(false);
    try {
      // O comentário aparece na hora: o campo já esvazia, e o texto volta se não gravar.
      setText('');
      await addComment(uid ?? '', id, author.name, body);
    } catch {
      setText(body);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <ScreenHeader title="Post" fallback="/" />
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <PostCard post={found} uid={uid} now={new Date(Math.max(now, found.at.getTime()))} open onDeleted={close} />
        <View style={styles.comments}>
          {comments.status === 'loading' && <ActivityIndicator color={color} />}
          {comments.status === 'error' && <Text style={card.text}>Não deu para carregar os comentários. Confira a internet.</Text>}
          {comments.status === 'ready' && comments.value.length === 0 && <Text style={[card.text, styles.center]}>Ninguém comentou ainda. Manda uma força.</Text>}
          {comments.status === 'ready' &&
            comments.value.map((c, i) => (
              <Animated.View key={c.id} entering={reduce || i > 8 ? undefined : FadeInDown.duration(240).delay(i * 40)} style={styles.comment}>
                <Avatar name={c.name} />
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>
                    {c.name}
                    <Text style={styles.time}> · {timeAgo(c.at, new Date(Math.max(now, c.at.getTime())))}</Text>
                  </Text>
                  <Text style={styles.text}>{c.text}</Text>
                </View>
                <Tap style={styles.more} onPress={() => setMenu(c)} accessibilityLabel={`Opções do comentário de ${c.name}`}>
                  <MaterialCommunityIcons name="dots-horizontal" size={20} color={colors.textSecondary} />
                </Tap>
              </Animated.View>
            ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: typing ? 10 : insets.bottom + 10 }]}>
        {failed && <Text style={[card.text, styles.failed]}>O comentário não saiu. Confira a internet e tente de novo.</Text>}
        <View style={styles.write}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            maxLength={MAX_COMMENT}
            multiline
            placeholder="Escreva um comentário"
            placeholderTextColor={colors.textSecondary}
            selectionColor={color}
            cursorColor={color}
            accessibilityLabel="Comentário"
          />
          <Tap style={[styles.send, { backgroundColor: body ? color : colors.cardBorder }]} onPress={send} disabled={!body || busy} accessibilityLabel="Enviar comentário">
            {busy ? <ActivityIndicator color={colors.onColor} /> : <MaterialCommunityIcons name="arrow-up" size={24} color={body ? colors.onColor : colors.textSecondary} />}
          </Tap>
        </View>
      </View>
      {menu && (uid || demo) && (
        <PostMenu
          target={{ postId: id, commentId: menu.id, authorId: menu.authorId, name: menu.name }}
          uid={uid ?? ''}
          mine={menu.authorId === me}
          canDelete={menu.authorId === me || found.authorId === me}
          onClose={() => setMenu(null)}
          onDelete={() => removeComment(id, menu.id)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, minWidth: 0 },
  loading: { marginTop: 60 },
  message: { marginTop: 48, textAlign: 'center' },
  center: { textAlign: 'center', marginTop: 28, paddingHorizontal: 16 },
  content: { paddingBottom: 24 },
  comments: column,
  comment: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2b2f34' },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: colors.text },
  time: { fontFamily: fonts.body, color: colors.textSecondary },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -10, marginRight: -11, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10, paddingHorizontal: 16 },
  failed: { ...column, marginBottom: 8 },
  write: { ...column, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    flex: 1, minHeight: MIN_TOUCH, maxHeight: 120, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.cardBorder, fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.text,
  },
  send: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
