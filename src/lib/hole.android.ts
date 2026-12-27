import { requireOptionalNativeModule } from 'expo';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { holeSpot, type HoleSpot, type Rect } from './island';

const camera = requireOptionalNativeModule<{ find(): Promise<Rect | null> }>('CameraHole');

/** O furo da câmera deste aparelho. Muda quando a pessoa abre ou fecha um celular dobrável, ou esconde o recorte nos ajustes. */
export function useHole(): HoleSpot | null {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [hole, setHole] = useState<HoleSpot | null>(null);
  useEffect(() => {
    let alive = true;
    camera?.find().then((rect) => alive && setHole(rect && holeSpot(rect)), () => {});
    return () => {
      alive = false;
    };
  }, [width, height, top]);
  return hole;
}
