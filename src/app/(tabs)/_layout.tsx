import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { PillTabBar } from '@/components/pill-tab-bar';
import { SportFan } from '@/components/sport-fan';
import { useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';

/** Início, Dieta, Evolução e Perfil ficam na barra, com o +. Treinos abre pelo halter. Uma tela se dissolve na outra. */
export default function TabsLayout() {
  const reduce = useReduceMotion();
  return (
    <View style={styles.fill}>
      <Tabs
        tabBar={(props) => <PillTabBar {...props} />}
        screenOptions={{ headerShown: false, animation: reduce ? 'none' : 'fade', sceneStyle: { backgroundColor: colors.background } }}>
        <Tabs.Screen name="index" options={{ title: 'Início' }} />
        <Tabs.Screen name="treinos" options={{ title: 'Treinos' }} />
        <Tabs.Screen name="dieta" options={{ title: 'Dieta' }} />
        <Tabs.Screen name="evolucao" options={{ title: 'Evolução' }} />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
      </Tabs>
      <SportFan />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
