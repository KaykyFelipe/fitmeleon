import { Platform, Share } from 'react-native';

/** Compartilha só o endereço: copiado, ele já é o link. O iPhone mostra a prévia da página quando ele vem como `url`. */
export const shareLink = (link: string) => Share.share(Platform.OS === 'ios' ? { url: link } : { message: link });
