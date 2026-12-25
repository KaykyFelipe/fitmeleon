import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Text, View } from 'react-native';

import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { haptic } from '@/lib/haptics';
import { health } from '@/lib/health';
import { connectSteps, disconnectSteps, stepSources, useDaySteps, useStepLink, type Outcome, type StepSource } from '@/lib/steps/store';
import { fonts, themed, useTheme } from '@/theme';

const IOS = Platform.OS === 'ios';
const ANDROID = Platform.OS === 'android';

export const SOURCE = IOS ? 'Apple Saúde' : ANDROID ? 'Health Connect' : 'app de saúde do celular';
const PHONE = IOS ? 'contador do iPhone' : 'contador do celular';
export const sourceName = (source: StepSource) => (source === 'health' ? SOURCE : PHONE);
/** Só do Android 14 em diante o Health Connect conta os passos do aparelho. Antes disso, quem os leva para lá é o Samsung Health. */
const PHONE_FIRST = Platform.OS === 'android' && Platform.Version < 34 && Platform.constants.Brand.toLowerCase() !== 'samsung';
const ORDER: StepSource[] = PHONE_FIRST ? ['phone', 'health'] : ['health', 'phone'];
const STORE = 'market://details?id=com.google.android.apps.healthdata';

/** De onde vêm os números de cada fonte, e o que ela não traz. */
const ABOUT: Record<StepSource, string> = {
  health: IOS
    ? 'Os passos vêm do Apple Saúde, que já junta o iPhone e o relógio. As calorias são as dos treinos gravados no relógio ou em outro app.'
    : 'Os passos vêm do Health Connect, o app do Android que junta o Samsung Health, o relógio e o próprio celular. As calorias são as dos treinos gravados neles.',
  phone: IOS
    ? 'O próprio iPhone conta os seus passos e guarda os últimos sete dias. Ele não traz calorias.'
    : 'O próprio celular conta os passos, de qualquer marca e com o app fechado. Começa a contar quando você liga e não traz calorias.',
};

const PROBLEM: Record<Exclude<Outcome, 'on'>, string> = {
  denied: IOS
    ? 'A leitura não foi liberada. Nos ajustes do iPhone, em Fitmeleon, ligue Movimento e Preparo Físico.'
    : 'Sem a permissão não dá para mostrar os passos. Você pode tentar de novo quando quiser.',
  unavailable: IOS ? `Esta instalação do app não tem acesso ao Apple Saúde. O ${PHONE} funciona do mesmo jeito.` : `O ${SOURCE} não respondeu neste aparelho.`,
  offline: 'Para ligar, o app precisa registrar a sua autorização. Confira a internet e tente de novo.',
};

/** O que conferir quando a fonte está ligada e nada chega. */
const EMPTY: Record<StepSource, string> = {
  health: IOS
    ? 'A Apple não avisa quando a leitura foi negada. No app Saúde, toque na sua foto → Apps → Fitmeleon e ligue Passos e Treinos.'
    : 'Tem Samsung? No Samsung Health, abra as configurações, entre em Health Connect e libere Passos. Em outras marcas, com o Android 14 ou mais novo, a contagem começa agora: ande um pouco e volte aqui.',
  phone: 'A contagem começou agora há pouco. Ande um pouco com o celular e volte aqui.',
};

function Line({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  const card = useCard();
  const styles = useStyles();
  return (
    <View style={styles.line}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.textSecondary} />
      <Text style={[card.text, styles.flex]}>{text}</Text>
    </View>
  );
}

type Props = { visible: boolean; onClose: () => void; color: string; uid: string | undefined };

/** Liga e desliga os passos. Antes do pedido do celular, a pessoa lê o que o app vai ver e para quê: é o consentimento específico da LGPD. */
export function HealthSheet({ visible, onClose, color, uid }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Passos e calorias" color={color}>
      <Inside color={color} uid={uid} onClose={onClose} />
    </Sheet>
  );
}

function Inside({ color, uid, onClose }: Omit<Props, 'visible'>) {
  const card = useCard();
  const styles = useStyles();
  const link = useStepLink(uid);
  const [can, setCan] = useState<Awaited<ReturnType<typeof stepSources>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Exclude<Outcome, 'on'> | null>(null);
  // A fonte que não serve neste aparelho: a outra passa para a frente até a folha fechar.
  const [failed, setFailed] = useState<StepSource | null>(null);
  const [now] = useState(() => new Date());
  const today = useDaySteps(link, now);
  useEffect(() => {
    let alive = true;
    void stepSources().then((found) => alive && setCan(found));
    return () => {
      alive = false;
    };
  }, []);

  if (!can || link === undefined || busy) return <ActivityIndicator color={color} style={styles.wait} />;

  const connect = async (source: StepSource) => {
    setBusy(true);
    const outcome = await connectSteps(uid, source);
    setProblem(outcome === 'on' ? null : outcome);
    if (outcome === 'unavailable') setFailed(source);
    if (outcome === 'on') haptic.success();
    setBusy(false);
  };
  const ready = (source: StepSource) => (source === 'health' ? can.health === 'available' : can.phone);

  if (link) {
    const other: StepSource = link.source === 'health' ? 'phone' : 'health';
    return (
      <>
        <View style={styles.on}>
          <MaterialCommunityIcons name="check-circle" size={22} color={color} />
          <View style={styles.flex}>
            <Text style={styles.name}>Ligado: {sourceName(link.source)}</Text>
            <Text style={card.text}>{typeof today === 'number' ? `${today.toLocaleString('pt-BR')} passos hoje` : today === null ? 'Nenhum passo recebido hoje' : 'Lendo…'}</Text>
          </View>
        </View>
        {today === null && <Text style={card.text}>{EMPTY[link.source]}</Text>}
        {problem && <Text style={card.text}>{PROBLEM[problem]}</Text>}
        <Line icon="lock-outline" text="Só você vê. Os números ficam neste celular e nada é publicado." />
        <Cta label="Pronto" onPress={onClose} color={color} />
        {today === null && link.source === 'health' && <TextButton label={`Abrir o ${SOURCE}`} onPress={() => void health.open().catch(() => {})} />}
        {ready(other) && <TextButton label={`Trocar pelo ${sourceName(other)}`} onPress={() => void connect(other)} />}
        <TextButton label="Desligar" onPress={() => void disconnectSteps(uid)} />
      </>
    );
  }

  const [first, second] = ORDER.filter((s) => ready(s) && s !== failed);
  if (!first)
    return (
      <>
        <Text style={card.text}>
          {IOS || ANDROID ? 'Este aparelho não tem contador de passos nem um app de saúde que o Fitmeleon consiga ler.' : 'Os passos só chegam no celular: abra o app no iPhone ou no Android.'}
        </Text>
        {can.health === 'needs_update' && <TextButton label="Instalar o Health Connect" onPress={() => void Linking.openURL(STORE).catch(() => {})} />}
        <Cta label="Entendi" onPress={onClose} color={color} />
      </>
    );
  return (
    <>
      {problem && <Line icon="alert-circle-outline" text={PROBLEM[problem]} />}
      <Text style={card.text}>{ABOUT[first]}</Text>
      <Line
        icon="lock-outline"
        text={`Ao conectar, você autoriza o Fitmeleon a ler ${first === 'health' ? 'seus passos e treinos' : 'seus passos'} para mostrar aqui. Os números ficam neste celular, só você vê, e dá para desligar quando quiser.`}
      />
      <Cta label={first === 'health' ? `Conectar o ${SOURCE}` : `Usar o ${PHONE}`} onPress={() => void connect(first)} color={color} />
      {problem === 'denied' && <TextButton label="Abrir os ajustes do celular" onPress={() => void Linking.openSettings().catch(() => {})} />}
      {second && <TextButton label={second === 'health' ? `Conectar o ${SOURCE}` : `Usar só o ${PHONE}`} onPress={() => void connect(second)} />}
      {can.health === 'needs_update' && <TextButton label="Tenho Samsung Health ou relógio: instalar o Health Connect" onPress={() => void Linking.openURL(STORE).catch(() => {})} />}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  wait: { marginVertical: 40 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  on: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 23, color: colors.text },
}));
