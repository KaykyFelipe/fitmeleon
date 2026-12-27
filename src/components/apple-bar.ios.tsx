import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { StyleSheet, type ViewProps } from 'react-native';

import { LIQUID } from '@/components/glass';

type BarTouchProps = { onBarTouch: () => void };

/** Do módulo próprio, em modules/fitmeleon-ios. Só a barra de vidro do iOS 26 precisa dele. */
const READY = LIQUID && requireOptionalNativeModule('FitmeleonIos') !== null;
const Edge = READY ? requireNativeView<ViewProps>('FitmeleonIos', 'ClearEdgeView') : null;
const Touch = READY ? requireNativeView<ViewProps & BarTouchProps>('FitmeleonIos', 'BarTouchView') : null;

/** Vai dentro de tudo que rola atrás da barra: tira a faixa lisa que o iPhone põe ali, e o conteúdo passa por trás do vidro. */
export const ClearEdge = () => Edge && <Edge style={styles.none} />;

/** Avisa quando o dedo encosta na barra recolhida, que o próprio iPhone abre. */
export const BarTouch = ({ onBarTouch }: BarTouchProps) => Touch && <Touch style={styles.none} onBarTouch={onBarTouch} />;

const styles = StyleSheet.create({
  /** Não aparece nem conta como item da página. */
  none: { position: 'absolute', width: 0, height: 0 },
});
