import type { HoleSpot } from './island';

/** Só o Android tem furo de câmera a procurar. */
export const useHole = (): HoleSpot | null => null;
