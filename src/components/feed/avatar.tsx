import { View } from 'react-native';

import { Face } from '@/components/face';
import { Tap } from '@/components/tap';
import { useFace } from '@/profile/faces';
import { useTheme } from '@/theme';

export const AVATAR = 40;

/** Quem escreveu, com o aro aceso na cor do post. `id` é a conta da pessoa: a foto vem do perfil dela. Com `onPress`, abre o perfil. */
export function Avatar({ id, name, color, size = AVATAR, onPress }: { id: string | undefined; name: string; color?: string; size?: number; onPress?: () => void }) {
  const { colors } = useTheme();
  const url = useFace(id);
  const face = (
    <View style={[{ width: size, height: size, borderRadius: size / 2 }, color ? { boxShadow: `0 0 0 1.5px ${colors.background}, 0 0 0 3px ${color}` } : null]}>
      <Face name={name} url={url} size={size} />
    </View>
  );
  return onPress ? (
    <Tap hitSlop={4} onPress={onPress} accessibilityLabel={`Perfil de ${name}`}>
      {face}
    </Tap>
  ) : (
    face
  );
}
