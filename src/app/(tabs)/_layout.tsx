import { BlurTargetView } from 'expo-blur';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { createRef, useEffect, useState, type ComponentRef } from 'react';
import { StyleSheet, type View } from 'react-native';

import { PillTabBar } from '@/components/pill-tab-bar';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';
import { NO_ACCOUNT, screenOpening, takeComeback, useRun } from '@/workouts/run-store';
import { useSportSync } from '@/workouts/sport';

const newTarget = () => createRef<ComponentRef<typeof View>>();

/** Início, Treinos, Dieta, Evolução e Perfil, na ordem da barra. Uma tela se dissolve na outra. */
export default function TabsLayout() {
  const reduce = useReduceMotion();
  const { user } = useAuth();
  useSportSync(user?.uid);
  const { ready } = useRun(user?.uid ?? NO_ACCOUNT);
  useEffect(() => {
    if (ready && takeComeback()) screenOpening().then(() => router.push('/corrida'));
  }, [ready]);
  const [targets] = useState(() => ({ index: newTarget(), treinos: newTarget(), dieta: newTarget(), evolucao: newTarget(), perfil: newTarget() }));
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} blurTargets={targets} />}
      screenLayout={({ route, children }) => (
        <BlurTargetView ref={targets[route.name as keyof typeof targets]} style={styles.fill}>
          {children}
        </BlurTargetView>
      )}
      screenOptions={{ headerShown: false, animation: reduce ? 'none' : 'fade', sceneStyle: { backgroundColor: colors.background } }}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="treinos" options={{ title: 'Treinos' }} />
      <Tabs.Screen name="dieta" options={{ title: 'Dieta' }} />
      <Tabs.Screen name="evolucao" options={{ title: 'Evolução' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: colors.background } });
