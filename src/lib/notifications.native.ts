import {
  addNotificationResponseReceivedListener, AndroidImportance, cancelScheduledNotificationAsync, clearLastNotificationResponse, dismissAllNotificationsAsync, getAllScheduledNotificationsAsync,
  getLastNotificationResponse, getPermissionsAsync, requestPermissionsAsync, SchedulableTriggerInputTypes, scheduleNotificationAsync, setNotificationChannelAsync, setNotificationHandler,
  type NotificationResponse,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { REMINDER, toTarget, type Notice, type Reminder, type Target } from '@/notices/plan';
import type { Permission } from './notifications';

export const canNotify = true;

// Com o app aberto, o aviso desce do mesmo jeito, mas sem som.
setNotificationHandler({
  handleNotification: async ({ request }) => {
    const shown = Boolean(request.content.title);
    return { shouldShowBanner: shown, shouldShowList: shown, shouldPlaySound: false, shouldSetBadge: false };
  },
});

const REMINDERS = 'lembretes';
const PEOPLE = 'pessoas';
let channels: Promise<unknown> | null = null;
/** No Android, cada assunto tem o seu canal, que a pessoa pode calar nos ajustes do celular. */
function ready(): Promise<unknown> {
  if (Platform.OS !== 'android') return Promise.resolve();
  channels ??= Promise.all([
    setNotificationChannelAsync(REMINDERS, { name: 'Lembretes', importance: AndroidImportance.DEFAULT }),
    setNotificationChannelAsync(PEOPLE, { name: 'Seguidores', importance: AndroidImportance.DEFAULT }),
  ]).catch((error) => {
    channels = null;
    throw error;
  });
  return channels;
}

/** Abre o pedido de permissão do sistema e diz se a pessoa aceitou. */
export async function askNotifications(): Promise<boolean> {
  // No Android 13 ou mais novo, o pedido só aparece depois que existe um canal.
  await ready();
  return (await requestPermissionsAsync()).granted;
}

/** `ask`: ainda dá para perguntar. `denied`: só nos ajustes do celular. */
export async function permission(): Promise<Permission> {
  const { granted, canAskAgain } = await getPermissionsAsync();
  return granted ? 'granted' : canAskAgain ? 'ask' : 'denied';
}

const contentOf = ({ title, body, target }: Notice) => ({ title, body, data: { ...target }, sound: true });

/**
 * Para o lembrete que aparece na Ilha Dinâmica: ela toca o som, mas pode não vibrar. Um aviso sem texto não aparece no iPhone, e o som dele,
 * um arquivo mudo, só faz o celular vibrar.
 */
const touchOf = () => ({ sound: 'silencio.wav' });

/** Deixa marcados exatamente estes lembretes, e os de `island` só como vibração. Um de cada vez: duas trocas ao mesmo tempo deixariam lembrete repetido ou apagado. */
let turn: Promise<void> = Promise.resolve();
let marked = '';
export function setReminders(list: Reminder[], island: string[]): Promise<void> {
  const next = turn.then(async () => {
    const all = JSON.stringify([list, island]);
    if (all === marked) return;
    marked = '';
    await ready();
    const keep = new Set(list.map((r) => r.id));
    const old = (await getAllScheduledNotificationsAsync()).map((n) => n.identifier).filter((id) => id.startsWith(REMINDER) && !keep.has(id));
    await Promise.all(old.map((id) => cancelScheduledNotificationAsync(id)));
    // O mesmo nome troca o texto do que já estava marcado.
    for (const r of list) if (r.at.getTime() > Date.now()) await scheduleNotificationAsync({ identifier: r.id, content: island.includes(r.id) ? touchOf() : contentOf(r), trigger: { type: SchedulableTriggerInputTypes.DATE, date: r.at, channelId: REMINDERS } });
    marked = all;
  });
  turn = next.catch(() => {});
  return next;
}

export async function showNow(notice: Notice): Promise<void> {
  await ready();
  await scheduleNotificationAsync({ identifier: notice.id, content: contentOf(notice), trigger: Platform.OS === 'android' ? { channelId: PEOPLE } : null });
}

/** Saiu da conta: nada do que era dela continua a chegar, nem fica na tela do celular. */
export async function silence(): Promise<void> {
  clearLastNotificationResponse();
  await setReminders([], []);
  await dismissAllNotificationsAsync();
}

/** O toque em um aviso, também no que abriu o app. */
export function onTap(open: (target: Target) => void): () => void {
  let last = '';
  const take = (response: NotificationResponse | null) => {
    if (!response) return;
    const { request, date } = response.notification;
    clearLastNotificationResponse();
    // O que abriu o app pode chegar pelos dois caminhos.
    const mark = `${request.identifier} ${date}`;
    if (mark === last) return;
    last = mark;
    const target = toTarget(request.content.data);
    if (target) open(target);
  };
  const listener = addNotificationResponseReceivedListener(take);
  take(getLastNotificationResponse());
  return () => listener.remove();
}
