import { useState } from 'react';
import { Text, View } from 'react-native';

import { useFollows } from '@/feed/follows';
import type { Post } from '@/feed/post';
import { useDemo } from '@/profile/demo';
import { useBio, useClosed } from '@/profile/faces';
import { fonts, themed } from '@/theme';
import { FollowButton } from './follow-button';
import { PersonRow } from './person-row';

const FEW = 3;
type Person = { id: string; name: string };

function Suggestion({ id, name, uid }: Person & { uid: string | undefined }) {
  const bio = useBio(id);
  // Sem perfil salvo ainda não dá para seguir.
  if (useClosed(id) === null) return null;
  return (
    <PersonRow id={id} name={name} text={bio.replace(/\s+/g, ' ')}>
      <FollowButton id={id} name={name} uid={uid} />
    </PersonRow>
  );
}

/** "Quem seguir", no meio do feed: quem postou nesta semana e a pessoa ainda não segue. Quem ela acabou de seguir continua na lista. */
export function WhoToFollow({ posts, uid }: { posts: Post[]; uid: string | undefined }) {
  const styles = useStyles();
  const follows = useFollows(uid);
  const me = useDemo() ? 'eu' : uid;
  const [people, setPeople] = useState<Person[] | null>(null);
  if (!people && follows && posts.length > 0) {
    const others = new Map(posts.filter((p) => p.authorId !== me && !follows.has(p.authorId)).map((p) => [p.authorId, p.name]));
    setPeople([...others].slice(0, FEW).map(([id, name]) => ({ id, name })));
  }
  if (!people || people.length === 0) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        Quem seguir
      </Text>
      {people.map((p) => (
        <Suggestion key={p.id} {...p} uid={uid} />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 10, paddingTop: 14, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  title: { fontFamily: fonts.title, fontSize: 18, lineHeight: 24, color: colors.text, marginBottom: 4 },
}));
