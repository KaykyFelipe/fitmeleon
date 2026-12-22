import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider, useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { colors, fontAssets } from '@/theme';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.card, primary: colors.action },
};

function RootNavigator() {
  const { user, loading, terms } = useAuth();
  const [fontsLoaded] = useFonts(fontAssets);
  const ready = fontsLoaded && !loading && !(user && terms === 'loading');

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  // Sem Firebase configurado, as abas abrem com um aviso no Perfil, para dar para ver o visual.
  const signedIn = !isFirebaseConfigured || Boolean(user);
  const mustAccept = Boolean(user) && terms !== 'accepted';
  // Sem um destino explícito, o Expo Router pode cair nos textos legais, que ficam sempre liberados.
  const entry = !signedIn ? 'acesso-teste' : mustAccept ? 'aceite' : '(tabs)';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={signedIn && !mustAccept} redirectTo={entry}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="prova-saude" />
      </Stack.Protected>
      <Stack.Protected guard={mustAccept} redirectTo={entry}>
        <Stack.Screen name="aceite" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={entry}>
        <Stack.Screen name="acesso-teste" />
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
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
