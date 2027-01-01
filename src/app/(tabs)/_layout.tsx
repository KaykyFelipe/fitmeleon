import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';

import { BehindGlass, LIQUID, newTarget } from '@/components/glass';
import { LiquidTabs } from '@/components/liquid-tabs';
import { SideMenu } from '@/components/menu/side-menu';
import { PillTabBar } from '@/components/pill-tab-bar';
import { useAuth } from '@/lib/auth';
import { useActivityCountSync } from '@/profile/activity-count';
import { useCardSync } from '@/profile/public-card';
import { useRankSync } from '@/profile/ranking';
import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { NO_ACCOUNT, screenOpening, takeComeback, useRun } from '@/workouts/run-store';
import { useSportSync } from '@/workouts/sport';

/** Início, Treinos, Dieta, Evolução e Perfil, com o menu lateral atrás. No iPhone com iOS 26 ou superior, a barra é a da Apple, de vidro líquido. */
export default function TabsLayout() {
  const { user } = useAuth();
  useSportSync(user?.uid);
  useRankSync(user?.uid);
  useActivityCountSync(user?.uid);
  useCardSync(user?.uid);
  const { ready } = useRun(user?.uid ?? NO_ACCOUNT);
  useEffect(() => {
    if (ready && takeComeback()) screenOpening().then(() => router.push('/corrida'));
  }, [ready]);
  return <SideMenu>{LIQUID ? <LiquidTabs /> : <PillTabs />}</SideMenu>;
}

/** Android, navegador e iPhone mais antigo: a barra do app. Uma tela se dissolve na outra. */
function PillTabs() {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const [targets] = useState(() => ({ index: newTarget(), treinos: newTarget(), dieta: newTarget(), evolucao: newTarget(), perfil: newTarget() }));
  return (
    <BehindGlass>
      <Tabs
        tabBar={(props) => <PillTabBar {...props} blurTargets={targets} />}
        screenLayout={({ route, children }) => (
          <BehindGlass target={targets[route.name as keyof typeof targets]}>{children}</BehindGlass>
        )}
        screenOptions={{ headerShown: false, animation: reduce ? 'none' : 'fade', sceneStyle: { backgroundColor: colors.background } }}>
        <Tabs.Screen name="index" options={{ title: 'Início' }} />
        <Tabs.Screen name="treinos" options={{ title: 'Treinos' }} />
        <Tabs.Screen name="dieta" options={{ title: 'Dieta' }} />
        <Tabs.Screen name="evolucao" options={{ title: 'Evolução' }} />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
      </Tabs>
    </BehindGlass>
  );
}
