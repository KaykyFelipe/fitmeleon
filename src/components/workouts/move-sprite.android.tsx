import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { Image, type ViewProps } from 'react-native';

import type { Pair } from '@/workouts/move-art';
import type { MoveSpriteProps } from './move-sprite';

type NativeProps = ViewProps & { poster: string[]; sheets: string[][]; tint: string; frames: string; rest: number; playing: boolean };

/** Um app compilado antes deste componente continua com as imagens de `move-figure.tsx`. */
const Native = requireOptionalNativeModule('MoveSprite') ? requireNativeView<NativeProps>('MoveSprite') : null;

/** No app instalado, o nome da imagem dentro dele. No desenvolvimento, o endereço dela no computador. */
const uris = (pair: Pair): string[] => pair.map((image) => Image.resolveAssetSource(image)?.uri ?? '');

const Sprite = ({ poster, sheets, color, ...props }: MoveSpriteProps) => Native && <Native poster={poster ? uris(poster) : []} sheets={sheets.map(uris)} tint={color} {...props} />;

export const MoveSprite = Native ? Sprite : null;
