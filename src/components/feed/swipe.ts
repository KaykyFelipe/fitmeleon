import { createContext } from 'react';
import type { usePages } from './use-pages';

/** O gesto de trocar de página do Início. A fileira de fotos passa na frente dele: deslizar em cima dela anda as fotos. */
export const PagesSwipe = createContext<ReturnType<typeof usePages>['gesture'] | null>(null);
