import { Image } from 'expo-image';

import type { Equipment } from '@/workouts/catalog';

/** Cada equipamento como ele é, renderizado com a mesma luz do manequim. */
const GEAR: Record<Equipment, number> = {
  Barra: require('@/assets/gear/barra.webp'),
  Halteres: require('@/assets/gear/halteres.webp'),
  Polia: require('@/assets/gear/polia.webp'),
  Máquina: require('@/assets/gear/maquina.webp'),
  Smith: require('@/assets/gear/smith.webp'),
  Kettlebell: require('@/assets/gear/kettlebell.webp'),
  Elástico: require('@/assets/gear/elastico.webp'),
  'Peso do corpo': require('@/assets/gear/corpo.webp'),
  Outros: require('@/assets/gear/outros.webp'),
};

export const Gear = ({ equipment, size }: { equipment: Equipment; size: number }) => <Image source={GEAR[equipment]} style={{ width: size, height: size }} contentFit="contain" />;
