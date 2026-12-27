import { View } from 'react-native';

import { Face } from '@/components/face';
import { useFace } from '@/profile/faces';
import { useTheme } from '@/theme';

export const AVATAR = 40;

/** Quem escreveu, com o aro aceso na cor do post. `id` é a conta da pessoa: a foto vem do perfil dela. */
export function Avatar({ id, name, color, size = AVATAR }: { id: string | undefined; name: string; color?: string; size?: number }) {
  const { colors } = useTheme();
  const url = useFace(id);
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2 }, color ? { boxShadow: `0 0 0 1.5px ${colors.background}, 0 0 0 3px ${color}` } : null]}>
      <Face name={name} url={url} size={size} />
    </View>
  );
}
