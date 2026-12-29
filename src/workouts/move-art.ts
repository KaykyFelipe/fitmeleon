// Gerado junto com as imagens de assets/moves. Não mude à mão.

/** O corpo e, em outra imagem, a mancha do músculo aceso, que recebe a cor. */
export type Pair = [body: number, lit: number];

/**
 * `sheets`: as folhas de quadros, que se alternam: com duas, a primeira tem os pares e a segunda os ímpares.
 * `first`: a primeira pose, nítida, para esperar as folhas. `still`: a imagem parada e pequena das listas.
 * `loop`: anda em círculo, com esse tanto de quadros ao todo, e dá `turns` voltas em uma volta do relógio. `down`: começa descendo, como o agachamento.
 * `pace`: nos gestos de esporte, o quadro de cada passo da volta.
 */
export type MoveArt = { sheets: Pair[]; first: Pair; still: Pair; loop?: number; turns?: number; down?: true; pace?: string };

/** Passos de cada folha, da primeira pose à última. */
export const STEPS = 15;

/** Cada um só entra na memória quando aparece pela primeira vez: são mais de três mil imagens. */
export const MOVE_ART: Partial<Record<string, () => MoveArt>> = {
  'supino-reto': () => ({
    sheets: [
      [require('@/assets/moves/supino-reto.webp'), require('@/assets/moves/supino-reto-lit.webp')],
      [require('@/assets/moves/supino-reto-2.webp'), require('@/assets/moves/supino-reto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-reto-first.webp'), require('@/assets/moves/supino-reto-first-lit.webp')],
    still: [require('@/assets/moves/supino-reto-still.webp'), require('@/assets/moves/supino-reto-still-lit.webp')],
  }),
  'supino-inclinado': () => ({
    sheets: [
      [require('@/assets/moves/supino-inclinado.webp'), require('@/assets/moves/supino-inclinado-lit.webp')],
      [require('@/assets/moves/supino-inclinado-2.webp'), require('@/assets/moves/supino-inclinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-first.webp'), require('@/assets/moves/supino-inclinado-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-still.webp'), require('@/assets/moves/supino-inclinado-still-lit.webp')],
  }),
  'supino-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-halteres.webp'), require('@/assets/moves/supino-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-com-halteres-2.webp'), require('@/assets/moves/supino-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-halteres-first.webp'), require('@/assets/moves/supino-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-halteres-still.webp'), require('@/assets/moves/supino-com-halteres-still-lit.webp')],
  }),
  'supino-inclinado-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/supino-inclinado-com-halteres.webp'), require('@/assets/moves/supino-inclinado-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-inclinado-com-halteres-2.webp'), require('@/assets/moves/supino-inclinado-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-com-halteres-first.webp'), require('@/assets/moves/supino-inclinado-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-com-halteres-still.webp'), require('@/assets/moves/supino-inclinado-com-halteres-still-lit.webp')],
  }),
  'supino-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/supino-na-maquina.webp'), require('@/assets/moves/supino-na-maquina-lit.webp')],
      [require('@/assets/moves/supino-na-maquina-2.webp'), require('@/assets/moves/supino-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-na-maquina-first.webp'), require('@/assets/moves/supino-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/supino-na-maquina-still.webp'), require('@/assets/moves/supino-na-maquina-still-lit.webp')],
  }),
  'supino-reto-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/supino-reto-no-smith.webp'), require('@/assets/moves/supino-reto-no-smith-lit.webp')],
      [require('@/assets/moves/supino-reto-no-smith-2.webp'), require('@/assets/moves/supino-reto-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-reto-no-smith-first.webp'), require('@/assets/moves/supino-reto-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/supino-reto-no-smith-still.webp'), require('@/assets/moves/supino-reto-no-smith-still-lit.webp')],
  }),
  'supino-inclinado-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/supino-inclinado-no-smith.webp'), require('@/assets/moves/supino-inclinado-no-smith-lit.webp')],
      [require('@/assets/moves/supino-inclinado-no-smith-2.webp'), require('@/assets/moves/supino-inclinado-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-no-smith-first.webp'), require('@/assets/moves/supino-inclinado-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-no-smith-still.webp'), require('@/assets/moves/supino-inclinado-no-smith-still-lit.webp')],
  }),
  'crucifixo': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo.webp'), require('@/assets/moves/crucifixo-lit.webp')],
      [require('@/assets/moves/crucifixo-2.webp'), require('@/assets/moves/crucifixo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-first.webp'), require('@/assets/moves/crucifixo-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-still.webp'), require('@/assets/moves/crucifixo-still-lit.webp')],
  }),
  'crossover': () => ({
    sheets: [
      [require('@/assets/moves/crossover.webp'), require('@/assets/moves/crossover-lit.webp')],
      [require('@/assets/moves/crossover-2.webp'), require('@/assets/moves/crossover-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crossover-first.webp'), require('@/assets/moves/crossover-first-lit.webp')],
    still: [require('@/assets/moves/crossover-still.webp'), require('@/assets/moves/crossover-still-lit.webp')],
  }),
  'crucifixo-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-na-maquina.webp'), require('@/assets/moves/crucifixo-na-maquina-lit.webp')],
      [require('@/assets/moves/crucifixo-na-maquina-2.webp'), require('@/assets/moves/crucifixo-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-na-maquina-first.webp'), require('@/assets/moves/crucifixo-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-na-maquina-still.webp'), require('@/assets/moves/crucifixo-na-maquina-still-lit.webp')],
  }),
  'flexao': () => ({
    sheets: [
      [require('@/assets/moves/flexao.webp'), require('@/assets/moves/flexao-lit.webp')],
      [require('@/assets/moves/flexao-2.webp'), require('@/assets/moves/flexao-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-first.webp'), require('@/assets/moves/flexao-first-lit.webp')],
    still: [require('@/assets/moves/flexao-still.webp'), require('@/assets/moves/flexao-still-lit.webp')],
  }),
  'supino-declinado': () => ({
    sheets: [
      [require('@/assets/moves/supino-declinado.webp'), require('@/assets/moves/supino-declinado-lit.webp')],
      [require('@/assets/moves/supino-declinado-2.webp'), require('@/assets/moves/supino-declinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-declinado-first.webp'), require('@/assets/moves/supino-declinado-first-lit.webp')],
    still: [require('@/assets/moves/supino-declinado-still.webp'), require('@/assets/moves/supino-declinado-still-lit.webp')],
  }),
  'supino-declinado-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/supino-declinado-com-halteres.webp'), require('@/assets/moves/supino-declinado-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-declinado-com-halteres-2.webp'), require('@/assets/moves/supino-declinado-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-declinado-com-halteres-first.webp'), require('@/assets/moves/supino-declinado-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-declinado-com-halteres-still.webp'), require('@/assets/moves/supino-declinado-com-halteres-still-lit.webp')],
  }),
  'supino-declinado-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/supino-declinado-no-smith.webp'), require('@/assets/moves/supino-declinado-no-smith-lit.webp')],
      [require('@/assets/moves/supino-declinado-no-smith-2.webp'), require('@/assets/moves/supino-declinado-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-declinado-no-smith-first.webp'), require('@/assets/moves/supino-declinado-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/supino-declinado-no-smith-still.webp'), require('@/assets/moves/supino-declinado-no-smith-still-lit.webp')],
  }),
  'supino-declinado-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/supino-declinado-na-maquina.webp'), require('@/assets/moves/supino-declinado-na-maquina-lit.webp')],
      [require('@/assets/moves/supino-declinado-na-maquina-2.webp'), require('@/assets/moves/supino-declinado-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-declinado-na-maquina-first.webp'), require('@/assets/moves/supino-declinado-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/supino-declinado-na-maquina-still.webp'), require('@/assets/moves/supino-declinado-na-maquina-still-lit.webp')],
  }),
  'supino-inclinado-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/supino-inclinado-na-maquina.webp'), require('@/assets/moves/supino-inclinado-na-maquina-lit.webp')],
      [require('@/assets/moves/supino-inclinado-na-maquina-2.webp'), require('@/assets/moves/supino-inclinado-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-na-maquina-first.webp'), require('@/assets/moves/supino-inclinado-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-na-maquina-still.webp'), require('@/assets/moves/supino-inclinado-na-maquina-still-lit.webp')],
  }),
  'supino-articulado': () => ({
    sheets: [
      [require('@/assets/moves/supino-articulado.webp'), require('@/assets/moves/supino-articulado-lit.webp')],
      [require('@/assets/moves/supino-articulado-2.webp'), require('@/assets/moves/supino-articulado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-articulado-first.webp'), require('@/assets/moves/supino-articulado-first-lit.webp')],
    still: [require('@/assets/moves/supino-articulado-still.webp'), require('@/assets/moves/supino-articulado-still-lit.webp')],
  }),
  'supino-com-pegada-aberta': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-pegada-aberta.webp'), require('@/assets/moves/supino-com-pegada-aberta-lit.webp')],
      [require('@/assets/moves/supino-com-pegada-aberta-2.webp'), require('@/assets/moves/supino-com-pegada-aberta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-pegada-aberta-first.webp'), require('@/assets/moves/supino-com-pegada-aberta-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-pegada-aberta-still.webp'), require('@/assets/moves/supino-com-pegada-aberta-still-lit.webp')],
  }),
  'supino-fechado': () => ({
    sheets: [
      [require('@/assets/moves/supino-fechado.webp'), require('@/assets/moves/supino-fechado-lit.webp')],
      [require('@/assets/moves/supino-fechado-2.webp'), require('@/assets/moves/supino-fechado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-fechado-first.webp'), require('@/assets/moves/supino-fechado-first-lit.webp')],
    still: [require('@/assets/moves/supino-fechado-still.webp'), require('@/assets/moves/supino-fechado-still-lit.webp')],
  }),
  'supino-com-pes-elevados': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-pes-elevados.webp'), require('@/assets/moves/supino-com-pes-elevados-lit.webp')],
      [require('@/assets/moves/supino-com-pes-elevados-2.webp'), require('@/assets/moves/supino-com-pes-elevados-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-pes-elevados-first.webp'), require('@/assets/moves/supino-com-pes-elevados-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-pes-elevados-still.webp'), require('@/assets/moves/supino-com-pes-elevados-still-lit.webp')],
  }),
  'supino-no-chao': () => ({
    sheets: [
      [require('@/assets/moves/supino-no-chao.webp'), require('@/assets/moves/supino-no-chao-lit.webp')],
      [require('@/assets/moves/supino-no-chao-2.webp'), require('@/assets/moves/supino-no-chao-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-no-chao-first.webp'), require('@/assets/moves/supino-no-chao-first-lit.webp')],
    still: [require('@/assets/moves/supino-no-chao-still.webp'), require('@/assets/moves/supino-no-chao-still-lit.webp')],
  }),
  'supino-no-chao-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/supino-no-chao-com-halteres.webp'), require('@/assets/moves/supino-no-chao-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-no-chao-com-halteres-2.webp'), require('@/assets/moves/supino-no-chao-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-no-chao-com-halteres-first.webp'), require('@/assets/moves/supino-no-chao-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-no-chao-com-halteres-still.webp'), require('@/assets/moves/supino-no-chao-com-halteres-still-lit.webp')],
  }),
  'supino-com-halteres-juntos': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-halteres-juntos.webp'), require('@/assets/moves/supino-com-halteres-juntos-lit.webp')],
      [require('@/assets/moves/supino-com-halteres-juntos-2.webp'), require('@/assets/moves/supino-com-halteres-juntos-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-halteres-juntos-first.webp'), require('@/assets/moves/supino-com-halteres-juntos-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-halteres-juntos-still.webp'), require('@/assets/moves/supino-com-halteres-juntos-still-lit.webp')],
  }),
  'supino-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/supino-na-polia.webp'), require('@/assets/moves/supino-na-polia-lit.webp')],
      [require('@/assets/moves/supino-na-polia-2.webp'), require('@/assets/moves/supino-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-na-polia-first.webp'), require('@/assets/moves/supino-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/supino-na-polia-still.webp'), require('@/assets/moves/supino-na-polia-still-lit.webp')],
  }),
  'supino-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-elastico.webp'), require('@/assets/moves/supino-com-elastico-lit.webp')],
      [require('@/assets/moves/supino-com-elastico-2.webp'), require('@/assets/moves/supino-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-elastico-first.webp'), require('@/assets/moves/supino-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-elastico-still.webp'), require('@/assets/moves/supino-com-elastico-still-lit.webp')],
  }),
  'supino-com-anilha': () => ({
    sheets: [
      [require('@/assets/moves/supino-com-anilha.webp'), require('@/assets/moves/supino-com-anilha-lit.webp')],
      [require('@/assets/moves/supino-com-anilha-2.webp'), require('@/assets/moves/supino-com-anilha-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-anilha-first.webp'), require('@/assets/moves/supino-com-anilha-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-anilha-still.webp'), require('@/assets/moves/supino-com-anilha-still-lit.webp')],
  }),
  'crucifixo-inclinado': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-inclinado.webp'), require('@/assets/moves/crucifixo-inclinado-lit.webp')],
      [require('@/assets/moves/crucifixo-inclinado-2.webp'), require('@/assets/moves/crucifixo-inclinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-inclinado-first.webp'), require('@/assets/moves/crucifixo-inclinado-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-inclinado-still.webp'), require('@/assets/moves/crucifixo-inclinado-still-lit.webp')],
  }),
  'crucifixo-declinado': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-declinado.webp'), require('@/assets/moves/crucifixo-declinado-lit.webp')],
      [require('@/assets/moves/crucifixo-declinado-2.webp'), require('@/assets/moves/crucifixo-declinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-declinado-first.webp'), require('@/assets/moves/crucifixo-declinado-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-declinado-still.webp'), require('@/assets/moves/crucifixo-declinado-still-lit.webp')],
  }),
  'crucifixo-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-na-polia.webp'), require('@/assets/moves/crucifixo-na-polia-lit.webp')],
      [require('@/assets/moves/crucifixo-na-polia-2.webp'), require('@/assets/moves/crucifixo-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-na-polia-first.webp'), require('@/assets/moves/crucifixo-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-na-polia-still.webp'), require('@/assets/moves/crucifixo-na-polia-still-lit.webp')],
  }),
  'crucifixo-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-com-elastico.webp'), require('@/assets/moves/crucifixo-com-elastico-lit.webp')],
      [require('@/assets/moves/crucifixo-com-elastico-2.webp'), require('@/assets/moves/crucifixo-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-com-elastico-first.webp'), require('@/assets/moves/crucifixo-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-com-elastico-still.webp'), require('@/assets/moves/crucifixo-com-elastico-still-lit.webp')],
  }),
  'crucifixo-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-na-fita.webp'), require('@/assets/moves/crucifixo-na-fita-lit.webp')],
      [require('@/assets/moves/crucifixo-na-fita-2.webp'), require('@/assets/moves/crucifixo-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-na-fita-first.webp'), require('@/assets/moves/crucifixo-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-na-fita-still.webp'), require('@/assets/moves/crucifixo-na-fita-still-lit.webp')],
  }),
  'crossover-na-polia-baixa': () => ({
    sheets: [
      [require('@/assets/moves/crossover-na-polia-baixa.webp'), require('@/assets/moves/crossover-na-polia-baixa-lit.webp')],
      [require('@/assets/moves/crossover-na-polia-baixa-2.webp'), require('@/assets/moves/crossover-na-polia-baixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crossover-na-polia-baixa-first.webp'), require('@/assets/moves/crossover-na-polia-baixa-first-lit.webp')],
    still: [require('@/assets/moves/crossover-na-polia-baixa-still.webp'), require('@/assets/moves/crossover-na-polia-baixa-still-lit.webp')],
  }),
  'crossover-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/crossover-unilateral.webp'), require('@/assets/moves/crossover-unilateral-lit.webp')],
      [require('@/assets/moves/crossover-unilateral-2.webp'), require('@/assets/moves/crossover-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crossover-unilateral-first.webp'), require('@/assets/moves/crossover-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/crossover-unilateral-still.webp'), require('@/assets/moves/crossover-unilateral-still-lit.webp')],
  }),
  'pullover-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/pullover-com-halter.webp'), require('@/assets/moves/pullover-com-halter-lit.webp')],
      [require('@/assets/moves/pullover-com-halter-2.webp'), require('@/assets/moves/pullover-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pullover-com-halter-first.webp'), require('@/assets/moves/pullover-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/pullover-com-halter-still.webp'), require('@/assets/moves/pullover-com-halter-still-lit.webp')],
  }),
  'paralelas': () => ({
    sheets: [
      [require('@/assets/moves/paralelas.webp'), require('@/assets/moves/paralelas-lit.webp')],
      [require('@/assets/moves/paralelas-2.webp'), require('@/assets/moves/paralelas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/paralelas-first.webp'), require('@/assets/moves/paralelas-first-lit.webp')],
    still: [require('@/assets/moves/paralelas-still.webp'), require('@/assets/moves/paralelas-still-lit.webp')],
  }),
  'paralelas-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/paralelas-com-carga.webp'), require('@/assets/moves/paralelas-com-carga-lit.webp')],
      [require('@/assets/moves/paralelas-com-carga-2.webp'), require('@/assets/moves/paralelas-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/paralelas-com-carga-first.webp'), require('@/assets/moves/paralelas-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/paralelas-com-carga-still.webp'), require('@/assets/moves/paralelas-com-carga-still-lit.webp')],
  }),
  'paralelas-nas-argolas': () => ({
    sheets: [
      [require('@/assets/moves/paralelas-nas-argolas.webp'), require('@/assets/moves/paralelas-nas-argolas-lit.webp')],
      [require('@/assets/moves/paralelas-nas-argolas-2.webp'), require('@/assets/moves/paralelas-nas-argolas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/paralelas-nas-argolas-first.webp'), require('@/assets/moves/paralelas-nas-argolas-first-lit.webp')],
    still: [require('@/assets/moves/paralelas-nas-argolas-still.webp'), require('@/assets/moves/paralelas-nas-argolas-still-lit.webp')],
  }),
  'paralelas-assistidas': () => ({
    sheets: [
      [require('@/assets/moves/paralelas-assistidas.webp'), require('@/assets/moves/paralelas-assistidas-lit.webp')],
      [require('@/assets/moves/paralelas-assistidas-2.webp'), require('@/assets/moves/paralelas-assistidas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/paralelas-assistidas-first.webp'), require('@/assets/moves/paralelas-assistidas-first-lit.webp')],
    still: [require('@/assets/moves/paralelas-assistidas-still.webp'), require('@/assets/moves/paralelas-assistidas-still-lit.webp')],
  }),
  'flexao-inclinada': () => ({
    sheets: [
      [require('@/assets/moves/flexao-inclinada.webp'), require('@/assets/moves/flexao-inclinada-lit.webp')],
      [require('@/assets/moves/flexao-inclinada-2.webp'), require('@/assets/moves/flexao-inclinada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-inclinada-first.webp'), require('@/assets/moves/flexao-inclinada-first-lit.webp')],
    still: [require('@/assets/moves/flexao-inclinada-still.webp'), require('@/assets/moves/flexao-inclinada-still-lit.webp')],
  }),
  'flexao-declinada': () => ({
    sheets: [
      [require('@/assets/moves/flexao-declinada.webp'), require('@/assets/moves/flexao-declinada-lit.webp')],
      [require('@/assets/moves/flexao-declinada-2.webp'), require('@/assets/moves/flexao-declinada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-declinada-first.webp'), require('@/assets/moves/flexao-declinada-first-lit.webp')],
    still: [require('@/assets/moves/flexao-declinada-still.webp'), require('@/assets/moves/flexao-declinada-still-lit.webp')],
  }),
  'flexao-de-joelhos': () => ({
    sheets: [
      [require('@/assets/moves/flexao-de-joelhos.webp'), require('@/assets/moves/flexao-de-joelhos-lit.webp')],
      [require('@/assets/moves/flexao-de-joelhos-2.webp'), require('@/assets/moves/flexao-de-joelhos-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-de-joelhos-first.webp'), require('@/assets/moves/flexao-de-joelhos-first-lit.webp')],
    still: [require('@/assets/moves/flexao-de-joelhos-still.webp'), require('@/assets/moves/flexao-de-joelhos-still-lit.webp')],
  }),
  'flexao-fechada': () => ({
    sheets: [
      [require('@/assets/moves/flexao-fechada.webp'), require('@/assets/moves/flexao-fechada-lit.webp')],
      [require('@/assets/moves/flexao-fechada-2.webp'), require('@/assets/moves/flexao-fechada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-fechada-first.webp'), require('@/assets/moves/flexao-fechada-first-lit.webp')],
    still: [require('@/assets/moves/flexao-fechada-still.webp'), require('@/assets/moves/flexao-fechada-still-lit.webp')],
  }),
  'flexao-diamante': () => ({
    sheets: [
      [require('@/assets/moves/flexao-diamante.webp'), require('@/assets/moves/flexao-diamante-lit.webp')],
      [require('@/assets/moves/flexao-diamante-2.webp'), require('@/assets/moves/flexao-diamante-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-diamante-first.webp'), require('@/assets/moves/flexao-diamante-first-lit.webp')],
    still: [require('@/assets/moves/flexao-diamante-still.webp'), require('@/assets/moves/flexao-diamante-still-lit.webp')],
  }),
  'flexao-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/flexao-com-carga.webp'), require('@/assets/moves/flexao-com-carga-lit.webp')],
      [require('@/assets/moves/flexao-com-carga-2.webp'), require('@/assets/moves/flexao-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-com-carga-first.webp'), require('@/assets/moves/flexao-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/flexao-com-carga-still.webp'), require('@/assets/moves/flexao-com-carga-still-lit.webp')],
  }),
  'flexao-com-palma': () => ({
    sheets: [
      [require('@/assets/moves/flexao-com-palma.webp'), require('@/assets/moves/flexao-com-palma-lit.webp')],
      [require('@/assets/moves/flexao-com-palma-2.webp'), require('@/assets/moves/flexao-com-palma-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-com-palma-first.webp'), require('@/assets/moves/flexao-com-palma-first-lit.webp')],
    still: [require('@/assets/moves/flexao-com-palma-still.webp'), require('@/assets/moves/flexao-com-palma-still-lit.webp')],
  }),
  'flexao-de-um-braco': () => ({
    sheets: [
      [require('@/assets/moves/flexao-de-um-braco.webp'), require('@/assets/moves/flexao-de-um-braco-lit.webp')],
      [require('@/assets/moves/flexao-de-um-braco-2.webp'), require('@/assets/moves/flexao-de-um-braco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-de-um-braco-first.webp'), require('@/assets/moves/flexao-de-um-braco-first-lit.webp')],
    still: [require('@/assets/moves/flexao-de-um-braco-still.webp'), require('@/assets/moves/flexao-de-um-braco-still-lit.webp')],
  }),
  'flexao-nas-argolas': () => ({
    sheets: [
      [require('@/assets/moves/flexao-nas-argolas.webp'), require('@/assets/moves/flexao-nas-argolas-lit.webp')],
      [require('@/assets/moves/flexao-nas-argolas-2.webp'), require('@/assets/moves/flexao-nas-argolas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-nas-argolas-first.webp'), require('@/assets/moves/flexao-nas-argolas-first-lit.webp')],
    still: [require('@/assets/moves/flexao-nas-argolas-still.webp'), require('@/assets/moves/flexao-nas-argolas-still-lit.webp')],
  }),
  'flexao-homem-aranha': () => ({
    sheets: [
      [require('@/assets/moves/flexao-homem-aranha.webp'), require('@/assets/moves/flexao-homem-aranha-lit.webp')],
      [require('@/assets/moves/flexao-homem-aranha-2.webp'), require('@/assets/moves/flexao-homem-aranha-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-homem-aranha-first.webp'), require('@/assets/moves/flexao-homem-aranha-first-lit.webp')],
    still: [require('@/assets/moves/flexao-homem-aranha-still.webp'), require('@/assets/moves/flexao-homem-aranha-still-lit.webp')],
    down: true,
  }),
  'desenvolvimento': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento.webp'), require('@/assets/moves/desenvolvimento-lit.webp')],
      [require('@/assets/moves/desenvolvimento-2.webp'), require('@/assets/moves/desenvolvimento-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-first.webp'), require('@/assets/moves/desenvolvimento-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-still.webp'), require('@/assets/moves/desenvolvimento-still-lit.webp')],
  }),
  'desenvolvimento-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-com-halteres.webp'), require('@/assets/moves/desenvolvimento-com-halteres-lit.webp')],
      [require('@/assets/moves/desenvolvimento-com-halteres-2.webp'), require('@/assets/moves/desenvolvimento-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-com-halteres-first.webp'), require('@/assets/moves/desenvolvimento-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-com-halteres-still.webp'), require('@/assets/moves/desenvolvimento-com-halteres-still-lit.webp')],
  }),
  'desenvolvimento-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-na-maquina.webp'), require('@/assets/moves/desenvolvimento-na-maquina-lit.webp')],
      [require('@/assets/moves/desenvolvimento-na-maquina-2.webp'), require('@/assets/moves/desenvolvimento-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-na-maquina-first.webp'), require('@/assets/moves/desenvolvimento-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-na-maquina-still.webp'), require('@/assets/moves/desenvolvimento-na-maquina-still-lit.webp')],
  }),
  'desenvolvimento-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-no-smith.webp'), require('@/assets/moves/desenvolvimento-no-smith-lit.webp')],
      [require('@/assets/moves/desenvolvimento-no-smith-2.webp'), require('@/assets/moves/desenvolvimento-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-no-smith-first.webp'), require('@/assets/moves/desenvolvimento-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-no-smith-still.webp'), require('@/assets/moves/desenvolvimento-no-smith-still-lit.webp')],
  }),
  'elevacao-lateral': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-lateral.webp'), require('@/assets/moves/elevacao-lateral-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-2.webp'), require('@/assets/moves/elevacao-lateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-first.webp'), require('@/assets/moves/elevacao-lateral-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-still.webp'), require('@/assets/moves/elevacao-lateral-still-lit.webp')],
  }),
  'elevacao-lateral-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-lateral-na-polia.webp'), require('@/assets/moves/elevacao-lateral-na-polia-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-na-polia-2.webp'), require('@/assets/moves/elevacao-lateral-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-na-polia-first.webp'), require('@/assets/moves/elevacao-lateral-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-na-polia-still.webp'), require('@/assets/moves/elevacao-lateral-na-polia-still-lit.webp')],
  }),
  'elevacao-lateral-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-lateral-com-elastico.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-com-elastico-2.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-com-elastico-first.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-com-elastico-still.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-still-lit.webp')],
  }),
  'elevacao-frontal': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-frontal.webp'), require('@/assets/moves/elevacao-frontal-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-2.webp'), require('@/assets/moves/elevacao-frontal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-first.webp'), require('@/assets/moves/elevacao-frontal-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-still.webp'), require('@/assets/moves/elevacao-frontal-still-lit.webp')],
  }),
  'elevacao-frontal-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-frontal-na-polia.webp'), require('@/assets/moves/elevacao-frontal-na-polia-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-na-polia-2.webp'), require('@/assets/moves/elevacao-frontal-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-na-polia-first.webp'), require('@/assets/moves/elevacao-frontal-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-na-polia-still.webp'), require('@/assets/moves/elevacao-frontal-na-polia-still-lit.webp')],
  }),
  'face-pull': () => ({
    sheets: [
      [require('@/assets/moves/face-pull.webp'), require('@/assets/moves/face-pull-lit.webp')],
      [require('@/assets/moves/face-pull-2.webp'), require('@/assets/moves/face-pull-2-lit.webp')],
    ],
    first: [require('@/assets/moves/face-pull-first.webp'), require('@/assets/moves/face-pull-first-lit.webp')],
    still: [require('@/assets/moves/face-pull-still.webp'), require('@/assets/moves/face-pull-still-lit.webp')],
  }),
  'crucifixo-invertido': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-invertido.webp'), require('@/assets/moves/crucifixo-invertido-lit.webp')],
      [require('@/assets/moves/crucifixo-invertido-2.webp'), require('@/assets/moves/crucifixo-invertido-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-invertido-first.webp'), require('@/assets/moves/crucifixo-invertido-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-invertido-still.webp'), require('@/assets/moves/crucifixo-invertido-still-lit.webp')],
  }),
  'remada-alta': () => ({
    sheets: [
      [require('@/assets/moves/remada-alta.webp'), require('@/assets/moves/remada-alta-lit.webp')],
      [require('@/assets/moves/remada-alta-2.webp'), require('@/assets/moves/remada-alta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-alta-first.webp'), require('@/assets/moves/remada-alta-first-lit.webp')],
    still: [require('@/assets/moves/remada-alta-still.webp'), require('@/assets/moves/remada-alta-still-lit.webp')],
  }),
  'encolhimento': () => ({
    sheets: [
      [require('@/assets/moves/encolhimento.webp'), require('@/assets/moves/encolhimento-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-first.webp'), require('@/assets/moves/encolhimento-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-still.webp'), require('@/assets/moves/encolhimento-still-lit.webp')],
  }),
  'encolhimento-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/encolhimento-com-barra.webp'), require('@/assets/moves/encolhimento-com-barra-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-com-barra-first.webp'), require('@/assets/moves/encolhimento-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-com-barra-still.webp'), require('@/assets/moves/encolhimento-com-barra-still-lit.webp')],
  }),
  'puxada-na-frente': () => ({
    sheets: [
      [require('@/assets/moves/puxada-na-frente.webp'), require('@/assets/moves/puxada-na-frente-lit.webp')],
      [require('@/assets/moves/puxada-na-frente-2.webp'), require('@/assets/moves/puxada-na-frente-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-na-frente-first.webp'), require('@/assets/moves/puxada-na-frente-first-lit.webp')],
    still: [require('@/assets/moves/puxada-na-frente-still.webp'), require('@/assets/moves/puxada-na-frente-still-lit.webp')],
  }),
  'pulldown-com-braco-reto': () => ({
    sheets: [
      [require('@/assets/moves/pulldown-com-braco-reto.webp'), require('@/assets/moves/pulldown-com-braco-reto-lit.webp')],
      [require('@/assets/moves/pulldown-com-braco-reto-2.webp'), require('@/assets/moves/pulldown-com-braco-reto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pulldown-com-braco-reto-first.webp'), require('@/assets/moves/pulldown-com-braco-reto-first-lit.webp')],
    still: [require('@/assets/moves/pulldown-com-braco-reto-still.webp'), require('@/assets/moves/pulldown-com-braco-reto-still-lit.webp')],
  }),
  'barra-fixa': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa.webp'), require('@/assets/moves/barra-fixa-lit.webp')],
      [require('@/assets/moves/barra-fixa-2.webp'), require('@/assets/moves/barra-fixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-first.webp'), require('@/assets/moves/barra-fixa-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-still.webp'), require('@/assets/moves/barra-fixa-still-lit.webp')],
  }),
  'remada-curvada': () => ({
    sheets: [
      [require('@/assets/moves/remada-curvada.webp'), require('@/assets/moves/remada-curvada-lit.webp')],
      [require('@/assets/moves/remada-curvada-2.webp'), require('@/assets/moves/remada-curvada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-curvada-first.webp'), require('@/assets/moves/remada-curvada-first-lit.webp')],
    still: [require('@/assets/moves/remada-curvada-still.webp'), require('@/assets/moves/remada-curvada-still-lit.webp')],
  }),
  'remada-baixa': () => ({
    sheets: [
      [require('@/assets/moves/remada-baixa.webp'), require('@/assets/moves/remada-baixa-lit.webp')],
      [require('@/assets/moves/remada-baixa-2.webp'), require('@/assets/moves/remada-baixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-baixa-first.webp'), require('@/assets/moves/remada-baixa-first-lit.webp')],
    still: [require('@/assets/moves/remada-baixa-still.webp'), require('@/assets/moves/remada-baixa-still-lit.webp')],
  }),
  'remada-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/remada-unilateral.webp'), require('@/assets/moves/remada-unilateral-lit.webp')],
      [require('@/assets/moves/remada-unilateral-2.webp'), require('@/assets/moves/remada-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-unilateral-first.webp'), require('@/assets/moves/remada-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/remada-unilateral-still.webp'), require('@/assets/moves/remada-unilateral-still-lit.webp')],
  }),
  'remada-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/remada-na-maquina.webp'), require('@/assets/moves/remada-na-maquina-lit.webp')],
      [require('@/assets/moves/remada-na-maquina-2.webp'), require('@/assets/moves/remada-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-na-maquina-first.webp'), require('@/assets/moves/remada-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/remada-na-maquina-still.webp'), require('@/assets/moves/remada-na-maquina-still-lit.webp')],
  }),
  'remada-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/remada-com-kettlebell.webp'), require('@/assets/moves/remada-com-kettlebell-lit.webp')],
      [require('@/assets/moves/remada-com-kettlebell-2.webp'), require('@/assets/moves/remada-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-com-kettlebell-first.webp'), require('@/assets/moves/remada-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/remada-com-kettlebell-still.webp'), require('@/assets/moves/remada-com-kettlebell-still-lit.webp')],
  }),
  'remada-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/remada-com-elastico.webp'), require('@/assets/moves/remada-com-elastico-lit.webp')],
      [require('@/assets/moves/remada-com-elastico-2.webp'), require('@/assets/moves/remada-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-com-elastico-first.webp'), require('@/assets/moves/remada-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/remada-com-elastico-still.webp'), require('@/assets/moves/remada-com-elastico-still-lit.webp')],
  }),
  'desenvolvimento-sentado': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-sentado.webp'), require('@/assets/moves/desenvolvimento-sentado-lit.webp')],
      [require('@/assets/moves/desenvolvimento-sentado-2.webp'), require('@/assets/moves/desenvolvimento-sentado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-sentado-first.webp'), require('@/assets/moves/desenvolvimento-sentado-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-sentado-still.webp'), require('@/assets/moves/desenvolvimento-sentado-still-lit.webp')],
  }),
  'desenvolvimento-sentado-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-sentado-com-halteres.webp'), require('@/assets/moves/desenvolvimento-sentado-com-halteres-lit.webp')],
      [require('@/assets/moves/desenvolvimento-sentado-com-halteres-2.webp'), require('@/assets/moves/desenvolvimento-sentado-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-sentado-com-halteres-first.webp'), require('@/assets/moves/desenvolvimento-sentado-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-sentado-com-halteres-still.webp'), require('@/assets/moves/desenvolvimento-sentado-com-halteres-still-lit.webp')],
  }),
  'desenvolvimento-arnold': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-arnold.webp'), require('@/assets/moves/desenvolvimento-arnold-lit.webp')],
      [require('@/assets/moves/desenvolvimento-arnold-2.webp'), require('@/assets/moves/desenvolvimento-arnold-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-arnold-first.webp'), require('@/assets/moves/desenvolvimento-arnold-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-arnold-still.webp'), require('@/assets/moves/desenvolvimento-arnold-still-lit.webp')],
  }),
  'desenvolvimento-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-com-kettlebell.webp'), require('@/assets/moves/desenvolvimento-com-kettlebell-lit.webp')],
      [require('@/assets/moves/desenvolvimento-com-kettlebell-2.webp'), require('@/assets/moves/desenvolvimento-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-com-kettlebell-first.webp'), require('@/assets/moves/desenvolvimento-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-com-kettlebell-still.webp'), require('@/assets/moves/desenvolvimento-com-kettlebell-still-lit.webp')],
  }),
  'desenvolvimento-na-landmine': () => ({
    sheets: [
      [require('@/assets/moves/desenvolvimento-na-landmine.webp'), require('@/assets/moves/desenvolvimento-na-landmine-lit.webp')],
      [require('@/assets/moves/desenvolvimento-na-landmine-2.webp'), require('@/assets/moves/desenvolvimento-na-landmine-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-na-landmine-first.webp'), require('@/assets/moves/desenvolvimento-na-landmine-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-na-landmine-still.webp'), require('@/assets/moves/desenvolvimento-na-landmine-still-lit.webp')],
  }),
  'push-press': () => ({
    sheets: [
      [require('@/assets/moves/push-press.webp'), require('@/assets/moves/push-press-lit.webp')],
      [require('@/assets/moves/push-press-2.webp'), require('@/assets/moves/push-press-2-lit.webp')],
    ],
    first: [require('@/assets/moves/push-press-first.webp'), require('@/assets/moves/push-press-first-lit.webp')],
    still: [require('@/assets/moves/push-press-still.webp'), require('@/assets/moves/push-press-still-lit.webp')],
  }),
  'elevacao-lateral-sentado': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-lateral-sentado.webp'), require('@/assets/moves/elevacao-lateral-sentado-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-sentado-2.webp'), require('@/assets/moves/elevacao-lateral-sentado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-sentado-first.webp'), require('@/assets/moves/elevacao-lateral-sentado-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-sentado-still.webp'), require('@/assets/moves/elevacao-lateral-sentado-still-lit.webp')],
  }),
  'elevacao-lateral-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-lateral-na-maquina.webp'), require('@/assets/moves/elevacao-lateral-na-maquina-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-na-maquina-2.webp'), require('@/assets/moves/elevacao-lateral-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-na-maquina-first.webp'), require('@/assets/moves/elevacao-lateral-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-na-maquina-still.webp'), require('@/assets/moves/elevacao-lateral-na-maquina-still-lit.webp')],
  }),
  'elevacao-frontal-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-frontal-com-barra.webp'), require('@/assets/moves/elevacao-frontal-com-barra-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-com-barra-2.webp'), require('@/assets/moves/elevacao-frontal-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-com-barra-first.webp'), require('@/assets/moves/elevacao-frontal-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-com-barra-still.webp'), require('@/assets/moves/elevacao-frontal-com-barra-still-lit.webp')],
  }),
  'elevacao-frontal-com-anilha': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-frontal-com-anilha.webp'), require('@/assets/moves/elevacao-frontal-com-anilha-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-com-anilha-2.webp'), require('@/assets/moves/elevacao-frontal-com-anilha-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-com-anilha-first.webp'), require('@/assets/moves/elevacao-frontal-com-anilha-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-com-anilha-still.webp'), require('@/assets/moves/elevacao-frontal-com-anilha-still-lit.webp')],
  }),
  'elevacao-frontal-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-frontal-com-elastico.webp'), require('@/assets/moves/elevacao-frontal-com-elastico-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-com-elastico-2.webp'), require('@/assets/moves/elevacao-frontal-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-com-elastico-first.webp'), require('@/assets/moves/elevacao-frontal-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-com-elastico-still.webp'), require('@/assets/moves/elevacao-frontal-com-elastico-still-lit.webp')],
  }),
  'elevacao-com-anilha-acima-da-cabeca': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca.webp'), require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-lit.webp')],
      [require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-2.webp'), require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-first.webp'), require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-still.webp'), require('@/assets/moves/elevacao-com-anilha-acima-da-cabeca-still-lit.webp')],
  }),
  'elevacao-em-y': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-em-y.webp'), require('@/assets/moves/elevacao-em-y-lit.webp')],
      [require('@/assets/moves/elevacao-em-y-2.webp'), require('@/assets/moves/elevacao-em-y-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-em-y-first.webp'), require('@/assets/moves/elevacao-em-y-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-em-y-still.webp'), require('@/assets/moves/elevacao-em-y-still-lit.webp')],
  }),
  'volta-ao-mundo': () => ({
    sheets: [
      [require('@/assets/moves/volta-ao-mundo.webp'), require('@/assets/moves/volta-ao-mundo-lit.webp')],
      [require('@/assets/moves/volta-ao-mundo-2.webp'), require('@/assets/moves/volta-ao-mundo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/volta-ao-mundo-first.webp'), require('@/assets/moves/volta-ao-mundo-first-lit.webp')],
    still: [require('@/assets/moves/volta-ao-mundo-still.webp'), require('@/assets/moves/volta-ao-mundo-still-lit.webp')],
  }),
  'crucifixo-invertido-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-invertido-com-halteres.webp'), require('@/assets/moves/crucifixo-invertido-com-halteres-lit.webp')],
      [require('@/assets/moves/crucifixo-invertido-com-halteres-2.webp'), require('@/assets/moves/crucifixo-invertido-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-invertido-com-halteres-first.webp'), require('@/assets/moves/crucifixo-invertido-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-invertido-com-halteres-still.webp'), require('@/assets/moves/crucifixo-invertido-com-halteres-still-lit.webp')],
  }),
  'crucifixo-invertido-no-banco': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-invertido-no-banco.webp'), require('@/assets/moves/crucifixo-invertido-no-banco-lit.webp')],
      [require('@/assets/moves/crucifixo-invertido-no-banco-2.webp'), require('@/assets/moves/crucifixo-invertido-no-banco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-invertido-no-banco-first.webp'), require('@/assets/moves/crucifixo-invertido-no-banco-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-invertido-no-banco-still.webp'), require('@/assets/moves/crucifixo-invertido-no-banco-still-lit.webp')],
  }),
  'crucifixo-invertido-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/crucifixo-invertido-na-polia.webp'), require('@/assets/moves/crucifixo-invertido-na-polia-lit.webp')],
      [require('@/assets/moves/crucifixo-invertido-na-polia-2.webp'), require('@/assets/moves/crucifixo-invertido-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-invertido-na-polia-first.webp'), require('@/assets/moves/crucifixo-invertido-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-invertido-na-polia-still.webp'), require('@/assets/moves/crucifixo-invertido-na-polia-still-lit.webp')],
  }),
  'abertura-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/abertura-com-elastico.webp'), require('@/assets/moves/abertura-com-elastico-lit.webp')],
      [require('@/assets/moves/abertura-com-elastico-2.webp'), require('@/assets/moves/abertura-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abertura-com-elastico-first.webp'), require('@/assets/moves/abertura-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/abertura-com-elastico-still.webp'), require('@/assets/moves/abertura-com-elastico-still-lit.webp')],
  }),
  'remada-alta-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/remada-alta-com-halteres.webp'), require('@/assets/moves/remada-alta-com-halteres-lit.webp')],
      [require('@/assets/moves/remada-alta-com-halteres-2.webp'), require('@/assets/moves/remada-alta-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-alta-com-halteres-first.webp'), require('@/assets/moves/remada-alta-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/remada-alta-com-halteres-still.webp'), require('@/assets/moves/remada-alta-com-halteres-still-lit.webp')],
  }),
  'remada-alta-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/remada-alta-na-polia.webp'), require('@/assets/moves/remada-alta-na-polia-lit.webp')],
      [require('@/assets/moves/remada-alta-na-polia-2.webp'), require('@/assets/moves/remada-alta-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-alta-na-polia-first.webp'), require('@/assets/moves/remada-alta-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/remada-alta-na-polia-still.webp'), require('@/assets/moves/remada-alta-na-polia-still-lit.webp')],
  }),
  'remada-alta-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/remada-alta-com-kettlebell.webp'), require('@/assets/moves/remada-alta-com-kettlebell-lit.webp')],
      [require('@/assets/moves/remada-alta-com-kettlebell-2.webp'), require('@/assets/moves/remada-alta-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-alta-com-kettlebell-first.webp'), require('@/assets/moves/remada-alta-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/remada-alta-com-kettlebell-still.webp'), require('@/assets/moves/remada-alta-com-kettlebell-still-lit.webp')],
  }),
  'rotacao-externa-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rotacao-externa-na-polia.webp'), require('@/assets/moves/rotacao-externa-na-polia-lit.webp')],
      [require('@/assets/moves/rotacao-externa-na-polia-2.webp'), require('@/assets/moves/rotacao-externa-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rotacao-externa-na-polia-first.webp'), require('@/assets/moves/rotacao-externa-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rotacao-externa-na-polia-still.webp'), require('@/assets/moves/rotacao-externa-na-polia-still-lit.webp')],
  }),
  'rotacao-interna-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rotacao-interna-na-polia.webp'), require('@/assets/moves/rotacao-interna-na-polia-lit.webp')],
      [require('@/assets/moves/rotacao-interna-na-polia-2.webp'), require('@/assets/moves/rotacao-interna-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rotacao-interna-na-polia-first.webp'), require('@/assets/moves/rotacao-interna-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rotacao-interna-na-polia-still.webp'), require('@/assets/moves/rotacao-interna-na-polia-still-lit.webp')],
  }),
  'flexao-pike': () => ({
    sheets: [
      [require('@/assets/moves/flexao-pike.webp'), require('@/assets/moves/flexao-pike-lit.webp')],
      [require('@/assets/moves/flexao-pike-2.webp'), require('@/assets/moves/flexao-pike-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-pike-first.webp'), require('@/assets/moves/flexao-pike-first-lit.webp')],
    still: [require('@/assets/moves/flexao-pike-still.webp'), require('@/assets/moves/flexao-pike-still-lit.webp')],
  }),
  'toque-no-ombro': () => ({
    sheets: [
      [require('@/assets/moves/toque-no-ombro.webp'), require('@/assets/moves/toque-no-ombro-lit.webp')],
      [require('@/assets/moves/toque-no-ombro-2.webp'), require('@/assets/moves/toque-no-ombro-2-lit.webp')],
    ],
    first: [require('@/assets/moves/toque-no-ombro-first.webp'), require('@/assets/moves/toque-no-ombro-first-lit.webp')],
    still: [require('@/assets/moves/toque-no-ombro-still.webp'), require('@/assets/moves/toque-no-ombro-still-lit.webp')],
  }),
  'parada-de-mao': () => ({
    sheets: [
      [require('@/assets/moves/parada-de-mao.webp'), require('@/assets/moves/parada-de-mao-lit.webp')],
    ],
    first: [require('@/assets/moves/parada-de-mao-first.webp'), require('@/assets/moves/parada-de-mao-first-lit.webp')],
    still: [require('@/assets/moves/parada-de-mao-still.webp'), require('@/assets/moves/parada-de-mao-still-lit.webp')],
  }),
  'encolhimento-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/encolhimento-na-polia.webp'), require('@/assets/moves/encolhimento-na-polia-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-na-polia-first.webp'), require('@/assets/moves/encolhimento-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-na-polia-still.webp'), require('@/assets/moves/encolhimento-na-polia-still-lit.webp')],
  }),
  'encolhimento-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/encolhimento-no-smith.webp'), require('@/assets/moves/encolhimento-no-smith-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-no-smith-first.webp'), require('@/assets/moves/encolhimento-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-no-smith-still.webp'), require('@/assets/moves/encolhimento-no-smith-still-lit.webp')],
  }),
  'encolhimento-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/encolhimento-na-maquina.webp'), require('@/assets/moves/encolhimento-na-maquina-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-na-maquina-first.webp'), require('@/assets/moves/encolhimento-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-na-maquina-still.webp'), require('@/assets/moves/encolhimento-na-maquina-still-lit.webp')],
  }),
  'puxada-fechada': () => ({
    sheets: [
      [require('@/assets/moves/puxada-fechada.webp'), require('@/assets/moves/puxada-fechada-lit.webp')],
      [require('@/assets/moves/puxada-fechada-2.webp'), require('@/assets/moves/puxada-fechada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-fechada-first.webp'), require('@/assets/moves/puxada-fechada-first-lit.webp')],
    still: [require('@/assets/moves/puxada-fechada-still.webp'), require('@/assets/moves/puxada-fechada-still-lit.webp')],
  }),
  'puxada-supinada': () => ({
    sheets: [
      [require('@/assets/moves/puxada-supinada.webp'), require('@/assets/moves/puxada-supinada-lit.webp')],
      [require('@/assets/moves/puxada-supinada-2.webp'), require('@/assets/moves/puxada-supinada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-supinada-first.webp'), require('@/assets/moves/puxada-supinada-first-lit.webp')],
    still: [require('@/assets/moves/puxada-supinada-still.webp'), require('@/assets/moves/puxada-supinada-still-lit.webp')],
  }),
  'puxada-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/puxada-unilateral.webp'), require('@/assets/moves/puxada-unilateral-lit.webp')],
      [require('@/assets/moves/puxada-unilateral-2.webp'), require('@/assets/moves/puxada-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-unilateral-first.webp'), require('@/assets/moves/puxada-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/puxada-unilateral-still.webp'), require('@/assets/moves/puxada-unilateral-still-lit.webp')],
  }),
  'puxada-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/puxada-na-maquina.webp'), require('@/assets/moves/puxada-na-maquina-lit.webp')],
      [require('@/assets/moves/puxada-na-maquina-2.webp'), require('@/assets/moves/puxada-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-na-maquina-first.webp'), require('@/assets/moves/puxada-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/puxada-na-maquina-still.webp'), require('@/assets/moves/puxada-na-maquina-still-lit.webp')],
  }),
  'puxada-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/puxada-com-elastico.webp'), require('@/assets/moves/puxada-com-elastico-lit.webp')],
      [require('@/assets/moves/puxada-com-elastico-2.webp'), require('@/assets/moves/puxada-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-com-elastico-first.webp'), require('@/assets/moves/puxada-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/puxada-com-elastico-still.webp'), require('@/assets/moves/puxada-com-elastico-still-lit.webp')],
  }),
  'pulldown-com-corda': () => ({
    sheets: [
      [require('@/assets/moves/pulldown-com-corda.webp'), require('@/assets/moves/pulldown-com-corda-lit.webp')],
      [require('@/assets/moves/pulldown-com-corda-2.webp'), require('@/assets/moves/pulldown-com-corda-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pulldown-com-corda-first.webp'), require('@/assets/moves/pulldown-com-corda-first-lit.webp')],
    still: [require('@/assets/moves/pulldown-com-corda-still.webp'), require('@/assets/moves/pulldown-com-corda-still-lit.webp')],
  }),
  'pullover-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/pullover-na-maquina.webp'), require('@/assets/moves/pullover-na-maquina-lit.webp')],
      [require('@/assets/moves/pullover-na-maquina-2.webp'), require('@/assets/moves/pullover-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pullover-na-maquina-first.webp'), require('@/assets/moves/pullover-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/pullover-na-maquina-still.webp'), require('@/assets/moves/pullover-na-maquina-still-lit.webp')],
  }),
  'barra-fixa-supinada': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-supinada.webp'), require('@/assets/moves/barra-fixa-supinada-lit.webp')],
      [require('@/assets/moves/barra-fixa-supinada-2.webp'), require('@/assets/moves/barra-fixa-supinada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-supinada-first.webp'), require('@/assets/moves/barra-fixa-supinada-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-supinada-still.webp'), require('@/assets/moves/barra-fixa-supinada-still-lit.webp')],
  }),
  'barra-fixa-aberta': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-aberta.webp'), require('@/assets/moves/barra-fixa-aberta-lit.webp')],
      [require('@/assets/moves/barra-fixa-aberta-2.webp'), require('@/assets/moves/barra-fixa-aberta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-aberta-first.webp'), require('@/assets/moves/barra-fixa-aberta-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-aberta-still.webp'), require('@/assets/moves/barra-fixa-aberta-still-lit.webp')],
  }),
  'barra-fixa-neutra': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-neutra.webp'), require('@/assets/moves/barra-fixa-neutra-lit.webp')],
      [require('@/assets/moves/barra-fixa-neutra-2.webp'), require('@/assets/moves/barra-fixa-neutra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-neutra-first.webp'), require('@/assets/moves/barra-fixa-neutra-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-neutra-still.webp'), require('@/assets/moves/barra-fixa-neutra-still-lit.webp')],
  }),
  'barra-fixa-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-com-carga.webp'), require('@/assets/moves/barra-fixa-com-carga-lit.webp')],
      [require('@/assets/moves/barra-fixa-com-carga-2.webp'), require('@/assets/moves/barra-fixa-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-com-carga-first.webp'), require('@/assets/moves/barra-fixa-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-com-carga-still.webp'), require('@/assets/moves/barra-fixa-com-carga-still-lit.webp')],
  }),
  'barra-fixa-assistida': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-assistida.webp'), require('@/assets/moves/barra-fixa-assistida-lit.webp')],
      [require('@/assets/moves/barra-fixa-assistida-2.webp'), require('@/assets/moves/barra-fixa-assistida-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-assistida-first.webp'), require('@/assets/moves/barra-fixa-assistida-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-assistida-still.webp'), require('@/assets/moves/barra-fixa-assistida-still-lit.webp')],
  }),
  'barra-fixa-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-com-elastico.webp'), require('@/assets/moves/barra-fixa-com-elastico-lit.webp')],
      [require('@/assets/moves/barra-fixa-com-elastico-2.webp'), require('@/assets/moves/barra-fixa-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-com-elastico-first.webp'), require('@/assets/moves/barra-fixa-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-com-elastico-still.webp'), require('@/assets/moves/barra-fixa-com-elastico-still-lit.webp')],
  }),
  'barra-fixa-nas-argolas': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-nas-argolas.webp'), require('@/assets/moves/barra-fixa-nas-argolas-lit.webp')],
      [require('@/assets/moves/barra-fixa-nas-argolas-2.webp'), require('@/assets/moves/barra-fixa-nas-argolas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-nas-argolas-first.webp'), require('@/assets/moves/barra-fixa-nas-argolas-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-nas-argolas-still.webp'), require('@/assets/moves/barra-fixa-nas-argolas-still-lit.webp')],
  }),
  'barra-fixa-negativa': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa.webp'), require('@/assets/moves/barra-fixa-lit.webp')],
      [require('@/assets/moves/barra-fixa-2.webp'), require('@/assets/moves/barra-fixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-first.webp'), require('@/assets/moves/barra-fixa-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-still.webp'), require('@/assets/moves/barra-fixa-still-lit.webp')],
  }),
  'barra-fixa-escapular': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-escapular.webp'), require('@/assets/moves/barra-fixa-escapular-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-escapular-first.webp'), require('@/assets/moves/barra-fixa-escapular-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-escapular-still.webp'), require('@/assets/moves/barra-fixa-escapular-still-lit.webp')],
  }),
  'front-lever': () => ({
    sheets: [
      [require('@/assets/moves/front-lever.webp'), require('@/assets/moves/front-lever-lit.webp')],
      [require('@/assets/moves/front-lever-2.webp'), require('@/assets/moves/front-lever-2-lit.webp')],
    ],
    first: [require('@/assets/moves/front-lever-first.webp'), require('@/assets/moves/front-lever-first-lit.webp')],
    still: [require('@/assets/moves/front-lever-still.webp'), require('@/assets/moves/front-lever-still-lit.webp')],
  }),
  'remada-invertida': () => ({
    sheets: [
      [require('@/assets/moves/remada-invertida.webp'), require('@/assets/moves/remada-invertida-lit.webp')],
      [require('@/assets/moves/remada-invertida-2.webp'), require('@/assets/moves/remada-invertida-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-invertida-first.webp'), require('@/assets/moves/remada-invertida-first-lit.webp')],
    still: [require('@/assets/moves/remada-invertida-still.webp'), require('@/assets/moves/remada-invertida-still-lit.webp')],
  }),
  'remada-curvada-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/remada-curvada-com-halteres.webp'), require('@/assets/moves/remada-curvada-com-halteres-lit.webp')],
      [require('@/assets/moves/remada-curvada-com-halteres-2.webp'), require('@/assets/moves/remada-curvada-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-curvada-com-halteres-first.webp'), require('@/assets/moves/remada-curvada-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/remada-curvada-com-halteres-still.webp'), require('@/assets/moves/remada-curvada-com-halteres-still-lit.webp')],
  }),
  'remada-curvada-supinada': () => ({
    sheets: [
      [require('@/assets/moves/remada-curvada-supinada.webp'), require('@/assets/moves/remada-curvada-supinada-lit.webp')],
      [require('@/assets/moves/remada-curvada-supinada-2.webp'), require('@/assets/moves/remada-curvada-supinada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-curvada-supinada-first.webp'), require('@/assets/moves/remada-curvada-supinada-first-lit.webp')],
    still: [require('@/assets/moves/remada-curvada-supinada-still.webp'), require('@/assets/moves/remada-curvada-supinada-still-lit.webp')],
  }),
  'remada-pendlay': () => ({
    sheets: [
      [require('@/assets/moves/remada-pendlay.webp'), require('@/assets/moves/remada-pendlay-lit.webp')],
      [require('@/assets/moves/remada-pendlay-2.webp'), require('@/assets/moves/remada-pendlay-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-pendlay-first.webp'), require('@/assets/moves/remada-pendlay-first-lit.webp')],
    still: [require('@/assets/moves/remada-pendlay-still.webp'), require('@/assets/moves/remada-pendlay-still-lit.webp')],
  }),
  'remada-cavalinho': () => ({
    sheets: [
      [require('@/assets/moves/remada-cavalinho.webp'), require('@/assets/moves/remada-cavalinho-lit.webp')],
      [require('@/assets/moves/remada-cavalinho-2.webp'), require('@/assets/moves/remada-cavalinho-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-cavalinho-first.webp'), require('@/assets/moves/remada-cavalinho-first-lit.webp')],
    still: [require('@/assets/moves/remada-cavalinho-still.webp'), require('@/assets/moves/remada-cavalinho-still-lit.webp')],
  }),
  'remada-meadows': () => ({
    sheets: [
      [require('@/assets/moves/remada-meadows.webp'), require('@/assets/moves/remada-meadows-lit.webp')],
      [require('@/assets/moves/remada-meadows-2.webp'), require('@/assets/moves/remada-meadows-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-meadows-first.webp'), require('@/assets/moves/remada-meadows-first-lit.webp')],
    still: [require('@/assets/moves/remada-meadows-still.webp'), require('@/assets/moves/remada-meadows-still-lit.webp')],
  }),
  'remada-com-apoio-no-banco': () => ({
    sheets: [
      [require('@/assets/moves/remada-com-apoio-no-banco.webp'), require('@/assets/moves/remada-com-apoio-no-banco-lit.webp')],
      [require('@/assets/moves/remada-com-apoio-no-banco-2.webp'), require('@/assets/moves/remada-com-apoio-no-banco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-com-apoio-no-banco-first.webp'), require('@/assets/moves/remada-com-apoio-no-banco-first-lit.webp')],
    still: [require('@/assets/moves/remada-com-apoio-no-banco-still.webp'), require('@/assets/moves/remada-com-apoio-no-banco-still-lit.webp')],
  }),
  'remada-baixa-aberta': () => ({
    sheets: [
      [require('@/assets/moves/remada-baixa-aberta.webp'), require('@/assets/moves/remada-baixa-aberta-lit.webp')],
      [require('@/assets/moves/remada-baixa-aberta-2.webp'), require('@/assets/moves/remada-baixa-aberta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-baixa-aberta-first.webp'), require('@/assets/moves/remada-baixa-aberta-first-lit.webp')],
    still: [require('@/assets/moves/remada-baixa-aberta-still.webp'), require('@/assets/moves/remada-baixa-aberta-still-lit.webp')],
  }),
  'remada-unilateral-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/remada-unilateral-na-polia.webp'), require('@/assets/moves/remada-unilateral-na-polia-lit.webp')],
      [require('@/assets/moves/remada-unilateral-na-polia-2.webp'), require('@/assets/moves/remada-unilateral-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-unilateral-na-polia-first.webp'), require('@/assets/moves/remada-unilateral-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/remada-unilateral-na-polia-still.webp'), require('@/assets/moves/remada-unilateral-na-polia-still-lit.webp')],
  }),
  'remada-articulada': () => ({
    sheets: [
      [require('@/assets/moves/remada-articulada.webp'), require('@/assets/moves/remada-articulada-lit.webp')],
      [require('@/assets/moves/remada-articulada-2.webp'), require('@/assets/moves/remada-articulada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-articulada-first.webp'), require('@/assets/moves/remada-articulada-first-lit.webp')],
    still: [require('@/assets/moves/remada-articulada-still.webp'), require('@/assets/moves/remada-articulada-still-lit.webp')],
  }),
  'remada-articulada-alta': () => ({
    sheets: [
      [require('@/assets/moves/remada-articulada-alta.webp'), require('@/assets/moves/remada-articulada-alta-lit.webp')],
      [require('@/assets/moves/remada-articulada-alta-2.webp'), require('@/assets/moves/remada-articulada-alta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-articulada-alta-first.webp'), require('@/assets/moves/remada-articulada-alta-first-lit.webp')],
    still: [require('@/assets/moves/remada-articulada-alta-still.webp'), require('@/assets/moves/remada-articulada-alta-still-lit.webp')],
  }),
  'remada-articulada-baixa': () => ({
    sheets: [
      [require('@/assets/moves/remada-articulada-baixa.webp'), require('@/assets/moves/remada-articulada-baixa-lit.webp')],
      [require('@/assets/moves/remada-articulada-baixa-2.webp'), require('@/assets/moves/remada-articulada-baixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-articulada-baixa-first.webp'), require('@/assets/moves/remada-articulada-baixa-first-lit.webp')],
    still: [require('@/assets/moves/remada-articulada-baixa-still.webp'), require('@/assets/moves/remada-articulada-baixa-still-lit.webp')],
  }),
  'remada-renegada': () => ({
    sheets: [
      [require('@/assets/moves/remada-renegada.webp'), require('@/assets/moves/remada-renegada-lit.webp')],
      [require('@/assets/moves/remada-renegada-2.webp'), require('@/assets/moves/remada-renegada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-renegada-first.webp'), require('@/assets/moves/remada-renegada-first-lit.webp')],
    still: [require('@/assets/moves/remada-renegada-still.webp'), require('@/assets/moves/remada-renegada-still-lit.webp')],
  }),
  'remada-gorila': () => ({
    sheets: [
      [require('@/assets/moves/remada-gorila.webp'), require('@/assets/moves/remada-gorila-lit.webp')],
      [require('@/assets/moves/remada-gorila-2.webp'), require('@/assets/moves/remada-gorila-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-gorila-first.webp'), require('@/assets/moves/remada-gorila-first-lit.webp')],
    still: [require('@/assets/moves/remada-gorila-still.webp'), require('@/assets/moves/remada-gorila-still-lit.webp')],
  }),
  'remada-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/remada-na-fita.webp'), require('@/assets/moves/remada-na-fita-lit.webp')],
      [require('@/assets/moves/remada-na-fita-2.webp'), require('@/assets/moves/remada-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-na-fita-first.webp'), require('@/assets/moves/remada-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/remada-na-fita-still.webp'), require('@/assets/moves/remada-na-fita-still-lit.webp')],
  }),
  'agachamento-com-remada-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-remada-na-polia.webp'), require('@/assets/moves/agachamento-com-remada-na-polia-lit.webp')],
      [require('@/assets/moves/agachamento-com-remada-na-polia-2.webp'), require('@/assets/moves/agachamento-com-remada-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-remada-na-polia-first.webp'), require('@/assets/moves/agachamento-com-remada-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-remada-na-polia-still.webp'), require('@/assets/moves/agachamento-com-remada-na-polia-still-lit.webp')],
  }),
  'rosca-direta': () => ({
    sheets: [
      [require('@/assets/moves/rosca-direta.webp'), require('@/assets/moves/rosca-direta-lit.webp')],
      [require('@/assets/moves/rosca-direta-2.webp'), require('@/assets/moves/rosca-direta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-direta-first.webp'), require('@/assets/moves/rosca-direta-first-lit.webp')],
    still: [require('@/assets/moves/rosca-direta-still.webp'), require('@/assets/moves/rosca-direta-still-lit.webp')],
  }),
  'rosca-alternada': () => ({
    sheets: [
      [require('@/assets/moves/rosca-alternada.webp'), require('@/assets/moves/rosca-alternada-lit.webp')],
      [require('@/assets/moves/rosca-alternada-2.webp'), require('@/assets/moves/rosca-alternada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-alternada-first.webp'), require('@/assets/moves/rosca-alternada-first-lit.webp')],
    still: [require('@/assets/moves/rosca-alternada-still.webp'), require('@/assets/moves/rosca-alternada-still-lit.webp')],
  }),
  'rosca-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rosca-na-polia.webp'), require('@/assets/moves/rosca-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-na-polia-2.webp'), require('@/assets/moves/rosca-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-na-polia-first.webp'), require('@/assets/moves/rosca-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-na-polia-still.webp'), require('@/assets/moves/rosca-na-polia-still-lit.webp')],
  }),
  'rosca-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/rosca-com-elastico.webp'), require('@/assets/moves/rosca-com-elastico-lit.webp')],
      [require('@/assets/moves/rosca-com-elastico-2.webp'), require('@/assets/moves/rosca-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-com-elastico-first.webp'), require('@/assets/moves/rosca-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/rosca-com-elastico-still.webp'), require('@/assets/moves/rosca-com-elastico-still-lit.webp')],
  }),
  'rosca-martelo': () => ({
    sheets: [
      [require('@/assets/moves/rosca-martelo.webp'), require('@/assets/moves/rosca-martelo-lit.webp')],
      [require('@/assets/moves/rosca-martelo-2.webp'), require('@/assets/moves/rosca-martelo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-first.webp'), require('@/assets/moves/rosca-martelo-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-still.webp'), require('@/assets/moves/rosca-martelo-still-lit.webp')],
  }),
  'rosca-martelo-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rosca-martelo-na-polia.webp'), require('@/assets/moves/rosca-martelo-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-martelo-na-polia-2.webp'), require('@/assets/moves/rosca-martelo-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-na-polia-first.webp'), require('@/assets/moves/rosca-martelo-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-na-polia-still.webp'), require('@/assets/moves/rosca-martelo-na-polia-still-lit.webp')],
  }),
  'rosca-scott': () => ({
    sheets: [
      [require('@/assets/moves/rosca-scott.webp'), require('@/assets/moves/rosca-scott-lit.webp')],
      [require('@/assets/moves/rosca-scott-2.webp'), require('@/assets/moves/rosca-scott-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-first.webp'), require('@/assets/moves/rosca-scott-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-still.webp'), require('@/assets/moves/rosca-scott-still-lit.webp')],
  }),
  'rosca-scott-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/rosca-scott-com-halter.webp'), require('@/assets/moves/rosca-scott-com-halter-lit.webp')],
      [require('@/assets/moves/rosca-scott-com-halter-2.webp'), require('@/assets/moves/rosca-scott-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-com-halter-first.webp'), require('@/assets/moves/rosca-scott-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-com-halter-still.webp'), require('@/assets/moves/rosca-scott-com-halter-still-lit.webp')],
  }),
  'rosca-scott-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/rosca-scott-na-maquina.webp'), require('@/assets/moves/rosca-scott-na-maquina-lit.webp')],
      [require('@/assets/moves/rosca-scott-na-maquina-2.webp'), require('@/assets/moves/rosca-scott-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-na-maquina-first.webp'), require('@/assets/moves/rosca-scott-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-na-maquina-still.webp'), require('@/assets/moves/rosca-scott-na-maquina-still-lit.webp')],
  }),
  'rosca-inversa': () => ({
    sheets: [
      [require('@/assets/moves/rosca-inversa.webp'), require('@/assets/moves/rosca-inversa-lit.webp')],
      [require('@/assets/moves/rosca-inversa-2.webp'), require('@/assets/moves/rosca-inversa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inversa-first.webp'), require('@/assets/moves/rosca-inversa-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inversa-still.webp'), require('@/assets/moves/rosca-inversa-still-lit.webp')],
  }),
  'rosca-inversa-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rosca-inversa-na-polia.webp'), require('@/assets/moves/rosca-inversa-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-inversa-na-polia-2.webp'), require('@/assets/moves/rosca-inversa-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inversa-na-polia-first.webp'), require('@/assets/moves/rosca-inversa-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inversa-na-polia-still.webp'), require('@/assets/moves/rosca-inversa-na-polia-still-lit.webp')],
  }),
  'rosca-direta-com-barra-w': () => ({
    sheets: [
      [require('@/assets/moves/rosca-direta-com-barra-w.webp'), require('@/assets/moves/rosca-direta-com-barra-w-lit.webp')],
      [require('@/assets/moves/rosca-direta-com-barra-w-2.webp'), require('@/assets/moves/rosca-direta-com-barra-w-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-direta-com-barra-w-first.webp'), require('@/assets/moves/rosca-direta-com-barra-w-first-lit.webp')],
    still: [require('@/assets/moves/rosca-direta-com-barra-w-still.webp'), require('@/assets/moves/rosca-direta-com-barra-w-still-lit.webp')],
  }),
  'rosca-21': () => ({
    sheets: [
      [require('@/assets/moves/rosca-direta-com-barra-w.webp'), require('@/assets/moves/rosca-direta-com-barra-w-lit.webp')],
      [require('@/assets/moves/rosca-direta-com-barra-w-2.webp'), require('@/assets/moves/rosca-direta-com-barra-w-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-direta-com-barra-w-first.webp'), require('@/assets/moves/rosca-direta-com-barra-w-first-lit.webp')],
    still: [require('@/assets/moves/rosca-direta-com-barra-w-still.webp'), require('@/assets/moves/rosca-direta-com-barra-w-still-lit.webp')],
  }),
  'rosca-simultanea-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/rosca-simultanea-com-halteres.webp'), require('@/assets/moves/rosca-simultanea-com-halteres-lit.webp')],
      [require('@/assets/moves/rosca-simultanea-com-halteres-2.webp'), require('@/assets/moves/rosca-simultanea-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-simultanea-com-halteres-first.webp'), require('@/assets/moves/rosca-simultanea-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/rosca-simultanea-com-halteres-still.webp'), require('@/assets/moves/rosca-simultanea-com-halteres-still-lit.webp')],
  }),
  'rosca-concentrada': () => ({
    sheets: [
      [require('@/assets/moves/rosca-concentrada.webp'), require('@/assets/moves/rosca-concentrada-lit.webp')],
      [require('@/assets/moves/rosca-concentrada-2.webp'), require('@/assets/moves/rosca-concentrada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-concentrada-first.webp'), require('@/assets/moves/rosca-concentrada-first-lit.webp')],
    still: [require('@/assets/moves/rosca-concentrada-still.webp'), require('@/assets/moves/rosca-concentrada-still-lit.webp')],
  }),
  'rosca-inclinada-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/rosca-inclinada-com-halteres.webp'), require('@/assets/moves/rosca-inclinada-com-halteres-lit.webp')],
      [require('@/assets/moves/rosca-inclinada-com-halteres-2.webp'), require('@/assets/moves/rosca-inclinada-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inclinada-com-halteres-first.webp'), require('@/assets/moves/rosca-inclinada-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inclinada-com-halteres-still.webp'), require('@/assets/moves/rosca-inclinada-com-halteres-still-lit.webp')],
  }),
  'rosca-spider': () => ({
    sheets: [
      [require('@/assets/moves/rosca-spider.webp'), require('@/assets/moves/rosca-spider-lit.webp')],
      [require('@/assets/moves/rosca-spider-2.webp'), require('@/assets/moves/rosca-spider-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-spider-first.webp'), require('@/assets/moves/rosca-spider-first-lit.webp')],
    still: [require('@/assets/moves/rosca-spider-still.webp'), require('@/assets/moves/rosca-spider-still-lit.webp')],
  }),
  'rosca-spider-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/rosca-spider-com-halteres.webp'), require('@/assets/moves/rosca-spider-com-halteres-lit.webp')],
      [require('@/assets/moves/rosca-spider-com-halteres-2.webp'), require('@/assets/moves/rosca-spider-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-spider-com-halteres-first.webp'), require('@/assets/moves/rosca-spider-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/rosca-spider-com-halteres-still.webp'), require('@/assets/moves/rosca-spider-com-halteres-still-lit.webp')],
  }),
  'rosca-arrastada': () => ({
    sheets: [
      [require('@/assets/moves/rosca-arrastada.webp'), require('@/assets/moves/rosca-arrastada-lit.webp')],
      [require('@/assets/moves/rosca-arrastada-2.webp'), require('@/assets/moves/rosca-arrastada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-arrastada-first.webp'), require('@/assets/moves/rosca-arrastada-first-lit.webp')],
    still: [require('@/assets/moves/rosca-arrastada-still.webp'), require('@/assets/moves/rosca-arrastada-still-lit.webp')],
  }),
  'rosca-zottman': () => ({
    sheets: [
      [require('@/assets/moves/rosca-zottman.webp'), require('@/assets/moves/rosca-zottman-lit.webp')],
      [require('@/assets/moves/rosca-zottman-2.webp'), require('@/assets/moves/rosca-zottman-2-lit.webp')],
      [require('@/assets/moves/rosca-zottman-3.webp'), require('@/assets/moves/rosca-zottman-3-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-zottman-first.webp'), require('@/assets/moves/rosca-zottman-first-lit.webp')],
    still: [require('@/assets/moves/rosca-zottman-still.webp'), require('@/assets/moves/rosca-zottman-still-lit.webp')],
    loop: 48,
    turns: 4,
  }),
  'rosca-martelo-cruzada': () => ({
    sheets: [
      [require('@/assets/moves/rosca-martelo-cruzada.webp'), require('@/assets/moves/rosca-martelo-cruzada-lit.webp')],
      [require('@/assets/moves/rosca-martelo-cruzada-2.webp'), require('@/assets/moves/rosca-martelo-cruzada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-cruzada-first.webp'), require('@/assets/moves/rosca-martelo-cruzada-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-cruzada-still.webp'), require('@/assets/moves/rosca-martelo-cruzada-still-lit.webp')],
  }),
  'rosca-martelo-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/rosca-martelo-com-elastico.webp'), require('@/assets/moves/rosca-martelo-com-elastico-lit.webp')],
      [require('@/assets/moves/rosca-martelo-com-elastico-2.webp'), require('@/assets/moves/rosca-martelo-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-com-elastico-first.webp'), require('@/assets/moves/rosca-martelo-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-com-elastico-still.webp'), require('@/assets/moves/rosca-martelo-com-elastico-still-lit.webp')],
  }),
  'rosca-unilateral-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/rosca-unilateral-na-polia.webp'), require('@/assets/moves/rosca-unilateral-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-unilateral-na-polia-2.webp'), require('@/assets/moves/rosca-unilateral-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-unilateral-na-polia-first.webp'), require('@/assets/moves/rosca-unilateral-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-unilateral-na-polia-still.webp'), require('@/assets/moves/rosca-unilateral-na-polia-still-lit.webp')],
  }),
  'rosca-na-polia-alta': () => ({
    sheets: [
      [require('@/assets/moves/rosca-na-polia-alta.webp'), require('@/assets/moves/rosca-na-polia-alta-lit.webp')],
      [require('@/assets/moves/rosca-na-polia-alta-2.webp'), require('@/assets/moves/rosca-na-polia-alta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-na-polia-alta-first.webp'), require('@/assets/moves/rosca-na-polia-alta-first-lit.webp')],
    still: [require('@/assets/moves/rosca-na-polia-alta-still.webp'), require('@/assets/moves/rosca-na-polia-alta-still-lit.webp')],
  }),
  'rosca-bayesiana': () => ({
    sheets: [
      [require('@/assets/moves/rosca-bayesiana.webp'), require('@/assets/moves/rosca-bayesiana-lit.webp')],
      [require('@/assets/moves/rosca-bayesiana-2.webp'), require('@/assets/moves/rosca-bayesiana-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-bayesiana-first.webp'), require('@/assets/moves/rosca-bayesiana-first-lit.webp')],
    still: [require('@/assets/moves/rosca-bayesiana-still.webp'), require('@/assets/moves/rosca-bayesiana-still-lit.webp')],
  }),
  'rosca-com-anilha': () => ({
    sheets: [
      [require('@/assets/moves/rosca-com-anilha.webp'), require('@/assets/moves/rosca-com-anilha-lit.webp')],
      [require('@/assets/moves/rosca-com-anilha-2.webp'), require('@/assets/moves/rosca-com-anilha-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-com-anilha-first.webp'), require('@/assets/moves/rosca-com-anilha-first-lit.webp')],
    still: [require('@/assets/moves/rosca-com-anilha-still.webp'), require('@/assets/moves/rosca-com-anilha-still-lit.webp')],
  }),
  'rosca-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/rosca-com-kettlebell.webp'), require('@/assets/moves/rosca-com-kettlebell-lit.webp')],
      [require('@/assets/moves/rosca-com-kettlebell-2.webp'), require('@/assets/moves/rosca-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-com-kettlebell-first.webp'), require('@/assets/moves/rosca-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/rosca-com-kettlebell-still.webp'), require('@/assets/moves/rosca-com-kettlebell-still-lit.webp')],
  }),
  'rosca-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/rosca-na-fita.webp'), require('@/assets/moves/rosca-na-fita-lit.webp')],
      [require('@/assets/moves/rosca-na-fita-2.webp'), require('@/assets/moves/rosca-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-na-fita-first.webp'), require('@/assets/moves/rosca-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/rosca-na-fita-still.webp'), require('@/assets/moves/rosca-na-fita-still-lit.webp')],
  }),
  'rosca-inversa-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/rosca-inversa-com-halteres.webp'), require('@/assets/moves/rosca-inversa-com-halteres-lit.webp')],
      [require('@/assets/moves/rosca-inversa-com-halteres-2.webp'), require('@/assets/moves/rosca-inversa-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inversa-com-halteres-first.webp'), require('@/assets/moves/rosca-inversa-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inversa-com-halteres-still.webp'), require('@/assets/moves/rosca-inversa-com-halteres-still-lit.webp')],
  }),
  'rosca-de-punho': () => ({
    sheets: [
      [require('@/assets/moves/rosca-de-punho.webp'), require('@/assets/moves/rosca-de-punho-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-de-punho-first.webp'), require('@/assets/moves/rosca-de-punho-first-lit.webp')],
    still: [require('@/assets/moves/rosca-de-punho-still.webp'), require('@/assets/moves/rosca-de-punho-still-lit.webp')],
  }),
  'rosca-de-punho-inversa': () => ({
    sheets: [
      [require('@/assets/moves/rosca-de-punho-inversa.webp'), require('@/assets/moves/rosca-de-punho-inversa-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-de-punho-inversa-first.webp'), require('@/assets/moves/rosca-de-punho-inversa-first-lit.webp')],
    still: [require('@/assets/moves/rosca-de-punho-inversa-still.webp'), require('@/assets/moves/rosca-de-punho-inversa-still-lit.webp')],
  }),
  'rosca-de-punho-atras-do-corpo': () => ({
    sheets: [
      [require('@/assets/moves/rosca-de-punho-atras-do-corpo.webp'), require('@/assets/moves/rosca-de-punho-atras-do-corpo-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-de-punho-atras-do-corpo-first.webp'), require('@/assets/moves/rosca-de-punho-atras-do-corpo-first-lit.webp')],
    still: [require('@/assets/moves/rosca-de-punho-atras-do-corpo-still.webp'), require('@/assets/moves/rosca-de-punho-atras-do-corpo-still-lit.webp')],
  }),
  'rolinho-de-punho': () => ({
    sheets: [
      [require('@/assets/moves/rolinho-de-punho.webp'), require('@/assets/moves/rolinho-de-punho-lit.webp')],
      [require('@/assets/moves/rolinho-de-punho-2.webp'), require('@/assets/moves/rolinho-de-punho-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rolinho-de-punho-first.webp'), require('@/assets/moves/rolinho-de-punho-first-lit.webp')],
    still: [require('@/assets/moves/rolinho-de-punho-still.webp'), require('@/assets/moves/rolinho-de-punho-still-lit.webp')],
  }),
  'suspensao-na-barra': () => ({
    sheets: [
      [require('@/assets/moves/suspensao-na-barra.webp'), require('@/assets/moves/suspensao-na-barra-lit.webp')],
    ],
    first: [require('@/assets/moves/suspensao-na-barra-first.webp'), require('@/assets/moves/suspensao-na-barra-first-lit.webp')],
    still: [require('@/assets/moves/suspensao-na-barra-still.webp'), require('@/assets/moves/suspensao-na-barra-still-lit.webp')],
  }),
  'triceps-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-na-polia.webp'), require('@/assets/moves/triceps-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-na-polia-2.webp'), require('@/assets/moves/triceps-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-polia-first.webp'), require('@/assets/moves/triceps-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-polia-still.webp'), require('@/assets/moves/triceps-na-polia-still-lit.webp')],
  }),
  'triceps-coice': () => ({
    sheets: [
      [require('@/assets/moves/triceps-coice.webp'), require('@/assets/moves/triceps-coice-lit.webp')],
      [require('@/assets/moves/triceps-coice-2.webp'), require('@/assets/moves/triceps-coice-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-coice-first.webp'), require('@/assets/moves/triceps-coice-first-lit.webp')],
    still: [require('@/assets/moves/triceps-coice-still.webp'), require('@/assets/moves/triceps-coice-still-lit.webp')],
  }),
  'triceps-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/triceps-com-elastico.webp'), require('@/assets/moves/triceps-com-elastico-lit.webp')],
      [require('@/assets/moves/triceps-com-elastico-2.webp'), require('@/assets/moves/triceps-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-com-elastico-first.webp'), require('@/assets/moves/triceps-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/triceps-com-elastico-still.webp'), require('@/assets/moves/triceps-com-elastico-still-lit.webp')],
  }),
  'triceps-testa': () => ({
    sheets: [
      [require('@/assets/moves/triceps-testa.webp'), require('@/assets/moves/triceps-testa-lit.webp')],
      [require('@/assets/moves/triceps-testa-2.webp'), require('@/assets/moves/triceps-testa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-first.webp'), require('@/assets/moves/triceps-testa-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-still.webp'), require('@/assets/moves/triceps-testa-still-lit.webp')],
  }),
  'triceps-testa-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/triceps-testa-com-halteres.webp'), require('@/assets/moves/triceps-testa-com-halteres-lit.webp')],
      [require('@/assets/moves/triceps-testa-com-halteres-2.webp'), require('@/assets/moves/triceps-testa-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-com-halteres-first.webp'), require('@/assets/moves/triceps-testa-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-com-halteres-still.webp'), require('@/assets/moves/triceps-testa-com-halteres-still-lit.webp')],
  }),
  'triceps-testa-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-testa-na-polia.webp'), require('@/assets/moves/triceps-testa-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-testa-na-polia-2.webp'), require('@/assets/moves/triceps-testa-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-na-polia-first.webp'), require('@/assets/moves/triceps-testa-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-na-polia-still.webp'), require('@/assets/moves/triceps-testa-na-polia-still-lit.webp')],
  }),
  'triceps-frances': () => ({
    sheets: [
      [require('@/assets/moves/triceps-frances.webp'), require('@/assets/moves/triceps-frances-lit.webp')],
      [require('@/assets/moves/triceps-frances-2.webp'), require('@/assets/moves/triceps-frances-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-first.webp'), require('@/assets/moves/triceps-frances-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-still.webp'), require('@/assets/moves/triceps-frances-still-lit.webp')],
  }),
  'triceps-frances-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/triceps-frances-com-barra.webp'), require('@/assets/moves/triceps-frances-com-barra-lit.webp')],
      [require('@/assets/moves/triceps-frances-com-barra-2.webp'), require('@/assets/moves/triceps-frances-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-com-barra-first.webp'), require('@/assets/moves/triceps-frances-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-com-barra-still.webp'), require('@/assets/moves/triceps-frances-com-barra-still-lit.webp')],
  }),
  'triceps-frances-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-frances-na-polia.webp'), require('@/assets/moves/triceps-frances-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-frances-na-polia-2.webp'), require('@/assets/moves/triceps-frances-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-na-polia-first.webp'), require('@/assets/moves/triceps-frances-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-na-polia-still.webp'), require('@/assets/moves/triceps-frances-na-polia-still-lit.webp')],
  }),
  'mergulho': () => ({
    sheets: [
      [require('@/assets/moves/mergulho.webp'), require('@/assets/moves/mergulho-lit.webp')],
      [require('@/assets/moves/mergulho-2.webp'), require('@/assets/moves/mergulho-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mergulho-first.webp'), require('@/assets/moves/mergulho-first-lit.webp')],
    still: [require('@/assets/moves/mergulho-still.webp'), require('@/assets/moves/mergulho-still-lit.webp')],
  }),
  'triceps-na-corda': () => ({
    sheets: [
      [require('@/assets/moves/triceps-na-corda.webp'), require('@/assets/moves/triceps-na-corda-lit.webp')],
      [require('@/assets/moves/triceps-na-corda-2.webp'), require('@/assets/moves/triceps-na-corda-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-corda-first.webp'), require('@/assets/moves/triceps-na-corda-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-corda-still.webp'), require('@/assets/moves/triceps-na-corda-still-lit.webp')],
  }),
  'triceps-na-polia-inversa': () => ({
    sheets: [
      [require('@/assets/moves/triceps-na-polia-inversa.webp'), require('@/assets/moves/triceps-na-polia-inversa-lit.webp')],
      [require('@/assets/moves/triceps-na-polia-inversa-2.webp'), require('@/assets/moves/triceps-na-polia-inversa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-polia-inversa-first.webp'), require('@/assets/moves/triceps-na-polia-inversa-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-polia-inversa-still.webp'), require('@/assets/moves/triceps-na-polia-inversa-still-lit.webp')],
  }),
  'triceps-unilateral-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-unilateral-na-polia.webp'), require('@/assets/moves/triceps-unilateral-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-unilateral-na-polia-2.webp'), require('@/assets/moves/triceps-unilateral-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-unilateral-na-polia-first.webp'), require('@/assets/moves/triceps-unilateral-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-unilateral-na-polia-still.webp'), require('@/assets/moves/triceps-unilateral-na-polia-still-lit.webp')],
  }),
  'triceps-coice-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-coice-na-polia.webp'), require('@/assets/moves/triceps-coice-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-coice-na-polia-2.webp'), require('@/assets/moves/triceps-coice-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-coice-na-polia-first.webp'), require('@/assets/moves/triceps-coice-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-coice-na-polia-still.webp'), require('@/assets/moves/triceps-coice-na-polia-still-lit.webp')],
  }),
  'triceps-cruzado-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/triceps-cruzado-na-polia.webp'), require('@/assets/moves/triceps-cruzado-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-cruzado-na-polia-2.webp'), require('@/assets/moves/triceps-cruzado-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-cruzado-na-polia-first.webp'), require('@/assets/moves/triceps-cruzado-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-cruzado-na-polia-still.webp'), require('@/assets/moves/triceps-cruzado-na-polia-still-lit.webp')],
  }),
  'triceps-frances-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/triceps-frances-unilateral.webp'), require('@/assets/moves/triceps-frances-unilateral-lit.webp')],
      [require('@/assets/moves/triceps-frances-unilateral-2.webp'), require('@/assets/moves/triceps-frances-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-unilateral-first.webp'), require('@/assets/moves/triceps-frances-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-unilateral-still.webp'), require('@/assets/moves/triceps-frances-unilateral-still-lit.webp')],
  }),
  'triceps-frances-sentado': () => ({
    sheets: [
      [require('@/assets/moves/triceps-frances-sentado.webp'), require('@/assets/moves/triceps-frances-sentado-lit.webp')],
      [require('@/assets/moves/triceps-frances-sentado-2.webp'), require('@/assets/moves/triceps-frances-sentado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-sentado-first.webp'), require('@/assets/moves/triceps-frances-sentado-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-sentado-still.webp'), require('@/assets/moves/triceps-frances-sentado-still-lit.webp')],
  }),
  'triceps-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/triceps-na-maquina.webp'), require('@/assets/moves/triceps-na-maquina-lit.webp')],
      [require('@/assets/moves/triceps-na-maquina-2.webp'), require('@/assets/moves/triceps-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-maquina-first.webp'), require('@/assets/moves/triceps-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-maquina-still.webp'), require('@/assets/moves/triceps-na-maquina-still-lit.webp')],
  }),
  'triceps-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/triceps-na-fita.webp'), require('@/assets/moves/triceps-na-fita-lit.webp')],
      [require('@/assets/moves/triceps-na-fita-2.webp'), require('@/assets/moves/triceps-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-fita-first.webp'), require('@/assets/moves/triceps-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-fita-still.webp'), require('@/assets/moves/triceps-na-fita-still-lit.webp')],
  }),
  'triceps-tate': () => ({
    sheets: [
      [require('@/assets/moves/triceps-tate.webp'), require('@/assets/moves/triceps-tate-lit.webp')],
      [require('@/assets/moves/triceps-tate-2.webp'), require('@/assets/moves/triceps-tate-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-tate-first.webp'), require('@/assets/moves/triceps-tate-first-lit.webp')],
    still: [require('@/assets/moves/triceps-tate-still.webp'), require('@/assets/moves/triceps-tate-still-lit.webp')],
  }),
  'jm-press': () => ({
    sheets: [
      [require('@/assets/moves/jm-press.webp'), require('@/assets/moves/jm-press-lit.webp')],
      [require('@/assets/moves/jm-press-2.webp'), require('@/assets/moves/jm-press-2-lit.webp')],
    ],
    first: [require('@/assets/moves/jm-press-first.webp'), require('@/assets/moves/jm-press-first-lit.webp')],
    still: [require('@/assets/moves/jm-press-still.webp'), require('@/assets/moves/jm-press-still-lit.webp')],
  }),
  'mergulho-no-banco': () => ({
    sheets: [
      [require('@/assets/moves/mergulho-no-banco.webp'), require('@/assets/moves/mergulho-no-banco-lit.webp')],
      [require('@/assets/moves/mergulho-no-banco-2.webp'), require('@/assets/moves/mergulho-no-banco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mergulho-no-banco-first.webp'), require('@/assets/moves/mergulho-no-banco-first-lit.webp')],
    still: [require('@/assets/moves/mergulho-no-banco-still.webp'), require('@/assets/moves/mergulho-no-banco-still-lit.webp')],
  }),
  'mergulho-no-chao': () => ({
    sheets: [
      [require('@/assets/moves/mergulho-no-chao.webp'), require('@/assets/moves/mergulho-no-chao-lit.webp')],
      [require('@/assets/moves/mergulho-no-chao-2.webp'), require('@/assets/moves/mergulho-no-chao-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mergulho-no-chao-first.webp'), require('@/assets/moves/mergulho-no-chao-first-lit.webp')],
    still: [require('@/assets/moves/mergulho-no-chao-still.webp'), require('@/assets/moves/mergulho-no-chao-still-lit.webp')],
  }),
  'mergulho-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/mergulho-na-maquina.webp'), require('@/assets/moves/mergulho-na-maquina-lit.webp')],
      [require('@/assets/moves/mergulho-na-maquina-2.webp'), require('@/assets/moves/mergulho-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mergulho-na-maquina-first.webp'), require('@/assets/moves/mergulho-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/mergulho-na-maquina-still.webp'), require('@/assets/moves/mergulho-na-maquina-still-lit.webp')],
  }),
  'agachamento-livre': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-livre.webp'), require('@/assets/moves/agachamento-livre-lit.webp')],
      [require('@/assets/moves/agachamento-livre-2.webp'), require('@/assets/moves/agachamento-livre-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-livre-first.webp'), require('@/assets/moves/agachamento-livre-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-livre-still.webp'), require('@/assets/moves/agachamento-livre-still-lit.webp')],
    down: true,
  }),
  'agachamento-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-halteres.webp'), require('@/assets/moves/agachamento-com-halteres-lit.webp')],
      [require('@/assets/moves/agachamento-com-halteres-2.webp'), require('@/assets/moves/agachamento-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-halteres-first.webp'), require('@/assets/moves/agachamento-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-halteres-still.webp'), require('@/assets/moves/agachamento-com-halteres-still-lit.webp')],
    down: true,
  }),
  'agachamento-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-no-smith.webp'), require('@/assets/moves/agachamento-no-smith-lit.webp')],
      [require('@/assets/moves/agachamento-no-smith-2.webp'), require('@/assets/moves/agachamento-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-no-smith-first.webp'), require('@/assets/moves/agachamento-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-no-smith-still.webp'), require('@/assets/moves/agachamento-no-smith-still-lit.webp')],
    down: true,
  }),
  'agachamento-goblet': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-goblet.webp'), require('@/assets/moves/agachamento-goblet-lit.webp')],
      [require('@/assets/moves/agachamento-goblet-2.webp'), require('@/assets/moves/agachamento-goblet-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-goblet-first.webp'), require('@/assets/moves/agachamento-goblet-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-goblet-still.webp'), require('@/assets/moves/agachamento-goblet-still-lit.webp')],
    down: true,
  }),
  'agachamento-goblet-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-goblet-com-halter.webp'), require('@/assets/moves/agachamento-goblet-com-halter-lit.webp')],
      [require('@/assets/moves/agachamento-goblet-com-halter-2.webp'), require('@/assets/moves/agachamento-goblet-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-goblet-com-halter-first.webp'), require('@/assets/moves/agachamento-goblet-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-goblet-com-halter-still.webp'), require('@/assets/moves/agachamento-goblet-com-halter-still-lit.webp')],
    down: true,
  }),
  'agachamento-frontal': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-frontal.webp'), require('@/assets/moves/agachamento-frontal-lit.webp')],
      [require('@/assets/moves/agachamento-frontal-2.webp'), require('@/assets/moves/agachamento-frontal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-frontal-first.webp'), require('@/assets/moves/agachamento-frontal-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-frontal-still.webp'), require('@/assets/moves/agachamento-frontal-still-lit.webp')],
    down: true,
  }),
  'agachamento-sumo': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-sumo.webp'), require('@/assets/moves/agachamento-sumo-lit.webp')],
      [require('@/assets/moves/agachamento-sumo-2.webp'), require('@/assets/moves/agachamento-sumo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-sumo-first.webp'), require('@/assets/moves/agachamento-sumo-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-sumo-still.webp'), require('@/assets/moves/agachamento-sumo-still-lit.webp')],
    down: true,
  }),
  'agachamento-sumo-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-sumo-com-halter.webp'), require('@/assets/moves/agachamento-sumo-com-halter-lit.webp')],
      [require('@/assets/moves/agachamento-sumo-com-halter-2.webp'), require('@/assets/moves/agachamento-sumo-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-sumo-com-halter-first.webp'), require('@/assets/moves/agachamento-sumo-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-sumo-com-halter-still.webp'), require('@/assets/moves/agachamento-sumo-com-halter-still-lit.webp')],
    down: true,
  }),
  'agachamento-sumo-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-sumo-com-kettlebell.webp'), require('@/assets/moves/agachamento-sumo-com-kettlebell-lit.webp')],
      [require('@/assets/moves/agachamento-sumo-com-kettlebell-2.webp'), require('@/assets/moves/agachamento-sumo-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-sumo-com-kettlebell-first.webp'), require('@/assets/moves/agachamento-sumo-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-sumo-com-kettlebell-still.webp'), require('@/assets/moves/agachamento-sumo-com-kettlebell-still-lit.webp')],
    down: true,
  }),
  'agachamento-no-banco': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-no-banco.webp'), require('@/assets/moves/agachamento-no-banco-lit.webp')],
      [require('@/assets/moves/agachamento-no-banco-2.webp'), require('@/assets/moves/agachamento-no-banco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-no-banco-first.webp'), require('@/assets/moves/agachamento-no-banco-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-no-banco-still.webp'), require('@/assets/moves/agachamento-no-banco-still-lit.webp')],
    down: true,
  }),
  'agachamento-pausado': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-livre.webp'), require('@/assets/moves/agachamento-livre-lit.webp')],
      [require('@/assets/moves/agachamento-livre-2.webp'), require('@/assets/moves/agachamento-livre-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-livre-first.webp'), require('@/assets/moves/agachamento-livre-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-livre-still.webp'), require('@/assets/moves/agachamento-livre-still-lit.webp')],
    down: true,
  }),
  'agachamento-zercher': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-zercher.webp'), require('@/assets/moves/agachamento-zercher-lit.webp')],
      [require('@/assets/moves/agachamento-zercher-2.webp'), require('@/assets/moves/agachamento-zercher-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-zercher-first.webp'), require('@/assets/moves/agachamento-zercher-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-zercher-still.webp'), require('@/assets/moves/agachamento-zercher-still-lit.webp')],
    down: true,
  }),
  'agachamento-hack-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-hack-com-barra.webp'), require('@/assets/moves/agachamento-hack-com-barra-lit.webp')],
      [require('@/assets/moves/agachamento-hack-com-barra-2.webp'), require('@/assets/moves/agachamento-hack-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-hack-com-barra-first.webp'), require('@/assets/moves/agachamento-hack-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-hack-com-barra-still.webp'), require('@/assets/moves/agachamento-hack-com-barra-still-lit.webp')],
    down: true,
  }),
  'agachamento-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-na-maquina.webp'), require('@/assets/moves/agachamento-na-maquina-lit.webp')],
      [require('@/assets/moves/agachamento-na-maquina-2.webp'), require('@/assets/moves/agachamento-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-na-maquina-first.webp'), require('@/assets/moves/agachamento-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-na-maquina-still.webp'), require('@/assets/moves/agachamento-na-maquina-still-lit.webp')],
    down: true,
  }),
  'agachamento-pendulo': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-pendulo.webp'), require('@/assets/moves/agachamento-pendulo-lit.webp')],
      [require('@/assets/moves/agachamento-pendulo-2.webp'), require('@/assets/moves/agachamento-pendulo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-pendulo-first.webp'), require('@/assets/moves/agachamento-pendulo-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-pendulo-still.webp'), require('@/assets/moves/agachamento-pendulo-still-lit.webp')],
    down: true,
  }),
  'agachamento-com-cinto': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-cinto.webp'), require('@/assets/moves/agachamento-com-cinto-lit.webp')],
      [require('@/assets/moves/agachamento-com-cinto-2.webp'), require('@/assets/moves/agachamento-com-cinto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-cinto-first.webp'), require('@/assets/moves/agachamento-com-cinto-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-cinto-still.webp'), require('@/assets/moves/agachamento-com-cinto-still-lit.webp')],
    down: true,
  }),
  'agachamento-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-elastico.webp'), require('@/assets/moves/agachamento-com-elastico-lit.webp')],
      [require('@/assets/moves/agachamento-com-elastico-2.webp'), require('@/assets/moves/agachamento-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-elastico-first.webp'), require('@/assets/moves/agachamento-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-elastico-still.webp'), require('@/assets/moves/agachamento-com-elastico-still-lit.webp')],
    down: true,
  }),
  'agachamento-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-na-fita.webp'), require('@/assets/moves/agachamento-na-fita-lit.webp')],
      [require('@/assets/moves/agachamento-na-fita-2.webp'), require('@/assets/moves/agachamento-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-na-fita-first.webp'), require('@/assets/moves/agachamento-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-na-fita-still.webp'), require('@/assets/moves/agachamento-na-fita-still-lit.webp')],
    down: true,
  }),
  'agachamento-sissy': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-sissy.webp'), require('@/assets/moves/agachamento-sissy-lit.webp')],
      [require('@/assets/moves/agachamento-sissy-2.webp'), require('@/assets/moves/agachamento-sissy-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-sissy-first.webp'), require('@/assets/moves/agachamento-sissy-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-sissy-still.webp'), require('@/assets/moves/agachamento-sissy-still-lit.webp')],
    down: true,
  }),
  'agachamento-pistola-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-pistola-na-fita.webp'), require('@/assets/moves/agachamento-pistola-na-fita-lit.webp')],
      [require('@/assets/moves/agachamento-pistola-na-fita-2.webp'), require('@/assets/moves/agachamento-pistola-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-pistola-na-fita-first.webp'), require('@/assets/moves/agachamento-pistola-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-pistola-na-fita-still.webp'), require('@/assets/moves/agachamento-pistola-na-fita-still-lit.webp')],
    down: true,
  }),
  'cadeirinha-na-parede': () => ({
    sheets: [
      [require('@/assets/moves/cadeirinha-na-parede.webp'), require('@/assets/moves/cadeirinha-na-parede-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeirinha-na-parede-first.webp'), require('@/assets/moves/cadeirinha-na-parede-first-lit.webp')],
    still: [require('@/assets/moves/cadeirinha-na-parede-still.webp'), require('@/assets/moves/cadeirinha-na-parede-still-lit.webp')],
  }),
  'agachamento-bulgaro': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-bulgaro.webp'), require('@/assets/moves/agachamento-bulgaro-lit.webp')],
      [require('@/assets/moves/agachamento-bulgaro-2.webp'), require('@/assets/moves/agachamento-bulgaro-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-bulgaro-first.webp'), require('@/assets/moves/agachamento-bulgaro-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-bulgaro-still.webp'), require('@/assets/moves/agachamento-bulgaro-still-lit.webp')],
    down: true,
  }),
  'agachamento-bulgaro-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-bulgaro-com-barra.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-lit.webp')],
      [require('@/assets/moves/agachamento-bulgaro-com-barra-2.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-bulgaro-com-barra-first.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-bulgaro-com-barra-still.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-still-lit.webp')],
    down: true,
  }),
  'afundo-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/afundo-com-halteres.webp'), require('@/assets/moves/afundo-com-halteres-lit.webp')],
      [require('@/assets/moves/afundo-com-halteres-2.webp'), require('@/assets/moves/afundo-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-halteres-first.webp'), require('@/assets/moves/afundo-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-halteres-still.webp'), require('@/assets/moves/afundo-com-halteres-still-lit.webp')],
    down: true,
  }),
  'afundo-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/afundo-com-barra.webp'), require('@/assets/moves/afundo-com-barra-lit.webp')],
      [require('@/assets/moves/afundo-com-barra-2.webp'), require('@/assets/moves/afundo-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-barra-first.webp'), require('@/assets/moves/afundo-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-barra-still.webp'), require('@/assets/moves/afundo-com-barra-still-lit.webp')],
    down: true,
  }),
  'afundo-reverso': () => ({
    sheets: [
      [require('@/assets/moves/afundo-reverso.webp'), require('@/assets/moves/afundo-reverso-lit.webp')],
      [require('@/assets/moves/afundo-reverso-2.webp'), require('@/assets/moves/afundo-reverso-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-reverso-first.webp'), require('@/assets/moves/afundo-reverso-first-lit.webp')],
    still: [require('@/assets/moves/afundo-reverso-still.webp'), require('@/assets/moves/afundo-reverso-still-lit.webp')],
    down: true,
  }),
  'afundo-reverso-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/afundo-reverso-com-halteres.webp'), require('@/assets/moves/afundo-reverso-com-halteres-lit.webp')],
      [require('@/assets/moves/afundo-reverso-com-halteres-2.webp'), require('@/assets/moves/afundo-reverso-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-reverso-com-halteres-first.webp'), require('@/assets/moves/afundo-reverso-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/afundo-reverso-com-halteres-still.webp'), require('@/assets/moves/afundo-reverso-com-halteres-still-lit.webp')],
    down: true,
  }),
  'afundo-reverso-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/afundo-reverso-com-barra.webp'), require('@/assets/moves/afundo-reverso-com-barra-lit.webp')],
      [require('@/assets/moves/afundo-reverso-com-barra-2.webp'), require('@/assets/moves/afundo-reverso-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-reverso-com-barra-first.webp'), require('@/assets/moves/afundo-reverso-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/afundo-reverso-com-barra-still.webp'), require('@/assets/moves/afundo-reverso-com-barra-still-lit.webp')],
    down: true,
  }),
  'afundo-lateral': () => ({
    sheets: [
      [require('@/assets/moves/afundo-lateral.webp'), require('@/assets/moves/afundo-lateral-lit.webp')],
      [require('@/assets/moves/afundo-lateral-2.webp'), require('@/assets/moves/afundo-lateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-lateral-first.webp'), require('@/assets/moves/afundo-lateral-first-lit.webp')],
    still: [require('@/assets/moves/afundo-lateral-still.webp'), require('@/assets/moves/afundo-lateral-still-lit.webp')],
    down: true,
  }),
  'afundo-cruzado': () => ({
    sheets: [
      [require('@/assets/moves/afundo-cruzado.webp'), require('@/assets/moves/afundo-cruzado-lit.webp')],
      [require('@/assets/moves/afundo-cruzado-2.webp'), require('@/assets/moves/afundo-cruzado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-cruzado-first.webp'), require('@/assets/moves/afundo-cruzado-first-lit.webp')],
    still: [require('@/assets/moves/afundo-cruzado-still.webp'), require('@/assets/moves/afundo-cruzado-still-lit.webp')],
    down: true,
  }),
  'passada': () => ({
    sheets: [
      [require('@/assets/moves/passada.webp'), require('@/assets/moves/passada-lit.webp')],
      [require('@/assets/moves/passada-2.webp'), require('@/assets/moves/passada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/passada-first.webp'), require('@/assets/moves/passada-first-lit.webp')],
    still: [require('@/assets/moves/passada-still.webp'), require('@/assets/moves/passada-still-lit.webp')],
    down: true,
  }),
  'passada-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/passada-com-halteres.webp'), require('@/assets/moves/passada-com-halteres-lit.webp')],
      [require('@/assets/moves/passada-com-halteres-2.webp'), require('@/assets/moves/passada-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/passada-com-halteres-first.webp'), require('@/assets/moves/passada-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/passada-com-halteres-still.webp'), require('@/assets/moves/passada-com-halteres-still-lit.webp')],
    down: true,
  }),
  'subida-no-banco': () => ({
    sheets: [
      [require('@/assets/moves/subida-no-banco.webp'), require('@/assets/moves/subida-no-banco-lit.webp')],
      [require('@/assets/moves/subida-no-banco-2.webp'), require('@/assets/moves/subida-no-banco-2-lit.webp')],
    ],
    first: [require('@/assets/moves/subida-no-banco-first.webp'), require('@/assets/moves/subida-no-banco-first-lit.webp')],
    still: [require('@/assets/moves/subida-no-banco-still.webp'), require('@/assets/moves/subida-no-banco-still-lit.webp')],
  }),
  'subida-no-banco-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/subida-no-banco-com-halteres.webp'), require('@/assets/moves/subida-no-banco-com-halteres-lit.webp')],
      [require('@/assets/moves/subida-no-banco-com-halteres-2.webp'), require('@/assets/moves/subida-no-banco-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/subida-no-banco-com-halteres-first.webp'), require('@/assets/moves/subida-no-banco-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/subida-no-banco-com-halteres-still.webp'), require('@/assets/moves/subida-no-banco-com-halteres-still-lit.webp')],
  }),
  'hack': () => ({
    sheets: [
      [require('@/assets/moves/hack.webp'), require('@/assets/moves/hack-lit.webp')],
      [require('@/assets/moves/hack-2.webp'), require('@/assets/moves/hack-2-lit.webp')],
    ],
    first: [require('@/assets/moves/hack-first.webp'), require('@/assets/moves/hack-first-lit.webp')],
    still: [require('@/assets/moves/hack-still.webp'), require('@/assets/moves/hack-still-lit.webp')],
    down: true,
  }),
  'leg-press': () => ({
    sheets: [
      [require('@/assets/moves/leg-press.webp'), require('@/assets/moves/leg-press-lit.webp')],
      [require('@/assets/moves/leg-press-2.webp'), require('@/assets/moves/leg-press-2-lit.webp')],
    ],
    first: [require('@/assets/moves/leg-press-first.webp'), require('@/assets/moves/leg-press-first-lit.webp')],
    still: [require('@/assets/moves/leg-press-still.webp'), require('@/assets/moves/leg-press-still-lit.webp')],
    down: true,
  }),
  'leg-press-horizontal': () => ({
    sheets: [
      [require('@/assets/moves/leg-press-horizontal.webp'), require('@/assets/moves/leg-press-horizontal-lit.webp')],
      [require('@/assets/moves/leg-press-horizontal-2.webp'), require('@/assets/moves/leg-press-horizontal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/leg-press-horizontal-first.webp'), require('@/assets/moves/leg-press-horizontal-first-lit.webp')],
    still: [require('@/assets/moves/leg-press-horizontal-still.webp'), require('@/assets/moves/leg-press-horizontal-still-lit.webp')],
    down: true,
  }),
  'leg-press-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/leg-press-unilateral.webp'), require('@/assets/moves/leg-press-unilateral-lit.webp')],
      [require('@/assets/moves/leg-press-unilateral-2.webp'), require('@/assets/moves/leg-press-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/leg-press-unilateral-first.webp'), require('@/assets/moves/leg-press-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/leg-press-unilateral-still.webp'), require('@/assets/moves/leg-press-unilateral-still-lit.webp')],
    down: true,
  }),
  'cadeira-extensora': () => ({
    sheets: [
      [require('@/assets/moves/cadeira-extensora.webp'), require('@/assets/moves/cadeira-extensora-lit.webp')],
      [require('@/assets/moves/cadeira-extensora-2.webp'), require('@/assets/moves/cadeira-extensora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-extensora-first.webp'), require('@/assets/moves/cadeira-extensora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-extensora-still.webp'), require('@/assets/moves/cadeira-extensora-still-lit.webp')],
  }),
  'cadeira-extensora-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/cadeira-extensora-unilateral.webp'), require('@/assets/moves/cadeira-extensora-unilateral-lit.webp')],
      [require('@/assets/moves/cadeira-extensora-unilateral-2.webp'), require('@/assets/moves/cadeira-extensora-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-extensora-unilateral-first.webp'), require('@/assets/moves/cadeira-extensora-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-extensora-unilateral-still.webp'), require('@/assets/moves/cadeira-extensora-unilateral-still-lit.webp')],
  }),
  'mesa-flexora': () => ({
    sheets: [
      [require('@/assets/moves/mesa-flexora.webp'), require('@/assets/moves/mesa-flexora-lit.webp')],
      [require('@/assets/moves/mesa-flexora-2.webp'), require('@/assets/moves/mesa-flexora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mesa-flexora-first.webp'), require('@/assets/moves/mesa-flexora-first-lit.webp')],
    still: [require('@/assets/moves/mesa-flexora-still.webp'), require('@/assets/moves/mesa-flexora-still-lit.webp')],
  }),
  'cadeira-flexora': () => ({
    sheets: [
      [require('@/assets/moves/cadeira-flexora.webp'), require('@/assets/moves/cadeira-flexora-lit.webp')],
      [require('@/assets/moves/cadeira-flexora-2.webp'), require('@/assets/moves/cadeira-flexora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-flexora-first.webp'), require('@/assets/moves/cadeira-flexora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-flexora-still.webp'), require('@/assets/moves/cadeira-flexora-still-lit.webp')],
  }),
  'flexora-em-pe': () => ({
    sheets: [
      [require('@/assets/moves/flexora-em-pe.webp'), require('@/assets/moves/flexora-em-pe-lit.webp')],
      [require('@/assets/moves/flexora-em-pe-2.webp'), require('@/assets/moves/flexora-em-pe-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexora-em-pe-first.webp'), require('@/assets/moves/flexora-em-pe-first-lit.webp')],
    still: [require('@/assets/moves/flexora-em-pe-still.webp'), require('@/assets/moves/flexora-em-pe-still-lit.webp')],
  }),
  'flexao-nordica': () => ({
    sheets: [
      [require('@/assets/moves/flexao-nordica.webp'), require('@/assets/moves/flexao-nordica-lit.webp')],
      [require('@/assets/moves/flexao-nordica-2.webp'), require('@/assets/moves/flexao-nordica-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-nordica-first.webp'), require('@/assets/moves/flexao-nordica-first-lit.webp')],
    still: [require('@/assets/moves/flexao-nordica-still.webp'), require('@/assets/moves/flexao-nordica-still-lit.webp')],
    down: true,
  }),
  'elevacao-de-tronco-no-banco-romano': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-tronco-no-banco-romano.webp'), require('@/assets/moves/elevacao-de-tronco-no-banco-romano-lit.webp')],
      [require('@/assets/moves/elevacao-de-tronco-no-banco-romano-2.webp'), require('@/assets/moves/elevacao-de-tronco-no-banco-romano-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-tronco-no-banco-romano-first.webp'), require('@/assets/moves/elevacao-de-tronco-no-banco-romano-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-tronco-no-banco-romano-still.webp'), require('@/assets/moves/elevacao-de-tronco-no-banco-romano-still-lit.webp')],
  }),
  'levantamento-terra': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra.webp'), require('@/assets/moves/levantamento-terra-lit.webp')],
      [require('@/assets/moves/levantamento-terra-2.webp'), require('@/assets/moves/levantamento-terra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-first.webp'), require('@/assets/moves/levantamento-terra-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-still.webp'), require('@/assets/moves/levantamento-terra-still-lit.webp')],
  }),
  'levantamento-terra-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-com-halteres.webp'), require('@/assets/moves/levantamento-terra-com-halteres-lit.webp')],
      [require('@/assets/moves/levantamento-terra-com-halteres-2.webp'), require('@/assets/moves/levantamento-terra-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-com-halteres-first.webp'), require('@/assets/moves/levantamento-terra-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-com-halteres-still.webp'), require('@/assets/moves/levantamento-terra-com-halteres-still-lit.webp')],
  }),
  'stiff': () => ({
    sheets: [
      [require('@/assets/moves/stiff.webp'), require('@/assets/moves/stiff-lit.webp')],
      [require('@/assets/moves/stiff-2.webp'), require('@/assets/moves/stiff-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-first.webp'), require('@/assets/moves/stiff-first-lit.webp')],
    still: [require('@/assets/moves/stiff-still.webp'), require('@/assets/moves/stiff-still-lit.webp')],
    down: true,
  }),
  'stiff-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/stiff-com-halteres.webp'), require('@/assets/moves/stiff-com-halteres-lit.webp')],
      [require('@/assets/moves/stiff-com-halteres-2.webp'), require('@/assets/moves/stiff-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-com-halteres-first.webp'), require('@/assets/moves/stiff-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/stiff-com-halteres-still.webp'), require('@/assets/moves/stiff-com-halteres-still-lit.webp')],
    down: true,
  }),
  'stiff-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/stiff-com-kettlebell.webp'), require('@/assets/moves/stiff-com-kettlebell-lit.webp')],
      [require('@/assets/moves/stiff-com-kettlebell-2.webp'), require('@/assets/moves/stiff-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-com-kettlebell-first.webp'), require('@/assets/moves/stiff-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/stiff-com-kettlebell-still.webp'), require('@/assets/moves/stiff-com-kettlebell-still-lit.webp')],
    down: true,
  }),
  'levantamento-terra-sumo': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-sumo.webp'), require('@/assets/moves/levantamento-terra-sumo-lit.webp')],
      [require('@/assets/moves/levantamento-terra-sumo-2.webp'), require('@/assets/moves/levantamento-terra-sumo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-sumo-first.webp'), require('@/assets/moves/levantamento-terra-sumo-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-sumo-still.webp'), require('@/assets/moves/levantamento-terra-sumo-still-lit.webp')],
  }),
  'levantamento-terra-romeno': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-romeno.webp'), require('@/assets/moves/levantamento-terra-romeno-lit.webp')],
      [require('@/assets/moves/levantamento-terra-romeno-2.webp'), require('@/assets/moves/levantamento-terra-romeno-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-romeno-first.webp'), require('@/assets/moves/levantamento-terra-romeno-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-romeno-still.webp'), require('@/assets/moves/levantamento-terra-romeno-still-lit.webp')],
    down: true,
  }),
  'levantamento-terra-romeno-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-romeno-com-halteres.webp'), require('@/assets/moves/levantamento-terra-romeno-com-halteres-lit.webp')],
      [require('@/assets/moves/levantamento-terra-romeno-com-halteres-2.webp'), require('@/assets/moves/levantamento-terra-romeno-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-romeno-com-halteres-first.webp'), require('@/assets/moves/levantamento-terra-romeno-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-romeno-com-halteres-still.webp'), require('@/assets/moves/levantamento-terra-romeno-com-halteres-still-lit.webp')],
    down: true,
  }),
  'levantamento-terra-com-barra-hexagonal': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-com-barra-hexagonal.webp'), require('@/assets/moves/levantamento-terra-com-barra-hexagonal-lit.webp')],
      [require('@/assets/moves/levantamento-terra-com-barra-hexagonal-2.webp'), require('@/assets/moves/levantamento-terra-com-barra-hexagonal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-com-barra-hexagonal-first.webp'), require('@/assets/moves/levantamento-terra-com-barra-hexagonal-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-com-barra-hexagonal-still.webp'), require('@/assets/moves/levantamento-terra-com-barra-hexagonal-still-lit.webp')],
  }),
  'levantamento-terra-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-no-smith.webp'), require('@/assets/moves/levantamento-terra-no-smith-lit.webp')],
      [require('@/assets/moves/levantamento-terra-no-smith-2.webp'), require('@/assets/moves/levantamento-terra-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-no-smith-first.webp'), require('@/assets/moves/levantamento-terra-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-no-smith-still.webp'), require('@/assets/moves/levantamento-terra-no-smith-still-lit.webp')],
  }),
  'levantamento-terra-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra-com-elastico.webp'), require('@/assets/moves/levantamento-terra-com-elastico-lit.webp')],
      [require('@/assets/moves/levantamento-terra-com-elastico-2.webp'), require('@/assets/moves/levantamento-terra-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-com-elastico-first.webp'), require('@/assets/moves/levantamento-terra-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-com-elastico-still.webp'), require('@/assets/moves/levantamento-terra-com-elastico-still-lit.webp')],
    down: true,
  }),
  'rack-pull': () => ({
    sheets: [
      [require('@/assets/moves/rack-pull.webp'), require('@/assets/moves/rack-pull-lit.webp')],
      [require('@/assets/moves/rack-pull-2.webp'), require('@/assets/moves/rack-pull-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rack-pull-first.webp'), require('@/assets/moves/rack-pull-first-lit.webp')],
    still: [require('@/assets/moves/rack-pull-still.webp'), require('@/assets/moves/rack-pull-still-lit.webp')],
  }),
  'stiff-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/stiff-unilateral.webp'), require('@/assets/moves/stiff-unilateral-lit.webp')],
      [require('@/assets/moves/stiff-unilateral-2.webp'), require('@/assets/moves/stiff-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-unilateral-first.webp'), require('@/assets/moves/stiff-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/stiff-unilateral-still.webp'), require('@/assets/moves/stiff-unilateral-still-lit.webp')],
    down: true,
  }),
  'bom-dia': () => ({
    sheets: [
      [require('@/assets/moves/bom-dia.webp'), require('@/assets/moves/bom-dia-lit.webp')],
      [require('@/assets/moves/bom-dia-2.webp'), require('@/assets/moves/bom-dia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/bom-dia-first.webp'), require('@/assets/moves/bom-dia-first-lit.webp')],
    still: [require('@/assets/moves/bom-dia-still.webp'), require('@/assets/moves/bom-dia-still-lit.webp')],
    down: true,
  }),
  'extensao-lombar': () => ({
    sheets: [
      [require('@/assets/moves/extensao-lombar.webp'), require('@/assets/moves/extensao-lombar-lit.webp')],
      [require('@/assets/moves/extensao-lombar-2.webp'), require('@/assets/moves/extensao-lombar-2-lit.webp')],
    ],
    first: [require('@/assets/moves/extensao-lombar-first.webp'), require('@/assets/moves/extensao-lombar-first-lit.webp')],
    still: [require('@/assets/moves/extensao-lombar-still.webp'), require('@/assets/moves/extensao-lombar-still-lit.webp')],
  }),
  'extensao-lombar-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/extensao-lombar-com-carga.webp'), require('@/assets/moves/extensao-lombar-com-carga-lit.webp')],
      [require('@/assets/moves/extensao-lombar-com-carga-2.webp'), require('@/assets/moves/extensao-lombar-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/extensao-lombar-com-carga-first.webp'), require('@/assets/moves/extensao-lombar-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/extensao-lombar-com-carga-still.webp'), require('@/assets/moves/extensao-lombar-com-carga-still-lit.webp')],
  }),
  'extensao-lombar-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/extensao-lombar-na-maquina.webp'), require('@/assets/moves/extensao-lombar-na-maquina-lit.webp')],
      [require('@/assets/moves/extensao-lombar-na-maquina-2.webp'), require('@/assets/moves/extensao-lombar-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/extensao-lombar-na-maquina-first.webp'), require('@/assets/moves/extensao-lombar-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/extensao-lombar-na-maquina-still.webp'), require('@/assets/moves/extensao-lombar-na-maquina-still-lit.webp')],
  }),
  'hiperextensao-reversa': () => ({
    sheets: [
      [require('@/assets/moves/hiperextensao-reversa.webp'), require('@/assets/moves/hiperextensao-reversa-lit.webp')],
      [require('@/assets/moves/hiperextensao-reversa-2.webp'), require('@/assets/moves/hiperextensao-reversa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/hiperextensao-reversa-first.webp'), require('@/assets/moves/hiperextensao-reversa-first-lit.webp')],
    still: [require('@/assets/moves/hiperextensao-reversa-still.webp'), require('@/assets/moves/hiperextensao-reversa-still-lit.webp')],
  }),
  'superman': () => ({
    sheets: [
      [require('@/assets/moves/superman.webp'), require('@/assets/moves/superman-lit.webp')],
      [require('@/assets/moves/superman-2.webp'), require('@/assets/moves/superman-2-lit.webp')],
    ],
    first: [require('@/assets/moves/superman-first.webp'), require('@/assets/moves/superman-first-lit.webp')],
    still: [require('@/assets/moves/superman-still.webp'), require('@/assets/moves/superman-still-lit.webp')],
  }),
  'elevacao-pelvica': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-pelvica.webp'), require('@/assets/moves/elevacao-pelvica-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-2.webp'), require('@/assets/moves/elevacao-pelvica-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-first.webp'), require('@/assets/moves/elevacao-pelvica-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-still.webp'), require('@/assets/moves/elevacao-pelvica-still-lit.webp')],
  }),
  'elevacao-pelvica-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-pelvica-na-maquina.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-na-maquina-2.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-na-maquina-first.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-na-maquina-still.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-still-lit.webp')],
  }),
  'elevacao-pelvica-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-pelvica-no-smith.webp'), require('@/assets/moves/elevacao-pelvica-no-smith-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-no-smith-2.webp'), require('@/assets/moves/elevacao-pelvica-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-no-smith-first.webp'), require('@/assets/moves/elevacao-pelvica-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-no-smith-still.webp'), require('@/assets/moves/elevacao-pelvica-no-smith-still-lit.webp')],
  }),
  'elevacao-pelvica-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-pelvica-com-halter.webp'), require('@/assets/moves/elevacao-pelvica-com-halter-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-com-halter-2.webp'), require('@/assets/moves/elevacao-pelvica-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-com-halter-first.webp'), require('@/assets/moves/elevacao-pelvica-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-com-halter-still.webp'), require('@/assets/moves/elevacao-pelvica-com-halter-still-lit.webp')],
  }),
  'elevacao-pelvica-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-pelvica-unilateral.webp'), require('@/assets/moves/elevacao-pelvica-unilateral-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-unilateral-2.webp'), require('@/assets/moves/elevacao-pelvica-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-unilateral-first.webp'), require('@/assets/moves/elevacao-pelvica-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-unilateral-still.webp'), require('@/assets/moves/elevacao-pelvica-unilateral-still-lit.webp')],
  }),
  'ponte-de-gluteos': () => ({
    sheets: [
      [require('@/assets/moves/ponte-de-gluteos.webp'), require('@/assets/moves/ponte-de-gluteos-lit.webp')],
      [require('@/assets/moves/ponte-de-gluteos-2.webp'), require('@/assets/moves/ponte-de-gluteos-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ponte-de-gluteos-first.webp'), require('@/assets/moves/ponte-de-gluteos-first-lit.webp')],
    still: [require('@/assets/moves/ponte-de-gluteos-still.webp'), require('@/assets/moves/ponte-de-gluteos-still-lit.webp')],
  }),
  'ponte-de-gluteos-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/ponte-de-gluteos-unilateral.webp'), require('@/assets/moves/ponte-de-gluteos-unilateral-lit.webp')],
      [require('@/assets/moves/ponte-de-gluteos-unilateral-2.webp'), require('@/assets/moves/ponte-de-gluteos-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ponte-de-gluteos-unilateral-first.webp'), require('@/assets/moves/ponte-de-gluteos-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/ponte-de-gluteos-unilateral-still.webp'), require('@/assets/moves/ponte-de-gluteos-unilateral-still-lit.webp')],
  }),
  'ponte-de-gluteos-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/ponte-de-gluteos-com-barra.webp'), require('@/assets/moves/ponte-de-gluteos-com-barra-lit.webp')],
      [require('@/assets/moves/ponte-de-gluteos-com-barra-2.webp'), require('@/assets/moves/ponte-de-gluteos-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ponte-de-gluteos-com-barra-first.webp'), require('@/assets/moves/ponte-de-gluteos-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/ponte-de-gluteos-com-barra-still.webp'), require('@/assets/moves/ponte-de-gluteos-com-barra-still-lit.webp')],
  }),
  'ponte-sapo': () => ({
    sheets: [
      [require('@/assets/moves/ponte-sapo.webp'), require('@/assets/moves/ponte-sapo-lit.webp')],
      [require('@/assets/moves/ponte-sapo-2.webp'), require('@/assets/moves/ponte-sapo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ponte-sapo-first.webp'), require('@/assets/moves/ponte-sapo-first-lit.webp')],
    still: [require('@/assets/moves/ponte-sapo-still.webp'), require('@/assets/moves/ponte-sapo-still-lit.webp')],
  }),
  'gluteo-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/gluteo-na-polia.webp'), require('@/assets/moves/gluteo-na-polia-lit.webp')],
      [require('@/assets/moves/gluteo-na-polia-2.webp'), require('@/assets/moves/gluteo-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/gluteo-na-polia-first.webp'), require('@/assets/moves/gluteo-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/gluteo-na-polia-still.webp'), require('@/assets/moves/gluteo-na-polia-still-lit.webp')],
  }),
  'gluteo-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/gluteo-na-maquina.webp'), require('@/assets/moves/gluteo-na-maquina-lit.webp')],
      [require('@/assets/moves/gluteo-na-maquina-2.webp'), require('@/assets/moves/gluteo-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/gluteo-na-maquina-first.webp'), require('@/assets/moves/gluteo-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/gluteo-na-maquina-still.webp'), require('@/assets/moves/gluteo-na-maquina-still-lit.webp')],
  }),
  'gluteo-quatro-apoios': () => ({
    sheets: [
      [require('@/assets/moves/gluteo-quatro-apoios.webp'), require('@/assets/moves/gluteo-quatro-apoios-lit.webp')],
      [require('@/assets/moves/gluteo-quatro-apoios-2.webp'), require('@/assets/moves/gluteo-quatro-apoios-2-lit.webp')],
    ],
    first: [require('@/assets/moves/gluteo-quatro-apoios-first.webp'), require('@/assets/moves/gluteo-quatro-apoios-first-lit.webp')],
    still: [require('@/assets/moves/gluteo-quatro-apoios-still.webp'), require('@/assets/moves/gluteo-quatro-apoios-still-lit.webp')],
  }),
  'pull-through': () => ({
    sheets: [
      [require('@/assets/moves/pull-through.webp'), require('@/assets/moves/pull-through-lit.webp')],
      [require('@/assets/moves/pull-through-2.webp'), require('@/assets/moves/pull-through-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pull-through-first.webp'), require('@/assets/moves/pull-through-first-lit.webp')],
    still: [require('@/assets/moves/pull-through-still.webp'), require('@/assets/moves/pull-through-still-lit.webp')],
  }),
  'cadeira-abdutora': () => ({
    sheets: [
      [require('@/assets/moves/cadeira-abdutora.webp'), require('@/assets/moves/cadeira-abdutora-lit.webp')],
      [require('@/assets/moves/cadeira-abdutora-2.webp'), require('@/assets/moves/cadeira-abdutora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-abdutora-first.webp'), require('@/assets/moves/cadeira-abdutora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-abdutora-still.webp'), require('@/assets/moves/cadeira-abdutora-still-lit.webp')],
  }),
  'abducao-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/abducao-na-polia.webp'), require('@/assets/moves/abducao-na-polia-lit.webp')],
      [require('@/assets/moves/abducao-na-polia-2.webp'), require('@/assets/moves/abducao-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abducao-na-polia-first.webp'), require('@/assets/moves/abducao-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/abducao-na-polia-still.webp'), require('@/assets/moves/abducao-na-polia-still-lit.webp')],
  }),
  'abducao-deitado': () => ({
    sheets: [
      [require('@/assets/moves/abducao-deitado.webp'), require('@/assets/moves/abducao-deitado-lit.webp')],
      [require('@/assets/moves/abducao-deitado-2.webp'), require('@/assets/moves/abducao-deitado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abducao-deitado-first.webp'), require('@/assets/moves/abducao-deitado-first-lit.webp')],
    still: [require('@/assets/moves/abducao-deitado-still.webp'), require('@/assets/moves/abducao-deitado-still-lit.webp')],
  }),
  'abducao-quatro-apoios': () => ({
    sheets: [
      [require('@/assets/moves/abducao-quatro-apoios.webp'), require('@/assets/moves/abducao-quatro-apoios-lit.webp')],
      [require('@/assets/moves/abducao-quatro-apoios-2.webp'), require('@/assets/moves/abducao-quatro-apoios-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abducao-quatro-apoios-first.webp'), require('@/assets/moves/abducao-quatro-apoios-first-lit.webp')],
    still: [require('@/assets/moves/abducao-quatro-apoios-still.webp'), require('@/assets/moves/abducao-quatro-apoios-still-lit.webp')],
  }),
  'ostra': () => ({
    sheets: [
      [require('@/assets/moves/ostra.webp'), require('@/assets/moves/ostra-lit.webp')],
      [require('@/assets/moves/ostra-2.webp'), require('@/assets/moves/ostra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ostra-first.webp'), require('@/assets/moves/ostra-first-lit.webp')],
    still: [require('@/assets/moves/ostra-still.webp'), require('@/assets/moves/ostra-still-lit.webp')],
  }),
  'caminhada-lateral-com-elastico': () => ({
    sheets: [
      [require('@/assets/moves/caminhada-lateral-com-elastico.webp'), require('@/assets/moves/caminhada-lateral-com-elastico-lit.webp')],
      [require('@/assets/moves/caminhada-lateral-com-elastico-2.webp'), require('@/assets/moves/caminhada-lateral-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/caminhada-lateral-com-elastico-first.webp'), require('@/assets/moves/caminhada-lateral-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/caminhada-lateral-com-elastico-still.webp'), require('@/assets/moves/caminhada-lateral-com-elastico-still-lit.webp')],
  }),
  'cadeira-adutora': () => ({
    sheets: [
      [require('@/assets/moves/cadeira-adutora.webp'), require('@/assets/moves/cadeira-adutora-lit.webp')],
      [require('@/assets/moves/cadeira-adutora-2.webp'), require('@/assets/moves/cadeira-adutora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-adutora-first.webp'), require('@/assets/moves/cadeira-adutora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-adutora-still.webp'), require('@/assets/moves/cadeira-adutora-still-lit.webp')],
  }),
  'aducao-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/aducao-na-polia.webp'), require('@/assets/moves/aducao-na-polia-lit.webp')],
      [require('@/assets/moves/aducao-na-polia-2.webp'), require('@/assets/moves/aducao-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/aducao-na-polia-first.webp'), require('@/assets/moves/aducao-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/aducao-na-polia-still.webp'), require('@/assets/moves/aducao-na-polia-still-lit.webp')],
  }),
  'panturrilha-em-pe': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe.webp'), require('@/assets/moves/panturrilha-em-pe-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-first.webp'), require('@/assets/moves/panturrilha-em-pe-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-still.webp'), require('@/assets/moves/panturrilha-em-pe-still-lit.webp')],
  }),
  'panturrilha-em-pe-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe-com-halteres.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-com-halteres-first.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-com-halteres-still.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-still-lit.webp')],
  }),
  'panturrilha-em-pe-no-smith': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe-no-smith.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-no-smith-first.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-no-smith-still.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-still-lit.webp')],
  }),
  'panturrilha-sentada': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-sentada.webp'), require('@/assets/moves/panturrilha-sentada-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-sentada-first.webp'), require('@/assets/moves/panturrilha-sentada-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-sentada-still.webp'), require('@/assets/moves/panturrilha-sentada-still-lit.webp')],
  }),
  'panturrilha-com-barra': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-com-barra.webp'), require('@/assets/moves/panturrilha-com-barra-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-com-barra-first.webp'), require('@/assets/moves/panturrilha-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-com-barra-still.webp'), require('@/assets/moves/panturrilha-com-barra-still-lit.webp')],
  }),
  'panturrilha-livre': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-livre.webp'), require('@/assets/moves/panturrilha-livre-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-livre-first.webp'), require('@/assets/moves/panturrilha-livre-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-livre-still.webp'), require('@/assets/moves/panturrilha-livre-still-lit.webp')],
  }),
  'panturrilha-unilateral': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-unilateral.webp'), require('@/assets/moves/panturrilha-unilateral-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-unilateral-first.webp'), require('@/assets/moves/panturrilha-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-unilateral-still.webp'), require('@/assets/moves/panturrilha-unilateral-still-lit.webp')],
  }),
  'panturrilha-no-leg-press': () => ({
    sheets: [
      [require('@/assets/moves/panturrilha-no-leg-press.webp'), require('@/assets/moves/panturrilha-no-leg-press-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-no-leg-press-first.webp'), require('@/assets/moves/panturrilha-no-leg-press-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-no-leg-press-still.webp'), require('@/assets/moves/panturrilha-no-leg-press-still-lit.webp')],
  }),
  'abdominal': () => ({
    sheets: [
      [require('@/assets/moves/abdominal.webp'), require('@/assets/moves/abdominal-lit.webp')],
      [require('@/assets/moves/abdominal-2.webp'), require('@/assets/moves/abdominal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-first.webp'), require('@/assets/moves/abdominal-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-still.webp'), require('@/assets/moves/abdominal-still-lit.webp')],
  }),
  'abdominal-na-polia': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-na-polia.webp'), require('@/assets/moves/abdominal-na-polia-lit.webp')],
      [require('@/assets/moves/abdominal-na-polia-2.webp'), require('@/assets/moves/abdominal-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-na-polia-first.webp'), require('@/assets/moves/abdominal-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-na-polia-still.webp'), require('@/assets/moves/abdominal-na-polia-still-lit.webp')],
  }),
  'elevacao-de-pernas': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-pernas.webp'), require('@/assets/moves/elevacao-de-pernas-lit.webp')],
      [require('@/assets/moves/elevacao-de-pernas-2.webp'), require('@/assets/moves/elevacao-de-pernas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-pernas-first.webp'), require('@/assets/moves/elevacao-de-pernas-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-pernas-still.webp'), require('@/assets/moves/elevacao-de-pernas-still-lit.webp')],
  }),
  'prancha': () => ({
    sheets: [
      [require('@/assets/moves/prancha.webp'), require('@/assets/moves/prancha-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-first.webp'), require('@/assets/moves/prancha-first-lit.webp')],
    still: [require('@/assets/moves/prancha-still.webp'), require('@/assets/moves/prancha-still-lit.webp')],
  }),
  'prancha-lateral': () => ({
    sheets: [
      [require('@/assets/moves/prancha-lateral.webp'), require('@/assets/moves/prancha-lateral-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-lateral-first.webp'), require('@/assets/moves/prancha-lateral-first-lit.webp')],
    still: [require('@/assets/moves/prancha-lateral-still.webp'), require('@/assets/moves/prancha-lateral-still-lit.webp')],
  }),
  'prancha-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/prancha-com-carga.webp'), require('@/assets/moves/prancha-com-carga-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-com-carga-first.webp'), require('@/assets/moves/prancha-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/prancha-com-carga-still.webp'), require('@/assets/moves/prancha-com-carga-still-lit.webp')],
  }),
  'prancha-reversa': () => ({
    sheets: [
      [require('@/assets/moves/prancha-reversa.webp'), require('@/assets/moves/prancha-reversa-lit.webp')],
      [require('@/assets/moves/prancha-reversa-2.webp'), require('@/assets/moves/prancha-reversa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-reversa-first.webp'), require('@/assets/moves/prancha-reversa-first-lit.webp')],
    still: [require('@/assets/moves/prancha-reversa-still.webp'), require('@/assets/moves/prancha-reversa-still-lit.webp')],
  }),
  'prancha-com-subida': () => ({
    sheets: [
      [require('@/assets/moves/prancha-com-subida.webp'), require('@/assets/moves/prancha-com-subida-lit.webp')],
      [require('@/assets/moves/prancha-com-subida-2.webp'), require('@/assets/moves/prancha-com-subida-2-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-com-subida-first.webp'), require('@/assets/moves/prancha-com-subida-first-lit.webp')],
    still: [require('@/assets/moves/prancha-com-subida-still.webp'), require('@/assets/moves/prancha-com-subida-still-lit.webp')],
  }),
  'abdominal-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-com-carga.webp'), require('@/assets/moves/abdominal-com-carga-lit.webp')],
      [require('@/assets/moves/abdominal-com-carga-2.webp'), require('@/assets/moves/abdominal-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-com-carga-first.webp'), require('@/assets/moves/abdominal-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-com-carga-still.webp'), require('@/assets/moves/abdominal-com-carga-still-lit.webp')],
  }),
  'abdominal-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-na-maquina.webp'), require('@/assets/moves/abdominal-na-maquina-lit.webp')],
      [require('@/assets/moves/abdominal-na-maquina-2.webp'), require('@/assets/moves/abdominal-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-na-maquina-first.webp'), require('@/assets/moves/abdominal-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-na-maquina-still.webp'), require('@/assets/moves/abdominal-na-maquina-still-lit.webp')],
  }),
  'abdominal-declinado': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-declinado.webp'), require('@/assets/moves/abdominal-declinado-lit.webp')],
      [require('@/assets/moves/abdominal-declinado-2.webp'), require('@/assets/moves/abdominal-declinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-declinado-first.webp'), require('@/assets/moves/abdominal-declinado-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-declinado-still.webp'), require('@/assets/moves/abdominal-declinado-still-lit.webp')],
  }),
  'abdominal-bicicleta': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-bicicleta.webp'), require('@/assets/moves/abdominal-bicicleta-lit.webp')],
      [require('@/assets/moves/abdominal-bicicleta-2.webp'), require('@/assets/moves/abdominal-bicicleta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-bicicleta-first.webp'), require('@/assets/moves/abdominal-bicicleta-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-bicicleta-still.webp'), require('@/assets/moves/abdominal-bicicleta-still-lit.webp')],
    loop: 32,
    turns: 8,
  }),
  'abdominal-infra': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-infra.webp'), require('@/assets/moves/abdominal-infra-lit.webp')],
      [require('@/assets/moves/abdominal-infra-2.webp'), require('@/assets/moves/abdominal-infra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-infra-first.webp'), require('@/assets/moves/abdominal-infra-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-infra-still.webp'), require('@/assets/moves/abdominal-infra-still-lit.webp')],
  }),
  'abdominal-obliquo': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-obliquo.webp'), require('@/assets/moves/abdominal-obliquo-lit.webp')],
      [require('@/assets/moves/abdominal-obliquo-2.webp'), require('@/assets/moves/abdominal-obliquo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-obliquo-first.webp'), require('@/assets/moves/abdominal-obliquo-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-obliquo-still.webp'), require('@/assets/moves/abdominal-obliquo-still-lit.webp')],
  }),
  'abdominal-canivete': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-canivete.webp'), require('@/assets/moves/abdominal-canivete-lit.webp')],
      [require('@/assets/moves/abdominal-canivete-2.webp'), require('@/assets/moves/abdominal-canivete-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-canivete-first.webp'), require('@/assets/moves/abdominal-canivete-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-canivete-still.webp'), require('@/assets/moves/abdominal-canivete-still-lit.webp')],
  }),
  'abdominal-tesoura': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-tesoura.webp'), require('@/assets/moves/abdominal-tesoura-lit.webp')],
      [require('@/assets/moves/abdominal-tesoura-2.webp'), require('@/assets/moves/abdominal-tesoura-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-tesoura-first.webp'), require('@/assets/moves/abdominal-tesoura-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-tesoura-still.webp'), require('@/assets/moves/abdominal-tesoura-still-lit.webp')],
  }),
  'abdominal-remador': () => ({
    sheets: [
      [require('@/assets/moves/abdominal-remador.webp'), require('@/assets/moves/abdominal-remador-lit.webp')],
      [require('@/assets/moves/abdominal-remador-2.webp'), require('@/assets/moves/abdominal-remador-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-remador-first.webp'), require('@/assets/moves/abdominal-remador-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-remador-still.webp'), require('@/assets/moves/abdominal-remador-still-lit.webp')],
  }),
  'elevacao-de-pernas-deitado': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-pernas-deitado.webp'), require('@/assets/moves/elevacao-de-pernas-deitado-lit.webp')],
      [require('@/assets/moves/elevacao-de-pernas-deitado-2.webp'), require('@/assets/moves/elevacao-de-pernas-deitado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-pernas-deitado-first.webp'), require('@/assets/moves/elevacao-de-pernas-deitado-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-pernas-deitado-still.webp'), require('@/assets/moves/elevacao-de-pernas-deitado-still-lit.webp')],
  }),
  'elevacao-de-joelhos-deitado': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-joelhos-deitado.webp'), require('@/assets/moves/elevacao-de-joelhos-deitado-lit.webp')],
      [require('@/assets/moves/elevacao-de-joelhos-deitado-2.webp'), require('@/assets/moves/elevacao-de-joelhos-deitado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-joelhos-deitado-first.webp'), require('@/assets/moves/elevacao-de-joelhos-deitado-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-joelhos-deitado-still.webp'), require('@/assets/moves/elevacao-de-joelhos-deitado-still-lit.webp')],
  }),
  'elevacao-de-joelhos-na-barra': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-joelhos-na-barra.webp'), require('@/assets/moves/elevacao-de-joelhos-na-barra-lit.webp')],
      [require('@/assets/moves/elevacao-de-joelhos-na-barra-2.webp'), require('@/assets/moves/elevacao-de-joelhos-na-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-joelhos-na-barra-first.webp'), require('@/assets/moves/elevacao-de-joelhos-na-barra-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-joelhos-na-barra-still.webp'), require('@/assets/moves/elevacao-de-joelhos-na-barra-still-lit.webp')],
  }),
  'elevacao-de-joelhos-na-paralela': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-joelhos-na-paralela.webp'), require('@/assets/moves/elevacao-de-joelhos-na-paralela-lit.webp')],
      [require('@/assets/moves/elevacao-de-joelhos-na-paralela-2.webp'), require('@/assets/moves/elevacao-de-joelhos-na-paralela-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-joelhos-na-paralela-first.webp'), require('@/assets/moves/elevacao-de-joelhos-na-paralela-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-joelhos-na-paralela-still.webp'), require('@/assets/moves/elevacao-de-joelhos-na-paralela-still-lit.webp')],
  }),
  'elevacao-de-pernas-na-paralela': () => ({
    sheets: [
      [require('@/assets/moves/elevacao-de-pernas-na-paralela.webp'), require('@/assets/moves/elevacao-de-pernas-na-paralela-lit.webp')],
      [require('@/assets/moves/elevacao-de-pernas-na-paralela-2.webp'), require('@/assets/moves/elevacao-de-pernas-na-paralela-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-pernas-na-paralela-first.webp'), require('@/assets/moves/elevacao-de-pernas-na-paralela-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-pernas-na-paralela-still.webp'), require('@/assets/moves/elevacao-de-pernas-na-paralela-still-lit.webp')],
  }),
  'roda-abdominal': () => ({
    sheets: [
      [require('@/assets/moves/roda-abdominal.webp'), require('@/assets/moves/roda-abdominal-lit.webp')],
      [require('@/assets/moves/roda-abdominal-2.webp'), require('@/assets/moves/roda-abdominal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/roda-abdominal-first.webp'), require('@/assets/moves/roda-abdominal-first-lit.webp')],
    still: [require('@/assets/moves/roda-abdominal-still.webp'), require('@/assets/moves/roda-abdominal-still-lit.webp')],
    down: true,
  }),
  'giro-russo': () => ({
    sheets: [
      [require('@/assets/moves/giro-russo.webp'), require('@/assets/moves/giro-russo-lit.webp')],
      [require('@/assets/moves/giro-russo-2.webp'), require('@/assets/moves/giro-russo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/giro-russo-first.webp'), require('@/assets/moves/giro-russo-first-lit.webp')],
    still: [require('@/assets/moves/giro-russo-still.webp'), require('@/assets/moves/giro-russo-still-lit.webp')],
  }),
  'giro-russo-com-carga': () => ({
    sheets: [
      [require('@/assets/moves/giro-russo-com-carga.webp'), require('@/assets/moves/giro-russo-com-carga-lit.webp')],
      [require('@/assets/moves/giro-russo-com-carga-2.webp'), require('@/assets/moves/giro-russo-com-carga-2-lit.webp')],
    ],
    first: [require('@/assets/moves/giro-russo-com-carga-first.webp'), require('@/assets/moves/giro-russo-com-carga-first-lit.webp')],
    still: [require('@/assets/moves/giro-russo-com-carga-still.webp'), require('@/assets/moves/giro-russo-com-carga-still-lit.webp')],
  }),
  'toque-nos-calcanhares': () => ({
    sheets: [
      [require('@/assets/moves/toque-nos-calcanhares.webp'), require('@/assets/moves/toque-nos-calcanhares-lit.webp')],
      [require('@/assets/moves/toque-nos-calcanhares-2.webp'), require('@/assets/moves/toque-nos-calcanhares-2-lit.webp')],
    ],
    first: [require('@/assets/moves/toque-nos-calcanhares-first.webp'), require('@/assets/moves/toque-nos-calcanhares-first-lit.webp')],
    still: [require('@/assets/moves/toque-nos-calcanhares-still.webp'), require('@/assets/moves/toque-nos-calcanhares-still-lit.webp')],
  }),
  'toque-nos-pes': () => ({
    sheets: [
      [require('@/assets/moves/toque-nos-pes.webp'), require('@/assets/moves/toque-nos-pes-lit.webp')],
      [require('@/assets/moves/toque-nos-pes-2.webp'), require('@/assets/moves/toque-nos-pes-2-lit.webp')],
    ],
    first: [require('@/assets/moves/toque-nos-pes-first.webp'), require('@/assets/moves/toque-nos-pes-first-lit.webp')],
    still: [require('@/assets/moves/toque-nos-pes-still.webp'), require('@/assets/moves/toque-nos-pes-still-lit.webp')],
  }),
  'dead-bug': () => ({
    sheets: [
      [require('@/assets/moves/dead-bug.webp'), require('@/assets/moves/dead-bug-lit.webp')],
      [require('@/assets/moves/dead-bug-2.webp'), require('@/assets/moves/dead-bug-2-lit.webp')],
    ],
    first: [require('@/assets/moves/dead-bug-first.webp'), require('@/assets/moves/dead-bug-first-lit.webp')],
    still: [require('@/assets/moves/dead-bug-still.webp'), require('@/assets/moves/dead-bug-still-lit.webp')],
  }),
  'bird-dog': () => ({
    sheets: [
      [require('@/assets/moves/bird-dog.webp'), require('@/assets/moves/bird-dog-lit.webp')],
      [require('@/assets/moves/bird-dog-2.webp'), require('@/assets/moves/bird-dog-2-lit.webp')],
    ],
    first: [require('@/assets/moves/bird-dog-first.webp'), require('@/assets/moves/bird-dog-first-lit.webp')],
    still: [require('@/assets/moves/bird-dog-still.webp'), require('@/assets/moves/bird-dog-still-lit.webp')],
  }),
  'hollow-hold': () => ({
    sheets: [
      [require('@/assets/moves/hollow-hold.webp'), require('@/assets/moves/hollow-hold-lit.webp')],
    ],
    first: [require('@/assets/moves/hollow-hold-first.webp'), require('@/assets/moves/hollow-hold-first-lit.webp')],
    still: [require('@/assets/moves/hollow-hold-still.webp'), require('@/assets/moves/hollow-hold-still-lit.webp')],
  }),
  'hollow-rock': () => ({
    sheets: [
      [require('@/assets/moves/hollow-rock.webp'), require('@/assets/moves/hollow-rock-lit.webp')],
      [require('@/assets/moves/hollow-rock-2.webp'), require('@/assets/moves/hollow-rock-2-lit.webp')],
    ],
    first: [require('@/assets/moves/hollow-rock-first.webp'), require('@/assets/moves/hollow-rock-first-lit.webp')],
    still: [require('@/assets/moves/hollow-rock-still.webp'), require('@/assets/moves/hollow-rock-still-lit.webp')],
  }),
  'dragon-flag': () => ({
    sheets: [
      [require('@/assets/moves/dragon-flag.webp'), require('@/assets/moves/dragon-flag-lit.webp')],
      [require('@/assets/moves/dragon-flag-2.webp'), require('@/assets/moves/dragon-flag-2-lit.webp')],
    ],
    first: [require('@/assets/moves/dragon-flag-first.webp'), require('@/assets/moves/dragon-flag-first-lit.webp')],
    still: [require('@/assets/moves/dragon-flag-still.webp'), require('@/assets/moves/dragon-flag-still-lit.webp')],
  }),
  'l-sit': () => ({
    sheets: [
      [require('@/assets/moves/l-sit.webp'), require('@/assets/moves/l-sit-lit.webp')],
    ],
    first: [require('@/assets/moves/l-sit-first.webp'), require('@/assets/moves/l-sit-first-lit.webp')],
    still: [require('@/assets/moves/l-sit-still.webp'), require('@/assets/moves/l-sit-still-lit.webp')],
  }),
  'lenhador-na-polia-alta': () => ({
    sheets: [
      [require('@/assets/moves/lenhador-na-polia-alta.webp'), require('@/assets/moves/lenhador-na-polia-alta-lit.webp')],
      [require('@/assets/moves/lenhador-na-polia-alta-2.webp'), require('@/assets/moves/lenhador-na-polia-alta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/lenhador-na-polia-alta-first.webp'), require('@/assets/moves/lenhador-na-polia-alta-first-lit.webp')],
    still: [require('@/assets/moves/lenhador-na-polia-alta-still.webp'), require('@/assets/moves/lenhador-na-polia-alta-still-lit.webp')],
  }),
  'lenhador-na-polia-baixa': () => ({
    sheets: [
      [require('@/assets/moves/lenhador-na-polia-baixa.webp'), require('@/assets/moves/lenhador-na-polia-baixa-lit.webp')],
      [require('@/assets/moves/lenhador-na-polia-baixa-2.webp'), require('@/assets/moves/lenhador-na-polia-baixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/lenhador-na-polia-baixa-first.webp'), require('@/assets/moves/lenhador-na-polia-baixa-first-lit.webp')],
    still: [require('@/assets/moves/lenhador-na-polia-baixa-still.webp'), require('@/assets/moves/lenhador-na-polia-baixa-still-lit.webp')],
  }),
  'pallof': () => ({
    sheets: [
      [require('@/assets/moves/pallof.webp'), require('@/assets/moves/pallof-lit.webp')],
      [require('@/assets/moves/pallof-2.webp'), require('@/assets/moves/pallof-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pallof-first.webp'), require('@/assets/moves/pallof-first-lit.webp')],
    still: [require('@/assets/moves/pallof-still.webp'), require('@/assets/moves/pallof-still-lit.webp')],
  }),
  'rotacao-de-tronco-na-maquina': () => ({
    sheets: [
      [require('@/assets/moves/rotacao-de-tronco-na-maquina.webp'), require('@/assets/moves/rotacao-de-tronco-na-maquina-lit.webp')],
      [require('@/assets/moves/rotacao-de-tronco-na-maquina-2.webp'), require('@/assets/moves/rotacao-de-tronco-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rotacao-de-tronco-na-maquina-first.webp'), require('@/assets/moves/rotacao-de-tronco-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/rotacao-de-tronco-na-maquina-still.webp'), require('@/assets/moves/rotacao-de-tronco-na-maquina-still-lit.webp')],
  }),
  'rotacao-na-landmine': () => ({
    sheets: [
      [require('@/assets/moves/rotacao-na-landmine.webp'), require('@/assets/moves/rotacao-na-landmine-lit.webp')],
      [require('@/assets/moves/rotacao-na-landmine-2.webp'), require('@/assets/moves/rotacao-na-landmine-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rotacao-na-landmine-first.webp'), require('@/assets/moves/rotacao-na-landmine-first-lit.webp')],
    still: [require('@/assets/moves/rotacao-na-landmine-still.webp'), require('@/assets/moves/rotacao-na-landmine-still-lit.webp')],
  }),
  'inclinacao-lateral': () => ({
    sheets: [
      [require('@/assets/moves/inclinacao-lateral.webp'), require('@/assets/moves/inclinacao-lateral-lit.webp')],
      [require('@/assets/moves/inclinacao-lateral-2.webp'), require('@/assets/moves/inclinacao-lateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/inclinacao-lateral-first.webp'), require('@/assets/moves/inclinacao-lateral-first-lit.webp')],
    still: [require('@/assets/moves/inclinacao-lateral-still.webp'), require('@/assets/moves/inclinacao-lateral-still-lit.webp')],
  }),
  'canivete-na-fita': () => ({
    sheets: [
      [require('@/assets/moves/canivete-na-fita.webp'), require('@/assets/moves/canivete-na-fita-lit.webp')],
      [require('@/assets/moves/canivete-na-fita-2.webp'), require('@/assets/moves/canivete-na-fita-2-lit.webp')],
    ],
    first: [require('@/assets/moves/canivete-na-fita-first.webp'), require('@/assets/moves/canivete-na-fita-first-lit.webp')],
    still: [require('@/assets/moves/canivete-na-fita-still.webp'), require('@/assets/moves/canivete-na-fita-still-lit.webp')],
  }),
  'barra-fixa-com-kipping': () => ({
    sheets: [
      [require('@/assets/moves/barra-fixa-com-kipping.webp'), require('@/assets/moves/barra-fixa-com-kipping-lit.webp')],
      [require('@/assets/moves/barra-fixa-com-kipping-2.webp'), require('@/assets/moves/barra-fixa-com-kipping-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-com-kipping-first.webp'), require('@/assets/moves/barra-fixa-com-kipping-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-com-kipping-still.webp'), require('@/assets/moves/barra-fixa-com-kipping-still-lit.webp')],
  }),
  'burpee': () => ({
    sheets: [
      [require('@/assets/moves/burpee.webp'), require('@/assets/moves/burpee-lit.webp')],
      [require('@/assets/moves/burpee-2.webp'), require('@/assets/moves/burpee-2-lit.webp')],
      [require('@/assets/moves/burpee-3.webp'), require('@/assets/moves/burpee-3-lit.webp')],
    ],
    first: [require('@/assets/moves/burpee-first.webp'), require('@/assets/moves/burpee-first-lit.webp')],
    still: [require('@/assets/moves/burpee-still.webp'), require('@/assets/moves/burpee-still-lit.webp')],
  }),
  'burpee-sobre-a-barra': () => ({
    sheets: [
      [require('@/assets/moves/burpee-sobre-a-barra.webp'), require('@/assets/moves/burpee-sobre-a-barra-lit.webp')],
      [require('@/assets/moves/burpee-sobre-a-barra-2.webp'), require('@/assets/moves/burpee-sobre-a-barra-2-lit.webp')],
      [require('@/assets/moves/burpee-sobre-a-barra-3.webp'), require('@/assets/moves/burpee-sobre-a-barra-3-lit.webp')],
    ],
    first: [require('@/assets/moves/burpee-sobre-a-barra-first.webp'), require('@/assets/moves/burpee-sobre-a-barra-first-lit.webp')],
    still: [require('@/assets/moves/burpee-sobre-a-barra-still.webp'), require('@/assets/moves/burpee-sobre-a-barra-still-lit.webp')],
  }),
  'thruster': () => ({
    sheets: [
      [require('@/assets/moves/thruster.webp'), require('@/assets/moves/thruster-lit.webp')],
      [require('@/assets/moves/thruster-2.webp'), require('@/assets/moves/thruster-2-lit.webp')],
    ],
    first: [require('@/assets/moves/thruster-first.webp'), require('@/assets/moves/thruster-first-lit.webp')],
    still: [require('@/assets/moves/thruster-still.webp'), require('@/assets/moves/thruster-still-lit.webp')],
  }),
  'thruster-com-halteres': () => ({
    sheets: [
      [require('@/assets/moves/thruster-com-halteres.webp'), require('@/assets/moves/thruster-com-halteres-lit.webp')],
      [require('@/assets/moves/thruster-com-halteres-2.webp'), require('@/assets/moves/thruster-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/thruster-com-halteres-first.webp'), require('@/assets/moves/thruster-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/thruster-com-halteres-still.webp'), require('@/assets/moves/thruster-com-halteres-still-lit.webp')],
  }),
  'thruster-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/thruster-com-kettlebell.webp'), require('@/assets/moves/thruster-com-kettlebell-lit.webp')],
      [require('@/assets/moves/thruster-com-kettlebell-2.webp'), require('@/assets/moves/thruster-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/thruster-com-kettlebell-first.webp'), require('@/assets/moves/thruster-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/thruster-com-kettlebell-still.webp'), require('@/assets/moves/thruster-com-kettlebell-still-lit.webp')],
  }),
  'agachamento-com-desenvolvimento-na-landmine': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine.webp'), require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-lit.webp')],
      [require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-2.webp'), require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-first.webp'), require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-still.webp'), require('@/assets/moves/agachamento-com-desenvolvimento-na-landmine-still-lit.webp')],
  }),
  'agachamento': () => ({
    sheets: [
      [require('@/assets/moves/agachamento.webp'), require('@/assets/moves/agachamento-lit.webp')],
      [require('@/assets/moves/agachamento-2.webp'), require('@/assets/moves/agachamento-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-first.webp'), require('@/assets/moves/agachamento-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-still.webp'), require('@/assets/moves/agachamento-still-lit.webp')],
    down: true,
  }),
  'agachamento-com-salto': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-com-salto.webp'), require('@/assets/moves/agachamento-com-salto-lit.webp')],
      [require('@/assets/moves/agachamento-com-salto-2.webp'), require('@/assets/moves/agachamento-com-salto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-salto-first.webp'), require('@/assets/moves/agachamento-com-salto-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-salto-still.webp'), require('@/assets/moves/agachamento-com-salto-still-lit.webp')],
  }),
  'salto-sapo': () => ({
    sheets: [
      [require('@/assets/moves/salto-sapo.webp'), require('@/assets/moves/salto-sapo-lit.webp')],
      [require('@/assets/moves/salto-sapo-2.webp'), require('@/assets/moves/salto-sapo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/salto-sapo-first.webp'), require('@/assets/moves/salto-sapo-first-lit.webp')],
    still: [require('@/assets/moves/salto-sapo-still.webp'), require('@/assets/moves/salto-sapo-still-lit.webp')],
  }),
  'agachamento-overhead': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-overhead.webp'), require('@/assets/moves/agachamento-overhead-lit.webp')],
      [require('@/assets/moves/agachamento-overhead-2.webp'), require('@/assets/moves/agachamento-overhead-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-overhead-first.webp'), require('@/assets/moves/agachamento-overhead-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-overhead-still.webp'), require('@/assets/moves/agachamento-overhead-still-lit.webp')],
    down: true,
  }),
  'agachamento-pistola': () => ({
    sheets: [
      [require('@/assets/moves/agachamento-pistola.webp'), require('@/assets/moves/agachamento-pistola-lit.webp')],
      [require('@/assets/moves/agachamento-pistola-2.webp'), require('@/assets/moves/agachamento-pistola-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-pistola-first.webp'), require('@/assets/moves/agachamento-pistola-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-pistola-still.webp'), require('@/assets/moves/agachamento-pistola-still-lit.webp')],
    down: true,
  }),
  'afundo': () => ({
    sheets: [
      [require('@/assets/moves/afundo.webp'), require('@/assets/moves/afundo-lit.webp')],
      [require('@/assets/moves/afundo-2.webp'), require('@/assets/moves/afundo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-first.webp'), require('@/assets/moves/afundo-first-lit.webp')],
    still: [require('@/assets/moves/afundo-still.webp'), require('@/assets/moves/afundo-still-lit.webp')],
    down: true,
  }),
  'afundo-com-salto': () => ({
    sheets: [
      [require('@/assets/moves/afundo-com-salto.webp'), require('@/assets/moves/afundo-com-salto-lit.webp')],
      [require('@/assets/moves/afundo-com-salto-2.webp'), require('@/assets/moves/afundo-com-salto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-salto-first.webp'), require('@/assets/moves/afundo-com-salto-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-salto-still.webp'), require('@/assets/moves/afundo-com-salto-still-lit.webp')],
  }),
  'afundo-com-halteres-acima-da-cabeca': () => ({
    sheets: [
      [require('@/assets/moves/afundo-com-halteres-acima-da-cabeca.webp'), require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-lit.webp')],
      [require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-2.webp'), require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-first.webp'), require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-still.webp'), require('@/assets/moves/afundo-com-halteres-acima-da-cabeca-still-lit.webp')],
    down: true,
  }),
  'wall-ball': () => ({
    sheets: [
      [require('@/assets/moves/wall-ball.webp'), require('@/assets/moves/wall-ball-lit.webp')],
      [require('@/assets/moves/wall-ball-2.webp'), require('@/assets/moves/wall-ball-2-lit.webp')],
    ],
    first: [require('@/assets/moves/wall-ball-first.webp'), require('@/assets/moves/wall-ball-first-lit.webp')],
    still: [require('@/assets/moves/wall-ball-still.webp'), require('@/assets/moves/wall-ball-still-lit.webp')],
  }),
  'ball-slam': () => ({
    sheets: [
      [require('@/assets/moves/ball-slam.webp'), require('@/assets/moves/ball-slam-lit.webp')],
      [require('@/assets/moves/ball-slam-2.webp'), require('@/assets/moves/ball-slam-2-lit.webp')],
    ],
    first: [require('@/assets/moves/ball-slam-first.webp'), require('@/assets/moves/ball-slam-first-lit.webp')],
    still: [require('@/assets/moves/ball-slam-still.webp'), require('@/assets/moves/ball-slam-still-lit.webp')],
  }),
  'kettlebell-swing': () => ({
    sheets: [
      [require('@/assets/moves/kettlebell-swing.webp'), require('@/assets/moves/kettlebell-swing-lit.webp')],
      [require('@/assets/moves/kettlebell-swing-2.webp'), require('@/assets/moves/kettlebell-swing-2-lit.webp')],
    ],
    first: [require('@/assets/moves/kettlebell-swing-first.webp'), require('@/assets/moves/kettlebell-swing-first-lit.webp')],
    still: [require('@/assets/moves/kettlebell-swing-still.webp'), require('@/assets/moves/kettlebell-swing-still-lit.webp')],
  }),
  'box-jump': () => ({
    sheets: [
      [require('@/assets/moves/box-jump.webp'), require('@/assets/moves/box-jump-lit.webp')],
      [require('@/assets/moves/box-jump-2.webp'), require('@/assets/moves/box-jump-2-lit.webp')],
      [require('@/assets/moves/box-jump-3.webp'), require('@/assets/moves/box-jump-3-lit.webp')],
    ],
    first: [require('@/assets/moves/box-jump-first.webp'), require('@/assets/moves/box-jump-first-lit.webp')],
    still: [require('@/assets/moves/box-jump-still.webp'), require('@/assets/moves/box-jump-still-lit.webp')],
  }),
  'box-jump-lateral': () => ({
    sheets: [
      [require('@/assets/moves/box-jump-lateral.webp'), require('@/assets/moves/box-jump-lateral-lit.webp')],
      [require('@/assets/moves/box-jump-lateral-2.webp'), require('@/assets/moves/box-jump-lateral-2-lit.webp')],
      [require('@/assets/moves/box-jump-lateral-3.webp'), require('@/assets/moves/box-jump-lateral-3-lit.webp')],
    ],
    first: [require('@/assets/moves/box-jump-lateral-first.webp'), require('@/assets/moves/box-jump-lateral-first-lit.webp')],
    still: [require('@/assets/moves/box-jump-lateral-still.webp'), require('@/assets/moves/box-jump-lateral-still-lit.webp')],
  }),
  'double-under': () => ({
    sheets: [
      [require('@/assets/moves/double-under.webp'), require('@/assets/moves/double-under-lit.webp')],
    ],
    first: [require('@/assets/moves/double-under-first.webp'), require('@/assets/moves/double-under-first-lit.webp')],
    still: [require('@/assets/moves/double-under-still.webp'), require('@/assets/moves/double-under-still-lit.webp')],
    loop: 24,
    turns: 16,
  }),
  'pular-corda': () => ({
    sheets: [
      [require('@/assets/moves/pular-corda.webp'), require('@/assets/moves/pular-corda-lit.webp')],
    ],
    first: [require('@/assets/moves/pular-corda-first.webp'), require('@/assets/moves/pular-corda-first-lit.webp')],
    still: [require('@/assets/moves/pular-corda-still.webp'), require('@/assets/moves/pular-corda-still-lit.webp')],
    loop: 24,
    turns: 22,
  }),
  'toes-to-bar': () => ({
    sheets: [
      [require('@/assets/moves/toes-to-bar.webp'), require('@/assets/moves/toes-to-bar-lit.webp')],
      [require('@/assets/moves/toes-to-bar-2.webp'), require('@/assets/moves/toes-to-bar-2-lit.webp')],
      [require('@/assets/moves/toes-to-bar-3.webp'), require('@/assets/moves/toes-to-bar-3-lit.webp')],
    ],
    first: [require('@/assets/moves/toes-to-bar-first.webp'), require('@/assets/moves/toes-to-bar-first-lit.webp')],
    still: [require('@/assets/moves/toes-to-bar-still.webp'), require('@/assets/moves/toes-to-bar-still-lit.webp')],
  }),
  'muscle-up': () => ({
    sheets: [
      [require('@/assets/moves/muscle-up.webp'), require('@/assets/moves/muscle-up-lit.webp')],
      [require('@/assets/moves/muscle-up-2.webp'), require('@/assets/moves/muscle-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/muscle-up-first.webp'), require('@/assets/moves/muscle-up-first-lit.webp')],
    still: [require('@/assets/moves/muscle-up-still.webp'), require('@/assets/moves/muscle-up-still-lit.webp')],
  }),
  'handstand-push-up': () => ({
    sheets: [
      [require('@/assets/moves/handstand-push-up.webp'), require('@/assets/moves/handstand-push-up-lit.webp')],
      [require('@/assets/moves/handstand-push-up-2.webp'), require('@/assets/moves/handstand-push-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/handstand-push-up-first.webp'), require('@/assets/moves/handstand-push-up-first-lit.webp')],
    still: [require('@/assets/moves/handstand-push-up-still.webp'), require('@/assets/moves/handstand-push-up-still-lit.webp')],
  }),
  'snatch': () => ({
    sheets: [
      [require('@/assets/moves/snatch.webp'), require('@/assets/moves/snatch-lit.webp')],
      [require('@/assets/moves/snatch-2.webp'), require('@/assets/moves/snatch-2-lit.webp')],
      [require('@/assets/moves/snatch-3.webp'), require('@/assets/moves/snatch-3-lit.webp')],
    ],
    first: [require('@/assets/moves/snatch-first.webp'), require('@/assets/moves/snatch-first-lit.webp')],
    still: [require('@/assets/moves/snatch-still.webp'), require('@/assets/moves/snatch-still-lit.webp')],
  }),
  'power-snatch': () => ({
    sheets: [
      [require('@/assets/moves/power-snatch.webp'), require('@/assets/moves/power-snatch-lit.webp')],
      [require('@/assets/moves/power-snatch-2.webp'), require('@/assets/moves/power-snatch-2-lit.webp')],
      [require('@/assets/moves/power-snatch-3.webp'), require('@/assets/moves/power-snatch-3-lit.webp')],
    ],
    first: [require('@/assets/moves/power-snatch-first.webp'), require('@/assets/moves/power-snatch-first-lit.webp')],
    still: [require('@/assets/moves/power-snatch-still.webp'), require('@/assets/moves/power-snatch-still-lit.webp')],
  }),
  'hang-snatch': () => ({
    sheets: [
      [require('@/assets/moves/hang-snatch.webp'), require('@/assets/moves/hang-snatch-lit.webp')],
      [require('@/assets/moves/hang-snatch-2.webp'), require('@/assets/moves/hang-snatch-2-lit.webp')],
      [require('@/assets/moves/hang-snatch-3.webp'), require('@/assets/moves/hang-snatch-3-lit.webp')],
    ],
    first: [require('@/assets/moves/hang-snatch-first.webp'), require('@/assets/moves/hang-snatch-first-lit.webp')],
    still: [require('@/assets/moves/hang-snatch-still.webp'), require('@/assets/moves/hang-snatch-still-lit.webp')],
  }),
  'snatch-com-halter': () => ({
    sheets: [
      [require('@/assets/moves/snatch-com-halter.webp'), require('@/assets/moves/snatch-com-halter-lit.webp')],
      [require('@/assets/moves/snatch-com-halter-2.webp'), require('@/assets/moves/snatch-com-halter-2-lit.webp')],
      [require('@/assets/moves/snatch-com-halter-3.webp'), require('@/assets/moves/snatch-com-halter-3-lit.webp')],
    ],
    first: [require('@/assets/moves/snatch-com-halter-first.webp'), require('@/assets/moves/snatch-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/snatch-com-halter-still.webp'), require('@/assets/moves/snatch-com-halter-still-lit.webp')],
  }),
  'snatch-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/snatch-com-kettlebell.webp'), require('@/assets/moves/snatch-com-kettlebell-lit.webp')],
      [require('@/assets/moves/snatch-com-kettlebell-2.webp'), require('@/assets/moves/snatch-com-kettlebell-2-lit.webp')],
      [require('@/assets/moves/snatch-com-kettlebell-3.webp'), require('@/assets/moves/snatch-com-kettlebell-3-lit.webp')],
    ],
    first: [require('@/assets/moves/snatch-com-kettlebell-first.webp'), require('@/assets/moves/snatch-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/snatch-com-kettlebell-still.webp'), require('@/assets/moves/snatch-com-kettlebell-still-lit.webp')],
  }),
  'clean': () => ({
    sheets: [
      [require('@/assets/moves/clean.webp'), require('@/assets/moves/clean-lit.webp')],
      [require('@/assets/moves/clean-2.webp'), require('@/assets/moves/clean-2-lit.webp')],
      [require('@/assets/moves/clean-3.webp'), require('@/assets/moves/clean-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-first.webp'), require('@/assets/moves/clean-first-lit.webp')],
    still: [require('@/assets/moves/clean-still.webp'), require('@/assets/moves/clean-still-lit.webp')],
  }),
  'power-clean': () => ({
    sheets: [
      [require('@/assets/moves/power-clean.webp'), require('@/assets/moves/power-clean-lit.webp')],
      [require('@/assets/moves/power-clean-2.webp'), require('@/assets/moves/power-clean-2-lit.webp')],
      [require('@/assets/moves/power-clean-3.webp'), require('@/assets/moves/power-clean-3-lit.webp')],
    ],
    first: [require('@/assets/moves/power-clean-first.webp'), require('@/assets/moves/power-clean-first-lit.webp')],
    still: [require('@/assets/moves/power-clean-still.webp'), require('@/assets/moves/power-clean-still-lit.webp')],
  }),
  'hang-clean': () => ({
    sheets: [
      [require('@/assets/moves/hang-clean.webp'), require('@/assets/moves/hang-clean-lit.webp')],
      [require('@/assets/moves/hang-clean-2.webp'), require('@/assets/moves/hang-clean-2-lit.webp')],
      [require('@/assets/moves/hang-clean-3.webp'), require('@/assets/moves/hang-clean-3-lit.webp')],
    ],
    first: [require('@/assets/moves/hang-clean-first.webp'), require('@/assets/moves/hang-clean-first-lit.webp')],
    still: [require('@/assets/moves/hang-clean-still.webp'), require('@/assets/moves/hang-clean-still-lit.webp')],
  }),
  'clean-com-kettlebell': () => ({
    sheets: [
      [require('@/assets/moves/clean-com-kettlebell.webp'), require('@/assets/moves/clean-com-kettlebell-lit.webp')],
      [require('@/assets/moves/clean-com-kettlebell-2.webp'), require('@/assets/moves/clean-com-kettlebell-2-lit.webp')],
      [require('@/assets/moves/clean-com-kettlebell-3.webp'), require('@/assets/moves/clean-com-kettlebell-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-com-kettlebell-first.webp'), require('@/assets/moves/clean-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/clean-com-kettlebell-still.webp'), require('@/assets/moves/clean-com-kettlebell-still-lit.webp')],
  }),
  'clean-pull': () => ({
    sheets: [
      [require('@/assets/moves/clean-pull.webp'), require('@/assets/moves/clean-pull-lit.webp')],
      [require('@/assets/moves/clean-pull-2.webp'), require('@/assets/moves/clean-pull-2-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-pull-first.webp'), require('@/assets/moves/clean-pull-first-lit.webp')],
    still: [require('@/assets/moves/clean-pull-still.webp'), require('@/assets/moves/clean-pull-still-lit.webp')],
  }),
  'high-pull': () => ({
    sheets: [
      [require('@/assets/moves/high-pull.webp'), require('@/assets/moves/high-pull-lit.webp')],
      [require('@/assets/moves/high-pull-2.webp'), require('@/assets/moves/high-pull-2-lit.webp')],
    ],
    first: [require('@/assets/moves/high-pull-first.webp'), require('@/assets/moves/high-pull-first-lit.webp')],
    still: [require('@/assets/moves/high-pull-still.webp'), require('@/assets/moves/high-pull-still-lit.webp')],
  }),
  'jump-shrug': () => ({
    sheets: [
      [require('@/assets/moves/jump-shrug.webp'), require('@/assets/moves/jump-shrug-lit.webp')],
      [require('@/assets/moves/jump-shrug-2.webp'), require('@/assets/moves/jump-shrug-2-lit.webp')],
    ],
    first: [require('@/assets/moves/jump-shrug-first.webp'), require('@/assets/moves/jump-shrug-first-lit.webp')],
    still: [require('@/assets/moves/jump-shrug-still.webp'), require('@/assets/moves/jump-shrug-still-lit.webp')],
  }),
  'clean-and-jerk': () => ({
    sheets: [
      [require('@/assets/moves/clean-and-jerk.webp'), require('@/assets/moves/clean-and-jerk-lit.webp')],
      [require('@/assets/moves/clean-and-jerk-2.webp'), require('@/assets/moves/clean-and-jerk-2-lit.webp')],
      [require('@/assets/moves/clean-and-jerk-3.webp'), require('@/assets/moves/clean-and-jerk-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-and-jerk-first.webp'), require('@/assets/moves/clean-and-jerk-first-lit.webp')],
    still: [require('@/assets/moves/clean-and-jerk-still.webp'), require('@/assets/moves/clean-and-jerk-still-lit.webp')],
  }),
  'clean-and-press': () => ({
    sheets: [
      [require('@/assets/moves/clean-and-press.webp'), require('@/assets/moves/clean-and-press-lit.webp')],
      [require('@/assets/moves/clean-and-press-2.webp'), require('@/assets/moves/clean-and-press-2-lit.webp')],
      [require('@/assets/moves/clean-and-press-3.webp'), require('@/assets/moves/clean-and-press-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-and-press-first.webp'), require('@/assets/moves/clean-and-press-first-lit.webp')],
    still: [require('@/assets/moves/clean-and-press-still.webp'), require('@/assets/moves/clean-and-press-still-lit.webp')],
  }),
  'push-jerk': () => ({
    sheets: [
      [require('@/assets/moves/push-jerk.webp'), require('@/assets/moves/push-jerk-lit.webp')],
      [require('@/assets/moves/push-jerk-2.webp'), require('@/assets/moves/push-jerk-2-lit.webp')],
    ],
    first: [require('@/assets/moves/push-jerk-first.webp'), require('@/assets/moves/push-jerk-first-lit.webp')],
    still: [require('@/assets/moves/push-jerk-still.webp'), require('@/assets/moves/push-jerk-still-lit.webp')],
  }),
  'split-jerk': () => ({
    sheets: [
      [require('@/assets/moves/split-jerk.webp'), require('@/assets/moves/split-jerk-lit.webp')],
      [require('@/assets/moves/split-jerk-2.webp'), require('@/assets/moves/split-jerk-2-lit.webp')],
    ],
    first: [require('@/assets/moves/split-jerk-first.webp'), require('@/assets/moves/split-jerk-first-lit.webp')],
    still: [require('@/assets/moves/split-jerk-still.webp'), require('@/assets/moves/split-jerk-still-lit.webp')],
  }),
  'deadlift': () => ({
    sheets: [
      [require('@/assets/moves/levantamento-terra.webp'), require('@/assets/moves/levantamento-terra-lit.webp')],
      [require('@/assets/moves/levantamento-terra-2.webp'), require('@/assets/moves/levantamento-terra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-first.webp'), require('@/assets/moves/levantamento-terra-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-still.webp'), require('@/assets/moves/levantamento-terra-still-lit.webp')],
  }),
  'mountain-climber': () => ({
    sheets: [
      [require('@/assets/moves/mountain-climber.webp'), require('@/assets/moves/mountain-climber-lit.webp')],
      [require('@/assets/moves/mountain-climber-2.webp'), require('@/assets/moves/mountain-climber-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mountain-climber-first.webp'), require('@/assets/moves/mountain-climber-first-lit.webp')],
    still: [require('@/assets/moves/mountain-climber-still.webp'), require('@/assets/moves/mountain-climber-still-lit.webp')],
  }),
  'polichinelo': () => ({
    sheets: [
      [require('@/assets/moves/polichinelo.webp'), require('@/assets/moves/polichinelo-lit.webp')],
      [require('@/assets/moves/polichinelo-2.webp'), require('@/assets/moves/polichinelo-2-lit.webp')],
      [require('@/assets/moves/polichinelo-3.webp'), require('@/assets/moves/polichinelo-3-lit.webp')],
    ],
    first: [require('@/assets/moves/polichinelo-first.webp'), require('@/assets/moves/polichinelo-first-lit.webp')],
    still: [require('@/assets/moves/polichinelo-still.webp'), require('@/assets/moves/polichinelo-still-lit.webp')],
  }),
  'joelho-alto': () => ({
    sheets: [
      [require('@/assets/moves/joelho-alto.webp'), require('@/assets/moves/joelho-alto-lit.webp')],
    ],
    first: [require('@/assets/moves/joelho-alto-first.webp'), require('@/assets/moves/joelho-alto-first-lit.webp')],
    still: [require('@/assets/moves/joelho-alto-still.webp'), require('@/assets/moves/joelho-alto-still-lit.webp')],
    loop: 24,
    turns: 18,
  }),
  'sit-up': () => ({
    sheets: [
      [require('@/assets/moves/sit-up.webp'), require('@/assets/moves/sit-up-lit.webp')],
      [require('@/assets/moves/sit-up-2.webp'), require('@/assets/moves/sit-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/sit-up-first.webp'), require('@/assets/moves/sit-up-first-lit.webp')],
    still: [require('@/assets/moves/sit-up-still.webp'), require('@/assets/moves/sit-up-still-lit.webp')],
  }),
  'corrida': () => ({
    sheets: [
      [require('@/assets/moves/corrida.webp'), require('@/assets/moves/corrida-lit.webp')],
    ],
    first: [require('@/assets/moves/corrida-first.webp'), require('@/assets/moves/corrida-first-lit.webp')],
    still: [require('@/assets/moves/corrida-still.webp'), require('@/assets/moves/corrida-still-lit.webp')],
    loop: 24,
    turns: 16,
  }),
  'caminhada': () => ({
    sheets: [
      [require('@/assets/moves/caminhada.webp'), require('@/assets/moves/caminhada-lit.webp')],
    ],
    first: [require('@/assets/moves/caminhada-first.webp'), require('@/assets/moves/caminhada-first-lit.webp')],
    still: [require('@/assets/moves/caminhada-still.webp'), require('@/assets/moves/caminhada-still-lit.webp')],
    loop: 24,
    turns: 12,
  }),
  'esteira': () => ({
    sheets: [
      [require('@/assets/moves/esteira.webp'), require('@/assets/moves/esteira-lit.webp')],
    ],
    first: [require('@/assets/moves/esteira-first.webp'), require('@/assets/moves/esteira-first-lit.webp')],
    still: [require('@/assets/moves/esteira-still.webp'), require('@/assets/moves/esteira-still-lit.webp')],
    loop: 24,
    turns: 16,
  }),
  'bicicleta-ergometrica': () => ({
    sheets: [
      [require('@/assets/moves/bicicleta-ergometrica.webp'), require('@/assets/moves/bicicleta-ergometrica-lit.webp')],
    ],
    first: [require('@/assets/moves/bicicleta-ergometrica-first.webp'), require('@/assets/moves/bicicleta-ergometrica-first-lit.webp')],
    still: [require('@/assets/moves/bicicleta-ergometrica-still.webp'), require('@/assets/moves/bicicleta-ergometrica-still-lit.webp')],
    loop: 24,
    turns: 15,
  }),
  'air-bike': () => ({
    sheets: [
      [require('@/assets/moves/air-bike.webp'), require('@/assets/moves/air-bike-lit.webp')],
    ],
    first: [require('@/assets/moves/air-bike-first.webp'), require('@/assets/moves/air-bike-first-lit.webp')],
    still: [require('@/assets/moves/air-bike-still.webp'), require('@/assets/moves/air-bike-still-lit.webp')],
    loop: 24,
    turns: 15,
  }),
  'eliptico': () => ({
    sheets: [
      [require('@/assets/moves/eliptico.webp'), require('@/assets/moves/eliptico-lit.webp')],
    ],
    first: [require('@/assets/moves/eliptico-first.webp'), require('@/assets/moves/eliptico-first-lit.webp')],
    still: [require('@/assets/moves/eliptico-still.webp'), require('@/assets/moves/eliptico-still-lit.webp')],
    loop: 24,
    turns: 12,
  }),
  'escada': () => ({
    sheets: [
      [require('@/assets/moves/escada.webp'), require('@/assets/moves/escada-lit.webp')],
    ],
    first: [require('@/assets/moves/escada-first.webp'), require('@/assets/moves/escada-first-lit.webp')],
    still: [require('@/assets/moves/escada-still.webp'), require('@/assets/moves/escada-still-lit.webp')],
    loop: 24,
    turns: 9,
  }),
  'remo': () => ({
    sheets: [
      [require('@/assets/moves/remo.webp'), require('@/assets/moves/remo-lit.webp')],
      [require('@/assets/moves/remo-2.webp'), require('@/assets/moves/remo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remo-first.webp'), require('@/assets/moves/remo-first-lit.webp')],
    still: [require('@/assets/moves/remo-still.webp'), require('@/assets/moves/remo-still-lit.webp')],
  }),
  'corda': () => ({
    sheets: [
      [require('@/assets/moves/corda.webp'), require('@/assets/moves/corda-lit.webp')],
      [require('@/assets/moves/corda-2.webp'), require('@/assets/moves/corda-2-lit.webp')],
    ],
    first: [require('@/assets/moves/corda-first.webp'), require('@/assets/moves/corda-first-lit.webp')],
    still: [require('@/assets/moves/corda-still.webp'), require('@/assets/moves/corda-still-lit.webp')],
  }),
  'corda-naval': () => ({
    sheets: [
      [require('@/assets/moves/corda-naval.webp'), require('@/assets/moves/corda-naval-lit.webp')],
    ],
    first: [require('@/assets/moves/corda-naval-first.webp'), require('@/assets/moves/corda-naval-first-lit.webp')],
    still: [require('@/assets/moves/corda-naval-still.webp'), require('@/assets/moves/corda-naval-still-lit.webp')],
    loop: 24,
    turns: 18,
  }),
  'caminhada-do-fazendeiro': () => ({
    sheets: [
      [require('@/assets/moves/caminhada-do-fazendeiro.webp'), require('@/assets/moves/caminhada-do-fazendeiro-lit.webp')],
    ],
    first: [require('@/assets/moves/caminhada-do-fazendeiro-first.webp'), require('@/assets/moves/caminhada-do-fazendeiro-first-lit.webp')],
    still: [require('@/assets/moves/caminhada-do-fazendeiro-still.webp'), require('@/assets/moves/caminhada-do-fazendeiro-still-lit.webp')],
    loop: 24,
    turns: 12,
  }),
  'treno': () => ({
    sheets: [
      [require('@/assets/moves/treno.webp'), require('@/assets/moves/treno-lit.webp')],
    ],
    first: [require('@/assets/moves/treno-first.webp'), require('@/assets/moves/treno-first-lit.webp')],
    still: [require('@/assets/moves/treno-still.webp'), require('@/assets/moves/treno-still-lit.webp')],
    loop: 24,
    turns: 11,
  }),
  'virada-de-pneu': () => ({
    sheets: [
      [require('@/assets/moves/virada-de-pneu.webp'), require('@/assets/moves/virada-de-pneu-lit.webp')],
      [require('@/assets/moves/virada-de-pneu-2.webp'), require('@/assets/moves/virada-de-pneu-2-lit.webp')],
    ],
    first: [require('@/assets/moves/virada-de-pneu-first.webp'), require('@/assets/moves/virada-de-pneu-first-lit.webp')],
    still: [require('@/assets/moves/virada-de-pneu-still.webp'), require('@/assets/moves/virada-de-pneu-still-lit.webp')],
  }),
};
