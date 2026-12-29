import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Face } from '@/components/face';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { ScreenHeader } from '@/components/profile/screen-header';
import { daysText, Podium } from '@/components/ranking/podium';
import { SlidingTabs } from '@/components/sliding-tabs';
import { notify } from '@/components/toast';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { DEMO_ME, useDemo } from '@/profile/demo';
import { useMe } from '@/profile/me';
import type { Ranked } from '@/profile/rank';
import { useRanking, type Circle } from '@/profile/ranking';
import { fonts, STAGGER, themed, useTheme } from '@/theme';

const TABS = ['Seguindo', 'Geral'] as const;
const SIDE = 16;
const MAX = 520;

/** Do quarto lugar em diante: posição, foto, nome e o número de dias. */
function Line({ place, person, url, mine, order = 0 }: { place: number | null; person: Pick<Ranked, 'name' | 'days'>; url: string | null; mine: boolean; order?: number }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.duration(240).delay(500 + Math.min(order, 8) * STAGGER)} style={[styles.line, mine && styles.mine]} accessible
      accessibilityLabel={`${place ? `${place}º lugar: ` : ''}${mine ? 'você' : person.name}, ${daysText(person.days)}`}>
      <Text style={[styles.place, mine && styles.green]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
        {place ?? '–'}
      </Text>
      <Face name={person.name} url={url} size={40} />
      <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {person.name}
      </Text>
      <Text style={[styles.days, mine && styles.green]} maxFontSizeMultiplier={1.3}>
        {person.days}
      </Text>
    </Animated.View>
  );
}

/** Quem está há mais dias seguidos treinando. Só aparece quem escolheu entrar. */
export default function Ranking() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX) - SIDE * 2;
  const { user } = useAuth();
  const demo = useDemo();
  const me = useMe(user?.uid);
  const [circle, setCircle] = useState<Circle>('Geral');
  const { list, mine, joined, place, join, leave, again } = useRanking(user?.uid, circle);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const id = demo ? DEMO_ME : (user?.uid ?? '');
  const people = list.status === 'ready' ? list.value : [];
  const listed = people.some((p) => p.id === id);
  const enter = async () => {
    setBusy(true);
    await join().then(again, () => notify('Não deu para entrar agora. Tente de novo', { bad: true }));
    setBusy(false);
  };
  const quit = () => {
    setLeaving(false);
    leave().then(again, () => notify('Não deu para sair agora. Tente de novo', { bad: true }));
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Ranking" fallback="/"
        right={
          <View style={styles.kind}>
            <MaterialCommunityIcons name="fire" size={18} color={modalities.meal.color} />
            <Text style={styles.kindText} maxFontSizeMultiplier={1.2}>
              Sequência
            </Text>
          </View>
        }
      />
      <View style={styles.tabs}>
        <SlidingTabs tabs={TABS} active={circle} onChange={setCircle} />
      </View>
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        {list.status === 'loading' && <ActivityIndicator style={styles.wait} color={colors.action} />}
        {list.status === 'error' && (
          <View style={styles.message}>
            <Text style={styles.empty}>Não deu para carregar o Ranking</Text>
            <TextButton label="Tentar de novo" onPress={again} />
          </View>
        )}
        {list.status === 'ready' && people.length === 0 && (
          <View style={styles.message}>
            <Text style={styles.empty}>{circle === 'Seguindo' ? 'Ninguém que você segue está no Ranking' : 'O pódio está vazio'}</Text>
          </View>
        )}
        {people.length > 0 && (
          <>
            <Podium key={circle} top={people} width={width} me={{ id, url: me.url }} />
            <View key={`${circle} lista`} style={styles.list}>
              {people.slice(3).map((p, i) => (
                <Line key={p.id} place={i + 4} person={p} url={p.id === id ? me.url : null} mine={p.id === id} order={i} />
              ))}
            </View>
          </>
        )}
        {list.status === 'ready' && joined && !listed && circle === 'Geral' && mine && mine.days > 0 && (
          <View style={styles.far}>
            <Line place={demo ? 312 : place} person={{ name: mine.name, days: mine.days }} url={me.url} mine order={6} />
          </View>
        )}
        {list.status !== 'loading' && joined === false && mine && (
          <View style={styles.enter}>
            <Text style={styles.terms}>
              {mine.days > 0 ? 'Quem usa o app verá seu nome, sua sequência, seu recorde e sua modalidade mais feita' : 'Treine hoje para começar uma sequência e entrar'}
            </Text>
            <Cta label="Entrar no Ranking" onPress={() => void enter()} disabled={mine.days === 0} busy={busy} />
          </View>
        )}
        {joined && !demo && <TextButton label="Sair do Ranking" onPress={() => setLeaving(true)} />}
      </ScrollView>
      {leaving && (
        <Dialog title="Sair do Ranking?" text="Sua sequência continua no seu perfil." onClose={() => setLeaving(false)}>
          <Cta label="Ficar" onPress={() => setLeaving(false)} />
          <DialogOption label="Sair" onPress={quit} danger />
        </Dialog>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 12 },
  kindText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  tabs: { width: '100%', maxWidth: MAX, alignSelf: 'center' },
  page: { width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: SIDE, paddingTop: 12 },
  wait: { marginTop: 120 },
  message: { alignItems: 'center', gap: 12, paddingVertical: 96 },
  empty: { fontFamily: fonts.titleMedium, fontSize: 18, lineHeight: 24, textAlign: 'center', color: colors.text },
  list: { marginTop: 14 },
  line: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 18 },
  mine: { backgroundColor: `${colors.action}1f` },
  far: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: colors.line },
  place: { width: 34, fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 23, textAlign: 'center', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  name: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  days: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.text, fontVariant: ['tabular-nums'] },
  green: { color: colors.action },
  enter: { gap: 12, marginTop: 20 },
  terms: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.textSecondary },
}));
