import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { BehindGlass, LIQUID, newTarget } from '@/components/glass';
import { LIQUID_BAR, TAB_BAR, useBarTop } from '@/components/pill-tab-bar';
import { TabCapsule, type TabName } from '@/components/tab-capsule';
import { haptic } from '@/lib/haptics';
import { useDayColor } from '@/profile/day-color';
import { leaveSport } from '@/workouts/sport';

/** Vai para uma aba, fechando as telas que estão por cima dela. */
export function goToTab(name: TabName) {
  if (name === 'treinos') leaveSport();
  const to = name === 'index' ? '/' : (`/${name}` as const);
  if (router.canDismiss()) router.dismissTo(to);
  else router.navigate(to);
}

/** Uma tela aberta por cima das abas que mantém a barra embaixo. Nenhuma aba fica acesa: a tela não é de nenhuma delas. */
export function WithTabs({ children }: { children: ReactNode }) {
  const [target] = useState(newTarget);
  const { width } = useWindowDimensions();
  const top = useBarTop();
  const color = useDayColor();
  const open = useSharedValue(0);
  const { height, side, padding } = LIQUID ? LIQUID_BAR : TAB_BAR;
  return (
    <View style={styles.fill}>
      <BehindGlass target={target}>{children}</BehindGlass>
      <View style={[styles.bar, { left: side, bottom: top - height }]}>
        <TabCapsule
          width={width - side * 2}
          height={height}
          padding={padding}
          current=""
          colorOf={() => color}
          collapse={open}
          compact={false}
          target={target}
          bubble={LIQUID}
          onPress={(name) => {
            haptic.select();
            goToTab(name);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { position: 'absolute', pointerEvents: 'box-none' },
});
