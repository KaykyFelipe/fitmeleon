/** O percurso dos números: por onde o Leon pula de parada em parada. Só o estado; o desenho está em world.ts. */

/** Tamanho em que as peças foram desenhadas. `GROUND` é o chão, onde tudo se apoia. */
export const WORLD_WIDTH = 1080;
export const GROUND = 1480;

/** Tempo que as peças levam para se apagar, em segundos. */
export const LEAVE = 0.18;

export type StopId = 'water' | 'protein' | 'carbs' | 'fat' | 'energy';
export const STOPS: StopId[] = ['water', 'protein', 'carbs', 'fat', 'energy'];

export type WorldSetup = {
  /** Escala, e onde caem na tela o canto esquerdo e o chão do desenho. */
  scale: number;
  left: number;
  ground: number;
  /** Largura da tela: a distância entre uma parada e a outra. */
  width: number;
  meals: number;
  cups: number;
  /** Quanto da energia vem de proteína, carboidrato e gordura. */
  shares: [number, number, number];
  dark: boolean;
};

export type World = WorldSetup & {
  stop: number;
  /** Posição da câmera, em paradas: 1,5 é o meio do caminho entre a segunda e a terceira. */
  camera: number;
  from: number;
  moved: number;
  /** Quando o percurso acabou: as peças se apagam e somem. Zero enquanto ele dura. */
  gone: number;
  /** Hora em que ele tocou em cada peça. */
  landed: Record<number, number>;
};

/** Números das peças em `landed`: a chegada de cada parada e, a partir de `BLOCKS`, cada bloco de refeição. */
export const BLOCKS = 10;

export function newWorld(setup: WorldSetup, now: number): World {
  'worklet';
  return { ...setup, stop: 0, camera: 0, from: 0, moved: now - 9, gone: 0, landed: {} };
}

/** Meio e largura de cada bloco de refeição, no desenho. */
export function blocks(meals: number): { x: number; width: number }[] {
  const pitch = Math.min(234, 936 / meals);
  const start = WORLD_WIDTH / 2 - ((meals - 1) * pitch) / 2;
  return Array.from({ length: meals }, (_, i) => ({ x: start + i * pitch, width: pitch - Math.min(22, pitch * 0.12) }));
}
export const BLOCK_TOP = 1200;
export const TOASTER_TOP = 1050;
export const AVOCADO_TOP = 1000;
export const RING = { x: 540, y: 1090, r: 330 };
/** Altura da água cheia no copo. */
export const WATER_TOP = GROUND - 620;
