import { formatDuration } from '@/lib/format';
import { useNow } from '@/lib/now';
import { activeMs, isPaused, kmText } from '@/workouts/run';
import { RUN_KINDS } from '@/workouts/run-kinds';
import type { Run } from '@/workouts/run-store';
import { TailPill, TRAILS } from './tail-pill';

/** Iniciar treino: sempre embaixo das fichas de Corrida. Com uma atividade aberta, mostra como ela está e volta para ela. */
export function RunButton({ run, color, width, onPress }: { run: Run | null; color: string; width: number; onPress: () => void }) {
  const paused = run !== null && isPaused(run.session);
  const now = useNow(run && !paused ? 1000 : null);
  if (!run) return <TailPill title="Iniciar treino" text="Corrida, caminhada e mais" icon="play" trail={TRAILS.run} color={color} width={width} onPress={onPress} />;
  const { kind, distanceM } = run.session;
  const { word } = RUN_KINDS[kind];
  return (
    <TailPill
      title={`${word[0].toUpperCase()}${word.slice(1)} ${paused ? 'pausada' : 'gravando'}`}
      text={`${kmText(distanceM)} km em ${formatDuration(Math.floor(activeMs(run.session, now) / 1000))}`}
      icon="arrow-right" trail={TRAILS[kind]} color={color} width={width} onPress={onPress}
    />
  );
}
