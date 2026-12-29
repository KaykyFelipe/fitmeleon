import { MIN_TOUCH } from '@/theme';

/** A foto no canto do Início e no alto do menu: ela voa de um lugar para o outro. */
export const HOME_FACE = 36;
export const MENU_FACE = 68;
/** No cabeçalho, a foto fica no meio da área de toque, que começa 12 pontos para dentro da tela. */
export const HOME_FACE_LEFT = 12 + (MIN_TOUCH - HOME_FACE) / 2;
export const homeFaceTop = (inset: number) => inset + 4 + (MIN_TOUCH - HOME_FACE) / 2;
export const MENU_FACE_LEFT = 22;
export const menuFaceTop = (inset: number) => inset + 8;
