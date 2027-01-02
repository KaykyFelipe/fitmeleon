import type { Notice, Reminder, Target } from '@/notices/plan';

/** No navegador não há avisos do app. A versão do celular fica em notifications.native.ts. */
export type Permission = 'granted' | 'ask' | 'denied';
export const canNotify = false;
export const askNotifications = async (): Promise<boolean> => false;
export const permission = async (): Promise<Permission> => 'denied';
export const setReminders = async (_list: Reminder[], _island: string[]): Promise<void> => {};
export const showNow = async (_notice: Notice): Promise<void> => {};
export const silence = async (): Promise<void> => {};
export const onTap = (_open: (target: Target) => void): (() => void) => () => {};
