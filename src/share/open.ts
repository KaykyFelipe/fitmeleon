import type { Href } from 'expo-router';

/** Compartilhar treino logo depois de salvar. Sair de lá leva para Treinos, e não de volta para o treino que já fechou. */
export const shareAfter = (id: string): Href => ({ pathname: '/compartilhar/[id]', params: { id, fim: '1' } });
