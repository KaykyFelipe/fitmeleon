import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { Empty, Folder } from '@/components/neon';
import { card } from '@/components/profile/card';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import type { Remote } from '@/profile/data';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH, MODALITIES, STAGGER } from '@/theme';
import { freeLetter, planMeta, rotation, type Plan } from '@/workouts/plans';

/** Contorno de uma pasta, para a tela vazia. */
const FOLDER = 'M10 26Q10 14 22 14H42Q50 14 53 20Q56 26 64 26H98Q110 26 110 38V74Q110 86 98 86H22Q10 86 10 74Z';
const WIDTH = 272;

const create = () => router.push('/editar-ficha');

/** Fichas na área de Academia: a próxima da vez vem primeiro, acesa. */
export function PlansSection({ plans, history, now }: { plans: Remote<Plan[]>; history: Activity[]; now: Date }) {
  const reduce = useReduceMotion();
  if (plans.status === 'loading') return null;
  const order = plans.status === 'ready' ? rotation(plans.value, history) : [];
  return (
    <>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          Suas fichas
        </Text>
        {order.length > 0 && freeLetter(order) && (
          <Pressable style={styles.add} onPress={create} accessibilityRole="button">
            <Text style={styles.addText}>Nova ficha</Text>
          </Pressable>
        )}
      </View>
      {plans.status === 'error' ? (
        <Text style={card.text}>Não deu para carregar suas fichas. Confira a internet.</Text>
      ) : order.length === 0 ? (
        <View style={card.box}>
          <Empty
            path={FOLDER}
            box={[4, 8, 112, 84]}
            width={104}
            title="Nenhuma ficha ainda"
            text="Separe seus treinos em A, B e C. A próxima da vez fica acesa aqui."
            action={{ label: 'Criar ficha A', onPress: create, color: MODALITIES.gym.color }}
          />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.folders}>
          {order.map((p, i) => (
            <Animated.View key={p.id} entering={reduce ? undefined : FadeInRight.duration(320).delay(i * STAGGER)}>
              <Tap onPress={() => router.push({ pathname: '/ficha/[id]', params: { id: p.id } })}>
                <Folder tab={p.letter} name={p.name} meta={planMeta(p, history, now, i === 0)} modality="gym" width={WIDTH} lit={i === 0} />
              </Tap>
            </Animated.View>
          ))}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH },
  title: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  add: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingLeft: 12 },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: MODALITIES.gym.color },
  bleed: { marginHorizontal: -16, marginVertical: -18, flexGrow: 0 },
  // A folga em cima e embaixo deixa o halo da pasta acesa caber.
  folders: { gap: 14, paddingHorizontal: 16, paddingVertical: 18 },
});
