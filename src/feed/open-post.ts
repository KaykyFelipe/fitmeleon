import { router } from 'expo-router';

import type { Activity } from '@/profile/types';

/** Leva o treino para o Novo post, já anexado. Se ele já foi publicado, abre o post: um treino não vai duas vezes para o feed. */
export function postWorkout({ id, modality, postId }: Activity) {
  if (postId) router.push({ pathname: '/post/[id]', params: { id: postId } });
  else router.push({ pathname: '/novo-post', params: { tipo: modality, treino: id } });
}

/** O que o botão diz e mostra antes e depois de publicar. */
export const postAction = ({ postId }: Activity) => (postId ? { label: 'Ver post', icon: 'eye-outline' } as const : { label: 'Postar', icon: 'lightning-bolt' } as const);
