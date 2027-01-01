import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { HiddenLogo } from '@/components/hidden-logo';
import { Opening } from '@/components/opening/opening';
import { Notices } from '@/components/toast';
import { AuthProvider, useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useDailyMark } from '@/lib/usage';
import { FORCE_MOTION, useReduceMotion } from '@/lib/motion';
import { DraftProvider, useDraft } from '@/onboarding/draft';
import { useSaveOnboarding } from '@/onboarding/save';
import { NoticeCenter, useSilence } from '@/notices/notices';
import { useAccountSync } from '@/profile/sync';
import { fontAssets, loadAppearance, type Theme, useTheme } from '@/theme';
// Só por importar: o GPS entrega os pontos da corrida mesmo quando o sistema abre o app sem tela.
import '@/workouts/run-store';

SplashScreen.preventAutoHideAsync();
// A abertura animada começa na mesma imagem: uma se dissolve na outra.
SplashScreen.setOptions({ fade: true, duration: 120 });

/** As telas do navegador do app: o fundo que aparece entre uma e outra. */
const navigation = ({ dark, colors }: Theme) => {
  const base = dark ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, background: colors.background, card: colors.card, primary: colors.action } };
};

function RootNavigator({ onReady, opened }: { onReady: () => void; opened: boolean }) {
  const { colors } = useTheme();
  const { user, loading, terms, newcomer, suspension } = useAuth();
  const { loaded, finished } = useDraft();
  const [fontsLoaded] = useFonts(fontAssets);
  useSaveOnboarding();
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    loadAppearance().then(() => setPainted(true));
  }, []);
  const ready = painted && fontsLoaded && !loading && loaded && !(user && terms === 'loading');

  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  const inside = user && !suspension && terms === 'accepted' && !(newcomer && !finished) ? user.uid : undefined;
  useDailyMark(inside);
  useAccountSync(inside);
  useSilence(!loading && (!user || Boolean(suspension)));

  if (!ready) return null;

  // Sem Firebase configurado, as abas abrem com um aviso no Perfil, para dar para ver o visual.
  const signedIn = !isFirebaseConfigured || Boolean(user);
  // Entrou com o Google ou a Apple sem ter conta: faz o cadastro já conectada, e só depois aceita os termos.
  const joining = newcomer && !finished;
  const mustAccept = Boolean(user) && terms !== 'accepted' && !joining;
  const open = signedIn && !mustAccept && !joining;
  const banned = signedIn && suspension !== null;
  // Sem um destino explícito, o Expo Router pode cair nos textos legais, que ficam sempre liberados.
  const entry = !signedIn ? 'boas-vindas' : banned ? 'suspensa' : joining ? 'onboarding' : mustAccept ? 'aceite' : '(tabs)';

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={open && !banned} redirectTo={entry}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="prova-saude" />
          <Stack.Screen name="editar-perfil" />
          <Stack.Screen name="configuracoes" />
          <Stack.Screen name="senha" />
          <Stack.Screen name="meus-dados" />
          <Stack.Screen name="rotina" />
          <Stack.Screen name="excluir-conta" />
          <Stack.Screen name="registrar-treino" />
          <Stack.Screen name="mais-esportes" />
          <Stack.Screen name="esporte/[id]" />
          {/* Sobe de baixo e desce para a barra em cima das abas. Quem fecha é a seta: o gesto de voltar do iPhone é para o lado. */}
          <Stack.Screen name="treino-ao-vivo" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="corrida" options={{ animation: 'fade', gestureEnabled: false }} />
          {/* Depois do treino, a Sequência entra no lugar dele. O gesto de voltar cairia num treino que já fechou. */}
          <Stack.Screen name="sequencia" options={{ animation: 'fade', gestureEnabled: false }} />
          {/* As outras pastas caem em Treinos, e a ficha se dissolve por cima da escolhida. */}
          <Stack.Screen name="ficha/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="evolucao-ficha/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="editar-ficha" />
          <Stack.Screen name="atividade/[id]" />
          <Stack.Screen name="compartilhar/[id]" />
          <Stack.Screen name="exercicios" />
          <Stack.Screen name="conexoes" />
          <Stack.Screen name="notificacoes" />
          <Stack.Screen name="seguidores" />
          <Stack.Screen name="pessoa/[id]" />
          <Stack.Screen name="u/[nome]" options={{ animation: 'none' }} />
          <Stack.Screen name="buscar" />
          {/* Deslizar para os lados troca de aba: voltar é só a partir da borda, e não da tela inteira, como no iOS 26. */}
          <Stack.Screen name="ranking" options={{ fullScreenGestureEnabled: false }} />
          <Stack.Screen name="exercicio/[id]" />
          <Stack.Screen name="peso" />
          <Stack.Screen name="refeicao/[id]" />
          {/* Puxar um alimento para a direita troca ele: voltar é só a partir da borda. */}
          <Stack.Screen name="opcao/[id]" options={{ fullScreenGestureEnabled: false }} />
          <Stack.Screen name="alimentos" />
          <Stack.Screen name="mudar-dieta" />
          <Stack.Screen name="conversa" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="escanear" options={{ animation: 'fade', gestureEnabled: false }} />
          {/* O gesto de voltar do iPhone jogaria fora o texto sem perguntar. */}
          <Stack.Screen name="novo-post" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="editar-midia" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="responder/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen name="vitrine" />
        </Stack.Protected>
        <Stack.Protected guard={banned} redirectTo={entry}>
          <Stack.Screen name="suspensa" options={{ animation: 'fade', gestureEnabled: false }} />
          {/* A mesma tela de Excluir conta: quem foi suspenso continua podendo sair com tudo o que é seu. */}
          <Stack.Screen name="excluir-suspensa" />
        </Stack.Protected>
        <Stack.Protected guard={mustAccept && !banned} redirectTo={entry}>
          <Stack.Screen name="aceite" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn || (joining && !banned)} redirectTo={entry}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo={entry}>
          <Stack.Screen name="boas-vindas" />
          <Stack.Screen name="entrar" options={{ animation: 'fade' }} />
          <Stack.Screen name="recuperar-senha" />
        </Stack.Protected>
        {/* Textos legais: abertos para todos, com ou sem conta. */}
        <Stack.Screen name="termos" />
        <Stack.Screen name="privacidade" />
        <Stack.Screen name="creditos" />
      </Stack>
      {inside && <NoticeCenter key={inside} uid={inside} opened={opened} />}
    </>
  );
}

export default function RootLayout() {
  const theme = useTheme();
  const { colors, dark } = theme;
  const still = useReduceMotion();
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState(still);
  const onReady = useCallback(() => setReady(true), []);
  const onOpened = useCallback(() => setOpened(true), []);
  // Com "Reduzir movimento" ligado, a imagem do sistema fica até o app poder aparecer, e pronto.
  useEffect(() => {
    if (ready && still) SplashScreen.hideAsync().catch(() => {});
  }, [ready, still]);
  // O fundo por trás do app, que aparece ao girar e quando o teclado abre.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemeProvider value={navigation(theme)}>
        <AuthProvider>
          <DraftProvider>
            <StatusBar style={dark ? 'light' : 'dark'} />
            {FORCE_MOTION && <ReducedMotionConfig mode={ReduceMotion.Never} />}
            <RootNavigator onReady={onReady} opened={opened} />
            {opened && <HiddenLogo />}
            <Notices />
            {!opened && <Opening ready={ready} onDone={onOpened} />}
          </DraftProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
