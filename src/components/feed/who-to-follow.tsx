import { useState } from 'react';
import { Text, View } from 'react-native';

import { VipSeal } from '@/components/profile/seal';
import { useFollows } from '@/feed/follows';
import { useOpenPerson } from '@/feed/open-person';
import type { Post } from '@/feed/post';
import { useDemo } from '@/profile/demo';
import { useSaved } from '@/profile/faces';
import { fonts, themed } from '@/theme';
import { Avatar } from './avatar';
import { FollowButton } from './follow-button';

const FEW = 3;
type Person = { id: string; name: string };

function Suggestion({ id, name, uid }: Person & { uid: string | undefined }) {
  const styles = useStyles();
  const person = useOpenPerson(id);
  return (
    <View style={styles.card}>
      <Avatar id={id} name={name} size={56} onPress={person} />
      <View style={styles.line}>
        <Text style={styles.name} numberOfLines={1} onPress={person} suppressHighlighting>
          {name}
        </Text>
        <VipSeal id={id} />
      </View>
      <View style={styles.follow}>
        <FollowButton id={id} name={name} uid={uid} small wide />
      </View>
    </View>
  );
}

/**
 * "Quem seguir", no meio do feed: quem postou nesta semana e a pessoa ainda não segue. Quem ela acabou de seguir continua na lista.
 * O fundo e os cartões lado a lado separam o painel dos posts.
 */
export function WhoToFollow({ posts, uid }: { posts: Post[]; uid: string | undefined }) {
  const styles = useStyles();
  const follows = useFollows(uid);
  const me = useDemo() ? 'eu' : uid;
  const [people, setPeople] = useState<Person[] | null>(null);
  if (!people && follows && posts.length > 0) {
    const others = new Map(posts.filter((p) => p.authorId !== me && !follows.has(p.authorId)).map((p) => [p.authorId, p.name]));
    setPeople([...others].slice(0, FEW).map(([id, name]) => ({ id, name })));
  }
  // Sem perfil salvo ainda não dá para seguir.
  const saved = useSaved((people ?? []).map((p) => p.id));
  const shown = (people ?? []).filter((p) => saved.includes(p.id));
  if (shown.length === 0) return null;
  return (
    <View style={styles.room}>
      <View style={styles.panel}>
        <Text style={styles.title} accessibilityRole="header">
          Quem seguir
        </Text>
        <View style={styles.people}>
          {shown.map((p) => (
            <Suggestion key={p.id} {...p} uid={uid} />
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  room: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 10 },
  panel: { padding: 12, gap: 10, borderRadius: 20, backgroundColor: colors.card },
  title: { fontFamily: fonts.title, fontSize: 16, lineHeight: 22, color: colors.text, textAlign: 'center' },
  people: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  card: { flex: 1, maxWidth: 170, minWidth: 0, alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingTop: 14, paddingBottom: 10, borderRadius: 14, backgroundColor: colors.background },
  line: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 20, color: colors.text },
  follow: { alignSelf: 'stretch' },
}));
