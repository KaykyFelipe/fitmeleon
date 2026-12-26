import { requireOptionalNativeModule } from 'expo';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { holeSpot, type HoleSpot, type Rect } from './island';

const camera = requireOptionalNativeModule<{ find(): Promise<Rect | null> }>('CameraHole');

/** O furo da câmera deste aparelho. Muda quando a pessoa abre ou fecha um celular dobrável. */
export function useHole(): HoleSpot | null {
  const { width, height } = useWindowDimensions();
  const [hole, setHole] = useState<HoleSpot | null>(null);
  useEffect(() => {
    let alive = true;
    camera?.find().then((rect) => alive && setHole(rect && holeSpot(rect)), () => {});
    return () => {
      alive = false;
    };
  }, [width, height]);
  return hole;
}
