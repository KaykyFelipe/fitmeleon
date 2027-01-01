import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { CountUp } from '@/components/count-up';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { notify } from '@/components/toast';
import { ExercisePicker } from '@/components/workouts/picker/picker';
import { formatMonth, formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { pickText } from '@/lib/pick-text';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme } from '@/theme';
import { readHevy, toImport, type HevyFile } from '@/workouts/hevy';
import type { useHevy } from '@/workouts/hevy-store';

const STEPS: [string, string][] = [
  ['No Hevy, abra ', 'Perfil e Configurações'],
  ['Toque em ', 'Exportar dados e Treinos'],
  ['Volte e ', 'escolha o arquivo'],
];
export const workoutsText = (n: number) => `${formatNumber(n)} ${n === 1 ? 'treino' : 'treinos'}`;

type RowProps = { label: string; value: string; onPress?: () => void };
function Row({ label, value, onPress }: RowProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessible>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: modalities.gym.color }]} numberOfLines={2}>
        {value}
      </Text>
      {onPress && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.icon} />}
    </Pressable>
  );
}

type Props = { hevy: ReturnType<typeof useHevy>; history: Activity[]; onDone: () => void; onClose: () => void };

/** Trazer os treinos do Hevy pelo arquivo que ele exporta. O arquivo é lido no aparelho; só os treinos vão para a conta. */
export function HevySheet({ hevy, history, onDone, onClose }: Props) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const color = modalities.gym.color;
  const [file, setFile] = useState<HevyFile | null>(null);
  const [picked, setPicked] = useState(new Map<string, string>());
  /** A lista dos exercícios do arquivo. */
  const [listing, setListing] = useState(false);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [busy, setBusy] = useState<'file' | 'save' | 'wipe' | null>(null);
  const [done, setDone] = useState(0);
  const [sure, setSure] = useState(false);

  const imported = hevy.ids ?? new Set<string>();
  const names = file ? [...file.names] : [];
  const unknown = names.filter(([, ours]) => !ours);
  const known = names.filter(([, ours]) => ours);
  const missing = unknown.filter(([name]) => !picked.has(name)).length;
  const fresh = file ? file.workouts.filter((w) => !imported.has(w.id)).length : 0;

  const choose = async () => {
    setBusy('file');
    try {
      // Sem saber o que já veio, um treino publicado ou corrigido seria gravado por cima.
      if (!hevy.ids) await hevy.read();
      const text = await pickText();
      if (text !== null) {
        const read = readHevy(text);
        if (read) {
          setFile(read);
          setPicked(new Map());
        } else notify('Este não é o arquivo de treinos do Hevy', { bad: true });
      }
    } catch {
      notify('Não deu para abrir o arquivo. Tente de novo', { bad: true });
    }
    setBusy(null);
  };
  const save = async () => {
    if (!file) return;
    setBusy('save');
    setDone(0);
    const list = toImport(file, picked, history, imported);
    try {
      await hevy.save(list, setDone);
      haptic.success();
      notify(`${workoutsText(list.length)} ${list.length === 1 ? 'importado' : 'importados'}`, { color });
      onDone();
    } catch {
      notify('A internet falhou no meio. Toque em Importar para continuar', { bad: true });
      setBusy(null);
    }
  };
  const wipe = async () => {
    setBusy('wipe');
    try {
      await hevy.wipe();
      notify('Treinos do Hevy apagados');
      onClose();
    } catch {
      notify('Não deu para apagar tudo. Tente de novo', { bad: true });
      setBusy(null);
    }
  };

  let body: ReactNode;
  if (listing && file)
    body = (
      <>
        <SheetScroll style={{ maxHeight: height * 0.5 }}>
          {[{ title: 'Não reconhecidos', list: unknown }, { title: 'Reconhecidos', list: known }].map(
            ({ title, list }) =>
              list.length > 0 && (
                <View key={title} style={styles.part}>
                  <Text style={styles.partTitle} accessibilityRole="header">
                    {title}
                  </Text>
                  {list.map(([name, ours]) => (
                    <Row key={name} label={name} value={picked.get(name) ?? ours ?? 'Escolher'} onPress={() => setChoosing(name)} />
                  ))}
                </View>
              ),
          )}
        </SheetScroll>
        <Cta label="Pronto" color={color} onPress={() => setListing(false)} />
      </>
    );
  else if (file)
    body = (
      <>
        <View style={styles.found} accessible accessibilityLabel={`${workoutsText(file.workouts.length)} no arquivo`}>
          <CountUp to={file.workouts.length} format={formatNumber} style={[styles.big, { color }]} />
          <Text style={styles.of}>{file.workouts.length === 1 ? 'treino encontrado' : 'treinos encontrados'}</Text>
        </View>
        <View>
          <Row label="Período" value={[...new Set([formatMonth(file.from), formatMonth(file.to)])].join(' a ')} />
          <Row label="Exercícios reconhecidos" value={`${names.length - missing} de ${names.length}`} onPress={() => setListing(true)} />
          {fresh < file.workouts.length && <Row label="Já importados" value={formatNumber(file.workouts.length - fresh)} />}
        </View>
        {busy === 'save' ? (
          <Cta label={`${formatNumber(done)} de ${formatNumber(fresh)}`} color={color} onPress={() => {}} disabled />
        ) : (
          <Cta label={fresh ? `Importar ${workoutsText(fresh)}` : 'Nada de novo neste arquivo'} color={color} onPress={() => void save()} disabled={fresh === 0} />
        )}
      </>
    );
  else if (imported.size > 0)
    body = (
      <>
        <Row label="Treinos importados" value={formatNumber(imported.size)} />
        <Cta label="Importar de novo" color={color} onPress={() => void choose()} busy={busy === 'file'} disabled={busy === 'wipe'} />
        {sure ? (
          <Cta label={`Apagar ${workoutsText(imported.size)}`} color={modalities.crossfit.color} onPress={() => void wipe()} busy={busy === 'wipe'} />
        ) : (
          <TextButton label="Apagar importados" onPress={() => setSure(true)} disabled={busy !== null} />
        )}
      </>
    );
  else
    body = (
      <>
        <View>
          {STEPS.map(([text, bold], i) => (
            <View key={bold} style={styles.step} accessible>
              <View style={[styles.dot, { backgroundColor: color }]}>
                <Text style={styles.dotText} maxFontSizeMultiplier={1.2}>
                  {i + 1}
                </Text>
              </View>
              <Text style={styles.label}>
                {text}
                <Text style={styles.bold}>{bold}</Text>
              </Text>
            </View>
          ))}
        </View>
        <Cta label="Escolher arquivo" color={color} onPress={() => void choose()} busy={busy === 'file'} />
      </>
    );

  return (
    <Sheet
      visible title={listing ? 'Exercícios' : 'Hevy'} color={color}
      // Gravando ou apagando, a folha espera: fechar no meio deixaria a pessoa sem saber onde parou.
      onClose={() => (busy === 'save' || busy === 'wipe' ? undefined : listing ? setListing(false) : onClose())}
      over={
        choosing !== null
          ? {
              onClose: () => setChoosing(null),
              view: (
                <ExercisePicker
                  title={choosing} modality="gym" kind="gym" taken={[]} takenLabel="" instead={choosing} history={history}
                  onAdd={([name]) => {
                    setPicked((p) => new Map(p).set(choosing, name));
                    setChoosing(null);
                  }}
                  onClose={() => setChoosing(null)}
                />
              ),
            }
          : null
      }>
      {body}
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: colors.onColor },
  found: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { fontFamily: fonts.title, fontSize: 46, lineHeight: 52, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  of: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 23, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line },
  part: { paddingBottom: 14 },
  partTitle: { fontFamily: fonts.titleMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  pressed: { opacity: 0.6 },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.text },
  bold: { fontFamily: fonts.bodySemiBold },
  value: { maxWidth: '55%', fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, textAlign: 'right' },
}));
