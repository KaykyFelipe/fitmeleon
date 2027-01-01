import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { ARRIVE, LeonSpot, useLeon } from '@/components/leon/stage';
import { NameVerdict } from '@/components/profile/name-verdict';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { ageOn, daysInMonth, firstName, isFullName, MIN_AGE } from '@/onboarding/flow';
import { SEXES, SOURCES } from '@/onboarding/options';
import { cleanUsername, usernameIdeas } from '@/profile/username';
import { freeIdeas, nameReady, useNameCheck } from '@/profile/username-check';
import { fonts, themed, useTheme } from '@/theme';
import { Flame, Initial, Medal } from '../art';
import { OptionCard } from '../controls';
import { Wheel, WHEEL_HEIGHT, WHEEL_ROW } from '../dials';
import { TailUnderline, WriteOn } from '../handwriting';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function NameStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const typed = answers.name.trim().length > 0;
  const complete = isFullName(answers.name);
  return (
    <Step eyebrow="Agora é a sua vez" title="E você, como se chama?" cta={complete ? `Sou ${firstName(answers.name)}` : 'Continuar'}>
      <Reveal index={2}>
        <TextInput
          style={[styles.input, { borderColor: typed ? color : colors.cardBorder }]}
          placeholder="Nome e sobrenome"
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Nome e sobrenome"
          autoCapitalize="words"
          autoComplete="name"
          maxLength={80}
          returnKeyType="next"
          value={answers.name}
          onChangeText={(name) => set({ name })}
          onSubmitEditing={() => complete && next()}
        />
        <Text style={styles.hint}>{typed && !complete ? 'Falta o sobrenome.' : ' '}</Text>
      </Reveal>
    </Step>
  );
}

/** O @ já vem preenchido com um que está livre: quem gostar só continua. */
export function UsernameStep() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { answers, set, next, color } = useStep();
  const { user } = useAuth();
  const { name, username } = answers;
  const { check, ideas } = useNameCheck(username, { uid: user?.uid, fullName: name });
  const touched = useRef(username !== '');
  useEffect(() => {
    if (touched.current) return;
    let alive = true;
    void freeIdeas(name).then(([free]) => {
      if (alive && !touched.current) set({ username: free ?? usernameIdeas(name)[0] ?? '' });
    });
    return () => {
      alive = false;
    };
    // Só ao abrir: depois, quem manda é a pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const change = (text: string) => {
    touched.current = true;
    set({ username: cleanUsername(text) });
  };
  const ready = nameReady(check);
  return (
    <Step eyebrow="É por ele que te acham aqui" title="Escolha seu nome de usuário" cta="Continuar" waiting={!ready}>
      <Reveal index={2} style={styles.gap}>
        <View style={[styles.input, styles.handle, { borderColor: ready ? color : colors.cardBorder }]}>
          <Text style={styles.at}>@</Text>
          <TextInput
            style={styles.handleInput}
            placeholder="seu.nome"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Nome de usuário"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            spellCheck={false}
            returnKeyType="next"
            value={username}
            onChangeText={change}
            onSubmitEditing={() => ready && next()}
          />
        </View>
        <NameVerdict name={username} check={check} ideas={ideas} onPick={change} center />
      </Reveal>
    </Step>
  );
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const OLDEST = 100;

export function BirthStep() {
  const styles = useStyles();
  const { answers, set, today } = useStep();
  const { day, month, year } = answers.birth;
  const { act } = useLeon();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const age = ageOn(answers.birth, today);
  const lastYear = today.getFullYear();
  const days = Array.from({ length: daysInMonth(month, year) }, (_, i) => String(i + 1).padStart(2, '0'));
  const years = Array.from({ length: OLDEST + 1 }, (_, i) => String(lastYear - OLDEST + i));
  // 31 de janeiro → fevereiro: o dia cai para o último do mês.
  const change = (patch: Partial<typeof answers.birth>) => {
    const birth = { ...answers.birth, ...patch };
    set({ birth: { ...birth, day: Math.min(birth.day, daysInMonth(birth.month, birth.year)) } });
    if (ageOn(birth, today) !== age) act([{ do: 'kick', to: { squash: -1.6, crest: 5 } }]);
  };
  // Ele puxa a roda do ano com a língua, e ela volta: o ano quem escolhe é a pessoa.
  const tug = useSharedValue(0);
  useEffect(() => {
    if (!reduce) tug.set(withDelay((ARRIVE + 0.75) * 1000, withSequence(withTiming(-26, { duration: 260 }), withSpring(0, { damping: 9, stiffness: 160 }))));
  }, [reduce, tug]);
  const pulled = useAnimatedStyle(() => ({ transform: [{ translateY: tug.get() }] }));

  return (
    <Step eyebrow={`Boa, ${firstName(answers.name)}!`} title="Quando você nasceu?" cta={age >= MIN_AGE ? `Tenho ${age} anos` : 'Continuar'} scroll={false}>
      <Reveal index={2}>
        <LeonSpot
          size={82}
          style={{ marginLeft: width * 0.12, alignSelf: 'flex-start' }}
          cues={({ x, y }) => [
            { do: 'look', x: 0.7, y: 0.8 }, { do: 'side', side: 1 }, { do: 'face', at: 0.35, face: 'focus' }, { do: 'lick', at: 0.62, x: x + width * 0.62, y: y + WHEEL_HEIGHT / 2, hold: 0.3 },
            { do: 'face', at: 1.25, face: 'wow' }, { do: 'face', at: 2, face: 'happy' }, { do: 'face', at: 3.2, face: 'calm' },
          ]}
        />
        <View style={styles.wheels} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <View style={styles.wheelBand} pointerEvents="none" />
          <Wheel key={`dia-${days.length}`} label="Dia" items={days} index={day - 1} onChange={(i) => change({ day: i + 1 })} />
          <Wheel label="Mês" items={MONTHS} index={month - 1} onChange={(i) => change({ month: i + 1 })} />
          <Animated.View style={[styles.year, pulled]}>
            <Wheel label="Ano" items={years} index={year - (lastYear - OLDEST)} onChange={(i) => change({ year: lastYear - OLDEST + i })} />
          </Animated.View>
        </View>
        <Text style={styles.hint}>{age < MIN_AGE ? 'O Fitmeleon é para quem tem 16 anos ou mais.' : ' '}</Text>
      </Reveal>
    </Step>
  );
}

export function SexStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Para os números fazerem sentido" title="Qual é o seu sexo?" cta="Continuar">
      <View style={styles.list}>
        {SEXES.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard {...o} color={color} selected={answers.sex === o.value} onPress={() => set({ sex: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

export function SourceStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  const reply = SOURCES.find((o) => o.value === answers.source)?.reply;
  return (
    <Step eyebrow="Curiosidade nossa" title="Por onde você chegou?" cta={reply ?? 'Continuar'}>
      <View style={styles.list}>
        {SOURCES.map((o, i) => (
          <Reveal key={o.value} index={i + 2}>
            <OptionCard label={o.label} icon={o.icon} color={color} selected={answers.source === o.value} onPress={() => set({ source: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

// ---------- Sequência ----------

const PALETTE = ['run', 'gym', 'home', 'crossfit'] as const;
/** Ordem "embaralhada" fixa, para a grade parecer um ano de verdade. */
const cellOf = (i: number) => PALETTE[(i * 7 + Math.floor(i / 3)) % PALETTE.length]!;

function WeekCell({ index }: { index: number }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const on = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) on.set(withDelay(650 + index * 32, withTiming(1, { duration: 260 })));
  }, [index, on, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: on.get(), transform: [{ scale: 0.4 + on.get() * 0.6 }] }));
  return (
    <View style={styles.cell}>
      <Animated.View style={[styles.cellFill, { backgroundColor: modalities[cellOf(index)].color }, style]} />
    </View>
  );
}

export function StreakStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  return (
    <Step eyebrow="Um ano tem 52 semanas" title="Um treino por semana já mantém a chama" cta="Gostei disso">
      <Reveal index={2} pop style={styles.center}>
        <Flame />
      </Reveal>
      <Reveal index={3}>
        <View style={styles.grid} accessible accessibilityLabel="Grade com as 52 semanas do ano se enchendo de cor">
          {Array.from({ length: 52 }, (_, i) => (
            <WeekCell key={i} index={i} />
          ))}
        </View>
      </Reveal>
      <View style={styles.medals}>
        <Medal metal="bronze" ribbon={modalities.run.color} delay={1500} />
        <Medal metal="prata" ribbon={modalities.home.color} delay={1750} />
        <Medal metal="platina" ribbon={modalities.gym.color} delay={2000} />
      </View>
      <WriteOn text="e tem medalha no caminho" size={22} color={colors.textSecondary} delay={2500} />
    </Step>
  );
}

// ---------- Comunidade ----------

const FRIENDS = [
  { name: 'Rafael', letter: 'R', text: 'Fechou o treino de pernas', of: 'gym', tilt: '-2deg' },
  { name: 'Bia', letter: 'B', text: 'WOD em 6:48, RX', of: 'crossfit', tilt: '1.5deg' },
  { name: 'Caio', letter: 'C', text: '4 dias seguidos em casa', of: 'home', tilt: '-1deg' },
] as const;

export function CommunityStep() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { color } = useStep();
  return (
    <Step eyebrow="E ninguém precisa ir sozinho" title="Treinar com companhia é outra coisa" cta="Quero entrar nessa">
      <View style={styles.feed}>
        {FRIENDS.map((f, i) => (
          <Reveal key={f.name} delay={250 + i * 330} pop>
            <View style={[styles.post, { transform: [{ rotate: f.tilt }], borderColor: `${modalities[f.of].color}66` }]}>
              <Initial letter={f.letter} color={modalities[f.of].color} />
              <View style={styles.flex}>
                <Text style={styles.postName}>{f.name}</Text>
                <Text style={styles.postText}>{f.text}</Text>
              </View>
              <Reveal delay={700 + i * 330} pop>
                <Text style={[styles.heart, { color: modalities[f.of].color }]}>♥</Text>
              </Reveal>
            </View>
          </Reveal>
        ))}
      </View>
      <View style={styles.center}>
        <WriteOn text="cada um na sua cor" size={26} delay={1700} />
        <TailUnderline color={color} delay={2400} width={170} />
      </View>
    </Step>
  );
}

const WHO_SEES = [
  { value: true, label: 'Privada', hint: 'Só quem você aceitar vê seus posts', icon: 'lock-outline' },
  { value: false, label: 'Pública', hint: 'Todo mundo do app pode ver e seguir você', icon: 'earth' },
] as const;

/** A mais protegida já vem marcada. Depois, muda em Editar perfil. */
export function PrivacyStep() {
  const styles = useStyles();
  const { answers, set, color } = useStep();
  return (
    <Step eyebrow="Você escolhe" title="Quem pode ver seu perfil?" cta="Continuar">
      <View style={styles.list}>
        {WHO_SEES.map((o, i) => (
          <Reveal key={o.label} index={i + 2}>
            <OptionCard label={o.label} hint={o.hint} icon={o.icon} color={color} selected={answers.privateAccount === o.value} onPress={() => set({ privateAccount: o.value })} />
          </Reveal>
        ))}
      </View>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  list: { gap: 10 },
  input: {
    minHeight: 60, borderRadius: 16, borderWidth: 1.5, backgroundColor: colors.card, paddingHorizontal: 16,
    fontFamily: fonts.bodySemiBold, fontSize: 19, color: colors.text, textAlign: 'center', outlineStyle: 'solid', outlineWidth: 0,
  },
  gap: { gap: 12 },
  handle: { flexDirection: 'row', alignItems: 'center' },
  at: { fontFamily: fonts.bodySemiBold, fontSize: 19, color: colors.textSecondary },
  handleInput: { flex: 1, minHeight: 56, paddingHorizontal: 2, fontFamily: fonts.bodySemiBold, fontSize: 19, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  hint: { marginTop: 10, minHeight: 20, fontFamily: fonts.body, fontSize: 14, color: colors.warm, textAlign: 'center' },
  wheels: { flexDirection: 'row', height: WHEEL_HEIGHT },
  year: { flex: 1 },
  wheelBand: {
    position: 'absolute', left: 0, right: 0, top: WHEEL_ROW * 2, height: WHEEL_ROW, borderRadius: 14,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, width: 13 * 18 + 12 * 6, alignSelf: 'center' },
  cell: { width: 18, height: 18, borderRadius: 5, backgroundColor: colors.divider, overflow: 'hidden' },
  cellFill: { flex: 1, borderRadius: 5 },
  medals: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  feed: { gap: 12 },
  post: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1.5, backgroundColor: colors.card,
  },
  postName: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  postText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  heart: { fontSize: 24 },
}));
