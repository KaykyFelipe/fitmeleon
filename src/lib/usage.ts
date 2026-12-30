import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { isDemo } from '@/profile/demo';
import { dayId } from '@/workouts/form';
import { firebase } from './firebase';

const KEY = 'fitmeleon.uso';
let writing = false;

/** Marca o dia, uma vez por dia: é daqui que o painel dos donos conta quem usa o app. Não diz o que a pessoa fez. */
async function mark(uid: string) {
  const today = `${uid} ${dayId(new Date())}`;
  if (writing || isDemo()) return;
  writing = true;
  try {
    if ((await AsyncStorage.getItem(KEY)) === today) return;
    const mine = doc(firebase().db, 'usage', uid);
    const now = { lastAt: serverTimestamp(), platform: Platform.OS, version: Constants.expoConfig?.version ?? '' };
    if ((await getDoc(mine)).exists()) await updateDoc(mine, now);
    else await setDoc(mine, { ...now, firstAt: serverTimestamp() });
    await AsyncStorage.setItem(KEY, today);
  } catch {
    // Sem internet ou sem as regras novas: fica para a próxima vez que o app abrir.
  } finally {
    writing = false;
  }
}

/** Com a conta aberta e os termos aceitos. O app que fica aberto de um dia para o outro conta de novo ao voltar para a tela. */
export function useDailyMark(uid: string | undefined) {
  useEffect(() => {
    if (!uid) return;
    void mark(uid);
    const back = AppState.addEventListener('change', (state) => state === 'active' && void mark(uid));
    return () => back.remove();
  }, [uid]);
}
