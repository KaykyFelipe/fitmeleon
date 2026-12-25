import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RouteOverview } from '@/components/map/run-map';
import { formatDate, formatDistance, formatDuration, formatPace } from '@/lib/format';
import { health, type ImportedRun } from '@/lib/health';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'unavailable'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; runs: ImportedRun[] };

const DAYS = 30;
const SOURCE_NAME = Platform.OS === 'ios' ? 'Apple Saúde' : 'Health Connect';

/**
 * Prova da saúde (etapa 1): lê as corridas recentes do celular com o percurso.
 * Pronto quando uma corrida real aparece com mapa num iPhone e num Android.
 * Nada é salvo no Firebase nem publicado: a tela só lê e mostra.
 */
export default function ProvaSaudeScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ kind: 'idle' });

  const connect = async () => {
    setState({ kind: 'loading' });
    try {
      const availability = await health.availability();
      if (availability === 'unavailable') {
        setState({
          kind: 'unavailable',
          message:
            Platform.OS === 'web'
              ? 'A saúde do celular não existe no navegador. Abra o app de desenvolvimento num iPhone ou Android.'
              : `O ${SOURCE_NAME} não está disponível neste aparelho.`,
        });
        return;
      }
      if (availability === 'needs_update') {
        setState({ kind: 'unavailable', message: 'Atualize o Health Connect pela Play Store e tente de novo.' });
        return;
      }
      await health.requestAccess(['workouts']);
      setState({ kind: 'loaded', runs: await health.readRecentRuns(DAYS) });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const showRoute = async (run: ImportedRun) => {
    try {
      const route = await health.requestRoute(run);
      setState((prev) =>
        prev.kind !== 'loaded'
          ? prev
          : {
              kind: 'loaded',
              runs: prev.runs.map((r) =>
                r.externalId === run.externalId
                  ? { ...r, route, routeStatus: route.length > 1 ? 'data' : 'none' }
                  : r,
              ),
            },
      );
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Prova da saúde</Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.intro}>
          Lê as corridas dos últimos {DAYS} dias do {SOURCE_NAME}, com o percurso. Nada é salvo nem publicado.
        </Text>

        {(state.kind === 'idle' || state.kind === 'error' || state.kind === 'unavailable') && (
          <Pressable style={styles.primary} onPress={connect} accessibilityRole="button">
            <Text style={styles.primaryText}>
              {state.kind === 'idle' ? `Conectar ao ${SOURCE_NAME}` : 'Tentar de novo'}
            </Text>
          </Pressable>
        )}

        {state.kind === 'loading' && <ActivityIndicator color={colors.action} style={styles.loading} />}

        {state.kind === 'unavailable' && <Notice icon="cellphone-off" text={state.message} />}
        {state.kind === 'error' && <Notice icon="alert-circle-outline" text={`Erro: ${state.message}`} />}

        {state.kind === 'loaded' && state.runs.length === 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Nenhum dado recebido</Text>
            <Text style={styles.secondary}>
              {Platform.OS === 'ios'
                ? 'Não chegou nenhuma corrida. A Apple não avisa o app quando a leitura é negada: confira em Saúde → Compartilhamento → Apps → Fitmeleon se a leitura de treinos e percursos está ligada.'
                : 'Não chegou nenhuma corrida dos últimos 30 dias. Confira as permissões do Fitmeleon no Health Connect.'}
            </Text>
            <Pressable
              style={styles.secondaryButton}
              accessibilityRole="button"
              onPress={() =>
                Platform.OS === 'ios'
                  ? Linking.openURL('x-apple-health://')
                  : import('react-native-health-connect').then((hc) => hc.openHealthConnectSettings())
              }>
              <Text style={styles.secondaryButtonText}>Abrir o {SOURCE_NAME}</Text>
            </Pressable>
          </View>
        )}

        {state.kind === 'loaded' &&
          state.runs.map((run) => <RunCard key={run.externalId} run={run} onShowRoute={() => showRoute(run)} />)}

        {state.kind === 'loaded' && state.runs.length > 0 && (
          <Pressable style={styles.secondaryButton} onPress={connect} accessibilityRole="button">
            <Text style={styles.secondaryButtonText}>Ler de novo</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function RunCard({ run, onShowRoute }: { run: ImportedRun; onShowRoute: () => void }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View style={styles.runHeader}>
        <View style={[styles.dot, { backgroundColor: modalities.run.color }]} />
        <Text style={styles.cardTitle}>Corrida · {formatDate(run.startAt)}</Text>
      </View>
      {run.recordedBy && <Text style={styles.secondary}>Gravada por {run.recordedBy}</Text>}

      <View style={styles.stats}>
        <Stat label="Distância" value={formatDistance(run.distanceM)} />
        <Stat label="Ritmo" value={formatPace(run.distanceM, run.durationS)} />
        <Stat label="Tempo" value={formatDuration(run.durationS)} />
      </View>

      {run.routeStatus === 'data' && (
        <View style={styles.route}>
          <RouteOverview segments={[run.route]} color={modalities.run.color} label="Mapa do percurso" />
        </View>
      )}
      {run.routeStatus === 'consent_required' && (
        <Pressable style={styles.routeButton} onPress={onShowRoute} accessibilityRole="button">
          <MaterialCommunityIcons name="map-marker-path" size={20} color={modalities.run.color} />
          <Text style={styles.routeButtonText}>Mostrar percurso</Text>
        </Pressable>
      )}
      {run.routeStatus === 'none' && <Text style={styles.secondary}>Esta corrida chegou sem percurso.</Text>}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Notice({ icon, text }: { icon: 'cellphone-off' | 'alert-circle-outline'; text: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.card, styles.notice]}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.textSecondary} />
      <Text style={[styles.secondary, styles.flex]}>{text}</Text>
    </View>
  );
}

const useStyles = themed(({ colors, modalities }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  content: { padding: 16, gap: 16 },
  intro: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  primary: {
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: modalities.run.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
  loading: { marginTop: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    gap: 12,
  },
  notice: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  runHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cardTitle: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  secondary: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { gap: 2 },
  statValue: { fontFamily: fonts.number, fontSize: 20, color: colors.text },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
  route: { height: 200 },
  routeButton: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  routeButtonText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: modalities.run.color },
  secondaryButton: {
    minHeight: MIN_TOUCH,
    borderRadius: MIN_TOUCH / 2,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
}));
