import { router } from 'expo-router';

import { exerciseId } from './progress';

/** Abre como se faz e a evolução. O nome vai junto para o exercício que a pessoa escreveu e ainda não treinou. */
export const openExercise = (name: string) => router.push({ pathname: '/exercicio/[id]', params: { id: exerciseId(name), nome: name.trim() } });
