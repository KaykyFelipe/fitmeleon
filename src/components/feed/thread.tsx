import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useCard } from '@/components/profile/card';
import { Tap } from '@/components/tap';
import type { Comment, conversation } from '@/feed/post';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { AVATAR } from './avatar';

type Props = {
  status: 'loading' | 'error' | 'ready';
  replies: ReturnType<typeof conversation>['replies'];
  color: string;
  /** O que dizer sem nenhum comentário. */
  empty: string | null;
  row: (comment: Comment, look: { linked: boolean; lost?: boolean }) => ReactNode;
  /** Abre a conversa a partir deste comentário. */
  onMore: (id: string) => void;
};

/** Os comentários de um post, cada um com a primeira resposta embaixo. */
export function Thread({ status, replies, color, empty, row, onMore }: Props) {
  const { lift } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const reduce = useReduceMotion();
  return (
    <View style={styles.comments}>
      {status === 'loading' && <ActivityIndicator color={color} style={styles.loading} />}
      {status === 'error' && <Text style={[card.text, styles.center]}>Não deu para carregar os comentários. Confira a internet.</Text>}
      {status === 'ready' && replies.length === 0 && empty && <Text style={[card.text, styles.center]}>{empty}</Text>}
      {replies.map(({ comment, next, more, lost }, i) => (
        <Animated.View key={comment.id} entering={reduce || i > 8 ? undefined : FadeInDown.duration(240).delay(i * 40)}>
          {row(comment, { linked: next !== null, lost })}
          {next && row(next, { linked: more > 0 })}
          {next && more > 0 && (
            <Tap style={styles.more} onPress={() => onMore(comment.id)}>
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
  );
}

const useStyles = themed(({ colors }) => ({
  comments: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  loading: { marginTop: 28 },
  center: { textAlign: 'center', marginTop: 28, paddingHorizontal: 16 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 10, height: MIN_TOUCH, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  dots: { width: AVATAR, alignItems: 'center', gap: 4 },
  dot: { width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: colors.glassStrong },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 14.5 },
}));
