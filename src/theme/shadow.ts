import { Platform } from 'react-native';

/**
 * Sombra larga de algo que cresce, encolhe ou muda de forma na tela. O Android refaz o borrão dela no processador a cada quadro,
 * e a animação engasga. Lá ela não entra: um fio de borda e o fundo escurecido já separam. Sombra de quem só anda de lugar pode ficar.
 */
export const floating = (boxShadow: string): { boxShadow?: string } => (Platform.OS === 'android' ? {} : { boxShadow });
