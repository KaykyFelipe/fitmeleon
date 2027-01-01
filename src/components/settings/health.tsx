import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';

import { useConnect } from '@/components/health/connect';
import { NoAccess } from '@/components/health/no-access';
import { Toggle } from '@/components/toggle';
import { formatNumber } from '@/lib/format';
import { health } from '@/lib/health';
import { useClock } from '@/lib/now';
import { HEALTH_APP, IOS, PHONE, SOURCE } from '@/lib/steps/device';
import { disconnect, stepSources, useDaySteps, useHealthLink } from '@/lib/steps/store';
import type { HealthPart, StepSource } from '@/lib/steps/types';
import { fonts, themed, useTheme } from '@/theme';
import { Group, Row, Tile } from './group';

const HEART = '#ff2d55';
const TEXT = IOS
  ? {
      empty: 'Nada chegou hoje. No app Saúde, ligue Passos em sua foto → Apps → Fitmeleon',
      counter: 'Contador do iPhone',
    }
  : {
      empty: 'Nada contado hoje. Ande um pouco com o celular e volte aqui',
      counter: 'Contador do celular',
    };

/** O que este aparelho tem. Confere de novo ao voltar para o app, porque algo pode ter mudado nos Ajustes. */
export function useSources() {
  const [can, setCan] = useState<Awaited<ReturnType<typeof stepSources>> | null>(null);
  useEffect(() => {
    let alive = true;
    const look = () => void stepSources().then((found) => alive && setCan(found));
    look();
    const back = AppState.addEventListener('change', (s) => s === 'active' && look());
    return () => {
      alive = false;
      back.remove();
    };
  }, []);
  return can;
}

/** Os passos de hoje, em destaque, e de onde eles vêm. */
function Today({ steps, from }: { steps: number | null | undefined; from: string }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const known = typeof steps === 'number';
  return (
    <View style={styles.today} accessible>
      <Text style={[styles.number, { color: known ? modalities.meal.color : undefined }, !known && styles.none]} maxFontSizeMultiplier={1.2}>
        {known ? formatNumber(steps) : '–'}
      </Text>
      <View style={styles.words}>
        <Text style={styles.label}>passos hoje</Text>
        <Text style={styles.from}>{steps === null ? TEXT.empty : from}</Text>
      </View>
    </View>
  );
}

/** Passos e calorias nas Configurações, com o nome do app de cada celular. Ligar uma chave abre a tela de permissão dele. */
export function HealthSettings({ uid }: { uid: string | undefined }) {
  const { modalities } = useTheme();
  const can = useSources();
  const link = useHealthLink(uid);
  const open = useConnect(uid);
  const now = useClock('day');
  const today = useDaySteps(link, now);
  // A chave fica ligada enquanto a tela do celular está aberta. Se a pessoa não liberar, ela volta.
  const [asking, setAsking] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  if (!can) return null;

  const flip = (part: HealthPart, source: StepSource) => async (on: boolean) => {
    if (!on) return disconnect(uid, part);
    setAsking(part + source);
    await open([part], [source]);
    setAsking(null);
  };
  const key = (part: HealthPart, source: StepSource, on: boolean, label: string) => (
    <Toggle value={on || asking === part + source} onValueChange={(next) => void flip(part, source)(next)} accessibilityLabel={label} />
  );

  const heart = <Tile icon="heart" color={HEART} paper />;
  const phone = can.phone && (
    <Row
      lead={<Tile icon="cellphone" color={modalities.home.color} />} label={TEXT.counter}
      right={key('steps', 'phone', link?.steps === 'phone', 'Contador de passos do celular')}
    />
  );
  if (can.health === 'unavailable' && !phone)
    return (
      <Group title="Passos">
        <Row lead={<Tile icon="shoe-print" color={modalities.meal.color} />} label="Passos" hint={Platform.OS === 'web' ? 'Conecte pelo app, no iPhone ou no Android' : 'Este celular não conta passos'} />
      </Group>
    );
  return (
    <>
      <Group title={HEALTH_APP ? 'Passos e calorias' : 'Passos'}>
        {link?.steps && <Today steps={today} from={`do ${link.steps === 'health' ? SOURCE : PHONE}`} />}
        {can.health === 'available' && (
          <Row
            lead={heart} label={`Passos do ${SOURCE}`}
            right={key('steps', 'health', link?.steps === 'health', `Passos do ${SOURCE}`)}
          />
        )}
        {can.health === 'available' && (
          <Row
            lead={<Tile icon="fire" color={modalities.crossfit.color} />} label="Calorias dos treinos"
            right={key('calories', 'health', link?.calories === true, `Calorias dos treinos do ${SOURCE}`)}
          />
        )}
        {phone}
        {can.health === 'no_access' && <Row lead={heart} label={SOURCE} hint="Sem acesso nesta instalação" onPress={() => setWhy(true)} />}
      </Group>
      {can.health === 'available' && (
        <Group>
          <Row lead={<Tile icon="map-marker-path" color={modalities.run.color} />} label="Corridas com percurso" hint="Em teste" onPress={() => router.push('/prova-saude')} />
          <Row lead={heart} label={`Abrir o ${SOURCE}`} onPress={() => void health.open().catch(() => {})} away />
        </Group>
      )}
      {why && <NoAccess counts={can.phone} onClose={() => setWhy(false)} />}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  today: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  number: { fontFamily: fonts.title, fontSize: 38, lineHeight: 44, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  none: { color: colors.icon },
  words: { flex: 1 },
  label: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  from: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
