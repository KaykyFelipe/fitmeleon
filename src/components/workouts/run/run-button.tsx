import { formatDuration } from '@/lib/format';
import { useNow } from '@/lib/now';
import { activeMs, isPaused, kmText } from '@/workouts/run';
import { RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import type { Run } from '@/workouts/run-store';
import { TailPill, TRAILS } from './tail-pill';

type Props = { kind: RunKind; run: Run | null; color: string; width: number; onPress: () => void };

/** Iniciar corrida, caminhada, pedalada... Com uma atividade aberta, de qualquer tipo, mostra como ela está e volta para ela. */
export function RunButton({ kind, run, color, width, onPress }: Props) {
  const paused = run !== null && isPaused(run.session);
  const now = useNow(run && !paused ? 1000 : null);
  if (!run) {
    const { label, hint } = RUN_KINDS[kind];
    return <TailPill title={`Iniciar ${label.toLowerCase()}`} text={hint} icon="play" trail={TRAILS[kind]} color={color} width={width} onPress={onPress} />;
  }
  const { kind: open, distanceM } = run.session;
  const { word } = RUN_KINDS[open];
  return (
    <TailPill
      title={`${word[0].toUpperCase()}${word.slice(1)} ${paused ? 'pausada' : 'gravando'}`}
      text={`${kmText(distanceM)} km em ${formatDuration(Math.floor(activeMs(run.session, now) / 1000))}`}
      icon="arrow-right" trail={TRAILS[open]} color={color} width={width} onPress={onPress}
    />
  );
}
