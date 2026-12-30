import { router, type Href } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Platform } from 'react-native';

/** Espera a janela que acabou de fechar sair de verdade: enquanto ela sai, o iPhone ignora a que tenta abrir e trava a troca de tela. */
export const afterWindow = (run: () => void) => setTimeout(run, Platform.OS === 'ios' ? 90 : 0);

/** Fecha a tela uma vez só: o segundo toque fecharia também a de baixo. */
export function useClose(fallback: Href = '/') {
  const gone = useRef(false);
  const close = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
  }, [fallback]);
  return { close, gone };
}

const AGAIN_MS = 700;
let opened = { at: 0, what: '' };

/** Dois toques seguidos abriam a mesma tela duas vezes, e fechar uma mostrava a outra igual, como se o botão não funcionasse. */
export function openOnce(href: Href) {
  const now = Date.now();
  const what = JSON.stringify(href);
  if (what === opened.what && now - opened.at < AGAIN_MS) return;
  opened = { at: now, what };
  router.push(href);
}
