import type { Fix } from '@/workouts/run';
import { watchGps } from './gps';

/** Gravação no navegador, para testar: só com a página aberta. A do celular, que segue com a tela apagada, fica em gps-recorder.native.ts. */
let receive: (fixes: Fix[]) => void = () => {};
let stop: (() => void) | null = null;

export const onRecorded = (next: (fixes: Fix[]) => void | Promise<void>) => {
  receive = next;
};
export const recorderOn = async () => stop !== null;

export async function startRecorder(_title: string) {
  stop?.();
  stop = await watchGps((fixes) => receive(fixes));
}

export async function stopRecorder() {
  stop?.();
  stop = null;
}

/** O navegador não informa a altura do nível do mar. */
export const seaGap = async (): Promise<number | null> => null;

export const openBatterySettings: (() => void) | null = null;
