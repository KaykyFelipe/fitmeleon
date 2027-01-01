import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Face } from '@/components/face';
import { usePages } from '@/components/feed/use-pages';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { ScreenHeader } from '@/components/profile/screen-header';
import { VipSeal } from '@/components/profile/seal';
import { daysText, Podium } from '@/components/ranking/podium';
import { SlidingTabs } from '@/components/sliding-tabs';
import { notify } from '@/components/toast';
import { useOpenPerson } from '@/feed/open-person';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { DEMO_ME, useDemo } from '@/profile/demo';
import { useMe } from '@/profile/me';
import type { Ranked } from '@/profile/rank';
import { useRanking, useRankMember, type Circle } from '@/profile/ranking';
import { fonts, STAGGER, themed, useTheme } from '@/theme';

const TABS = ['Geral', 'Seguindo'] as const;
const SIDE = 16;
const MAX = 520;

/** Do quarto lugar em diante: posição, foto, nome e o número de dias. */
function Line({ place, person, url, mine, order = 0 }: { place: number | null; person: Pick<Ranked, 'name' | 'days'> & { id?: string }; url: string | null; mine: boolean; order?: number }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const open = useOpenPerson(person.id);
  return (
    <Pressable onPress={open} disabled={!open} accessible={false}>
      <Animated.View
        entering={reduce ? undefined : FadeInDown.duration(240).delay(500 + Math.min(order, 8) * STAGGER)} style={[styles.line, mine && styles.mine]} accessible
        accessibilityLabel={`${place ? `${place}º lugar: ` : ''}${mine ? 'você' : person.name}, ${daysText(person.days)}`}>
        <Text style={[styles.place, mine && styles.green]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
          {place ?? '–'}
        </Text>
        <Face name={person.name} url={url} size={40} />
        <View style={styles.who}>
          <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {person.name}
          </Text>
          <VipSeal id={person.id} />
        </View>
        <Text style={[styles.days, mine && styles.green]} maxFontSizeMultiplier={1.3}>
          {person.days}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/** Uma das abas: o pódio e, embaixo, os outros. As duas ficam prontas, para aparecerem inteiras enquanto o dedo desliza. */
function Page({ circle, width, active, member }: { circle: Circle; width: number; active: boolean; member: ReturnType<typeof useRankMember> }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const demo = useDemo();
  const me = useMe(user?.uid);
  const { joined, join, leave } = member;
  const { list, closed, mine, place, again } = useRanking(user?.uid, circle);
  const [leaving, setLeaving] = useState(false);
  const [entering, setEntering] = useState(false);

  const id = demo ? DEMO_ME : (user?.uid ?? '');
  const people = list.status === 'ready' ? list.value : [];
  const listed = people.some((p) => p.id === id);
  const enter = () => {
    setEntering(true);
    join()
      .then(() => notify(mine?.days ? 'Você entrou no Ranking' : 'Você entrou. Treine para aparecer'), () => notify('Não deu para entrar agora. Tente de novo', { bad: true }))
      .finally(() => setEntering(false));
  };
  const quit = () => {
    setLeaving(false);
    leave().then(again, () => notify('Não deu para sair agora. Tente de novo', { bad: true }));
  };

  return (
    <View style={{ width }} aria-hidden={!active} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        {joined === false && list.status !== 'loading' && (
          <View style={styles.enter}>
            <Cta label="Entrar no Ranking" busy={entering} onPress={enter} />
            <Text style={styles.sees}>{mine?.private ? 'Seus seguidores veem' : 'Todo mundo do app vê'} seu nome, sua foto e seus dias seguidos.</Text>
          </View>
        )}
        {list.status === 'loading' && <ActivityIndicator style={styles.wait} color={colors.action} />}
        {list.status === 'error' && (
          <View style={styles.message}>
            <Text style={styles.empty}>{closed ? 'O Ranking ainda não foi ligado no servidor' : 'Não deu para carregar o Ranking'}</Text>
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
            <Podium top={people} width={Math.min(width, MAX) - SIDE * 2} me={{ id, url: me.url }} />
            <View style={styles.list}>
              {people.slice(3).map((p, i) => (
                <Line key={p.id} place={i + 4} person={p} url={p.id === id ? me.url : null} mine={p.id === id} order={i} />
              ))}
            </View>
          </>
        )}
        {list.status === 'ready' && joined && !listed && circle === 'Geral' && mine && mine.days > 0 && (
          <View style={styles.far}>
            <Line place={demo ? 312 : place} person={{ id, name: mine.name, days: mine.days }} url={me.url} mine order={6} />
          </View>
        )}
        {joined && <TextButton label="Sair do Ranking" onPress={() => setLeaving(true)} />}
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

/** Quem está há mais dias seguidos treinando, em Geral e Seguindo, lado a lado. Só aparece quem tocou em Entrar. */
export default function Ranking() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const member = useRankMember(user?.uid);
  const [circle, setCircle] = useState<Circle>('Geral');
  const pages = usePages(TABS.length, (index) => setCircle(TABS[index]));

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
        <SlidingTabs
          tabs={TABS} active={circle} position={pages.position}
          onChange={(next) => {
            pages.go(TABS.indexOf(next));
            setCircle(next);
          }}
        />
      </View>
      <GestureDetector gesture={pages.gesture} touchAction="pan-y">
        <Animated.View style={[styles.pages, { width: pages.width * TABS.length }, pages.slide]}>
          {TABS.map((tab) => (
            <Page key={tab} circle={tab} width={pages.width} active={tab === circle} member={member} />
          ))}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: colors.background },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 12 },
  kindText: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  tabs: { width: '100%', maxWidth: MAX, alignSelf: 'center' },
  pages: { flex: 1, flexDirection: 'row' },
  page: { width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: SIDE, paddingTop: 12 },
  wait: { marginTop: 120 },
  message: { alignItems: 'center', gap: 12, paddingVertical: 96 },
  empty: { fontFamily: fonts.titleMedium, fontSize: 18, lineHeight: 24, textAlign: 'center', color: colors.text },
  enter: { gap: 8, marginBottom: 16 },
  sees: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, textAlign: 'center', color: colors.textSecondary },
  list: { marginTop: 14 },
  line: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 18 },
  mine: { backgroundColor: `${colors.action}1f` },
  far: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: colors.line },
  place: { width: 34, fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 23, textAlign: 'center', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  days: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.text, fontVariant: ['tabular-nums'] },
  green: { color: colors.action },
}));
