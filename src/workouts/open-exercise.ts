import { router } from 'expo-router';

import type { WorkoutModality } from '@/theme';
import { exerciseId } from './progress';

/** Esporte do endereço, para a tela abrir na cor dele. Sem ele, ou com um desconhecido, é academia. */
export const sportOf = (esporte: string | undefined): WorkoutModality => (esporte === 'crossfit' || esporte === 'home' || esporte === 'run' ? esporte : 'gym');

/** Abre como se faz e a evolução. O nome vai junto para o exercício que a pessoa escreveu e ainda não treinou. */
export const openExercise = (name: string) => router.push({ pathname: '/exercicio/[id]', params: { id: exerciseId(name), nome: name.trim() } });
