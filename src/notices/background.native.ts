import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { isFirebaseConfigured } from '@/lib/firebase';
import { checkFollowers } from './follows';
import { clearIsland } from './island';

const TASK = 'fitmeleon-seguidores';
/** O mínimo que o sistema aceita. Quem decide a hora de verdade é ele: o iPhone costuma juntar tudo quando o celular está parado. */
const EVERY_MIN = 15;
/** Um lembrete ignorado não fica o dia todo na Ilha Dinâmica. */
const ISLAND_MIN = 60;

// Precisa existir assim que o código carrega, mesmo sem tela: é assim que o sistema acorda o app.
TaskManager.defineTask(TASK, async () => {
  try {
    await clearIsland(ISLAND_MIN).catch(() => {});
    if (isFirebaseConfigured) await checkFollowers();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function keepChecking(on: boolean): Promise<void> {
  if ((await TaskManager.isTaskRegisteredAsync(TASK)) === on) return;
  if (on) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: EVERY_MIN });
  else await BackgroundTask.unregisterTaskAsync(TASK);
}
