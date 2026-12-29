import type { ReactNode } from 'react';

import { ModalityRing } from '@/components/modality-ring';
import { useTheme } from '@/theme';

const RING = ['run', 'gym', 'crossfit', 'home'] as const;

/** A foto com o aro das quatro cores. `size` é o tamanho com o aro. */
export function FaceRing({ size, children }: { size: number; children: (inside: number) => ReactNode }) {
  const { modalities } = useTheme();
  const stroke = size < 50 ? 2 : 3;
  return (
    <ModalityRing size={size} strokeWidth={stroke} colors={RING.map((m) => modalities[m].color)}>
      {children(size - stroke * 2 - (size < 50 ? 3 : 5))}
    </ModalityRing>
  );
}
