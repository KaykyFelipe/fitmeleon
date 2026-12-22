import { Tabs } from 'expo-router/js-tabs';

import { PillTabBar } from '@/components/pill-tab-bar';
import { useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';

/** Cinco abas: Início, Treinos, Dieta, Evolução e Perfil. Uma se dissolve na outra. */
export default function TabsLayout() {
  const reduce = useReduceMotion();
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: reduce ? 'none' : 'fade', sceneStyle: { backgroundColor: colors.background } }}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="treinos" options={{ title: 'Treinos' }} />
      <Tabs.Screen name="dieta" options={{ title: 'Dieta' }} />
      <Tabs.Screen name="evolucao" options={{ title: 'Evolução' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
