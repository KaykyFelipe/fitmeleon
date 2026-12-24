import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { Notices } from '@/components/toast';
import { AuthProvider, useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { FORCE_MOTION } from '@/lib/motion';
import { DraftProvider } from '@/onboarding/draft';
import { useSaveOnboarding } from '@/onboarding/save';
import { colors, fontAssets } from '@/theme';
// Só por importar: o GPS entrega os pontos da corrida mesmo quando o sistema abre o app sem tela.
import '@/workouts/run-store';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.card, primary: colors.action },
};

function RootNavigator() {
  const { user, loading, terms } = useAuth();
  const [fontsLoaded] = useFonts(fontAssets);
  useSaveOnboarding();
  const ready = fontsLoaded && !loading && !(user && terms === 'loading');

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  // Sem Firebase configurado, as abas abrem com um aviso no Perfil, para dar para ver o visual.
  const signedIn = !isFirebaseConfigured || Boolean(user);
  const mustAccept = Boolean(user) && terms !== 'accepted';
  // Sem um destino explícito, o Expo Router pode cair nos textos legais, que ficam sempre liberados.
  const entry = !signedIn ? 'boas-vindas' : mustAccept ? 'aceite' : '(tabs)';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={signedIn && !mustAccept} redirectTo={entry}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="prova-saude" />
        <Stack.Screen name="editar-perfil" />
        <Stack.Screen name="configuracoes" />
        <Stack.Screen name="registrar-treino" />
        {/* O gesto de voltar do iPhone sairia do treino sem perguntar. */}
        <Stack.Screen name="treino-ao-vivo" options={{ gestureEnabled: false }} />
        <Stack.Screen name="corrida" options={{ animation: 'fade', gestureEnabled: false }} />
        {/* A pasta tocada sobe em Treinos e abre aqui: a tela se dissolve em vez de deslizar. */}
        <Stack.Screen name="ficha/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="evolucao-ficha/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="editar-ficha" />
        <Stack.Screen name="atividade/[id]" />
        <Stack.Screen name="exercicios" />
        <Stack.Screen name="exercicio/[id]" />
        <Stack.Screen name="peso" />
        {/* O gesto de voltar do iPhone jogaria fora o texto sem perguntar. */}
        <Stack.Screen name="novo-post" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="responder/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="vitrine" />
      </Stack.Protected>
      <Stack.Protected guard={mustAccept} redirectTo={entry}>
        <Stack.Screen name="aceite" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={entry}>
        <Stack.Screen name="boas-vindas" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="entrar" options={{ animation: 'fade' }} />
      </Stack.Protected>
      {/* Textos legais: abertos para todos, com ou sem conta. */}
      <Stack.Screen name="termos" />
      <Stack.Screen name="privacidade" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <DraftProvider>
            <StatusBar style="light" />
            {FORCE_MOTION && <ReducedMotionConfig mode={ReduceMotion.Never} />}
            <RootNavigator />
            <Notices />
          </DraftProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
