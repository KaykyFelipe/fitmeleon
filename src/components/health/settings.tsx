import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';

import { useCard } from '@/components/profile/card';
import { SettingsRow } from '@/components/settings-row';
import { Toggle } from '@/components/toggle';
import { health } from '@/lib/health';
import { FIRST, IOS, SOURCE } from '@/lib/steps/device';
import { samsung } from '@/lib/steps/samsung';
import { disconnect, stepSources, useDaySteps, useHealthLink } from '@/lib/steps/store';
import type { HealthPart, StepSource } from '@/lib/steps/types';
import { fonts, themed } from '@/theme';
import { installHealthConnect, useConnect } from './connect';

const TEXT = IOS
  ? {
      steps: 'Os passos do iPhone e do relógio aparecem em Treinos. Só você vê.',
      empty: 'Nada chegou hoje. No app Saúde, toque na sua foto, em Apps e em Fitmeleon, e ligue Passos.',
      phone: 'O próprio iPhone conta, sem o Apple Saúde. Guarda os últimos sete dias. Só você vê.',
      here: 'Neste iPhone',
    }
  : {
      steps: 'Os passos do Samsung Health, do relógio e do celular aparecem em Treinos. Só você vê.',
      empty: 'Nada chegou hoje. Ande um pouco com o celular e volte aqui. Em um Samsung, libere Passos no Samsung Health.',
      phone: 'O próprio celular conta, de qualquer marca e com o app fechado. Começa quando você liga. Só você vê.',
      here: 'Neste celular',
    };

/** O que este aparelho tem. Confere de novo ao voltar para o app, porque a pessoa pode ter instalado algo. */
function useSources() {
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

/** A parte da saúde nas Configurações, com o nome do app de cada celular. Ligar uma chave abre a tela de permissão dele. */
export function HealthSettings({ uid }: { uid: string | undefined }) {
  const card = useCard();
  const styles = useStyles();
  const can = useSources();
  const link = useHealthLink(uid);
  const open = useConnect(uid);
  const [now] = useState(() => new Date());
  const today = useDaySteps(link, now);
  // A chave fica ligada enquanto a tela do celular está aberta. Se a pessoa não liberar, ela volta.
  const [asking, setAsking] = useState<string | null>(null);
  if (!can) return null;

  const flip = (part: HealthPart, source: StepSource) => async (on: boolean) => {
    if (!on) return disconnect(uid, part);
    setAsking(part + source);
    await open([part], [source]);
    setAsking(null);
  };
  const said = (source: StepSource, text: string) =>
    link?.steps !== source || today === undefined ? text : today === null ? TEXT.empty : `${today.toLocaleString('pt-BR')} passos hoje. Só você vê.`;
  const key = (part: HealthPart, source: StepSource, on: boolean, label: string) => (
    <Toggle value={on || asking === part + source} onValueChange={(next) => void flip(part, source)(next)} accessibilityLabel={label} />
  );

  const app = can.health !== 'unavailable' && (
    <View key="health" style={styles.part}>
      <Text style={styles.title} accessibilityRole="header">
        {SOURCE}
      </Text>
      <View style={[card.box, styles.group]}>
        {can.health === 'needs_update' ? (
          <SettingsRow icon="download" label="Instalar o Health Connect" hint="É por ele que chegam os passos do Samsung Health e do relógio." onPress={installHealthConnect} />
        ) : (
          <>
            <SettingsRow icon="shoe-print" label="Passos" hint={said('health', TEXT.steps)} right={key('steps', 'health', link?.steps === 'health', `Passos do ${SOURCE}`)} />
            <SettingsRow
              icon="fire"
              label="Calorias dos treinos"
              hint="As que o relógio gravou entram no treino do dia. Só você vê."
              right={key('calories', 'health', link?.calories === true, `Calorias dos treinos do ${SOURCE}`)}
            />
            {samsung.installed() && (
              <SettingsRow icon="watch-variant" label="Abrir o Samsung Health" hint="Para os passos chegarem, libere Passos lá dentro: Configurações → Health Connect." onPress={samsung.open} />
            )}
            <SettingsRow icon="open-in-new" label={`Abrir o ${SOURCE}`} onPress={() => void health.open().catch(() => {})} />
            <SettingsRow icon="map-marker-path" label="Ler uma corrida com percurso" hint="Em teste. Nada é salvo nem publicado." onPress={() => router.push('/prova-saude')} />
          </>
        )}
      </View>
    </View>
  );
  const own = can.phone && (
    <View key="phone" style={styles.part}>
      <Text style={styles.title} accessibilityRole="header">
        {TEXT.here}
      </Text>
      <View style={[card.box, styles.group]}>
        <SettingsRow icon="cellphone" label="Contador de passos" hint={said('phone', TEXT.phone)} right={key('steps', 'phone', link?.steps === 'phone', 'Contador de passos do celular')} />
      </View>
    </View>
  );
  if (!app && !own)
    return (
      <View style={[card.box, styles.group]}>
        <SettingsRow icon="shoe-print" label="Passos" hint={Platform.OS === 'web' ? 'Conecte pelo app, no iPhone ou no Android.' : 'Este celular não conta passos.'} />
      </View>
    );
  return FIRST[0] === 'health' ? [app, own] : [own, app];
}

const useStyles = themed(({ colors }) => ({
  part: { gap: 8 },
  title: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text, marginTop: 6, marginLeft: 4 },
  group: { paddingVertical: 4, gap: 0 },
}));
