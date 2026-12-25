// Gerado junto com as imagens de assets/moves. Não mude à mão.

/** O corpo e, em outra imagem, a mancha do músculo aceso, que recebe a cor. */
export type Pair = [body: number, lit: number];

/**
 * `sheets`: as folhas de quadros, que se alternam: com duas, a primeira tem os pares e a segunda os ímpares.
 * `first`: a primeira pose, nítida, para esperar as folhas. `still`: a imagem parada e pequena das listas.
 * `loop`: anda em círculo, com esse tanto de quadros. `down`: começa descendo, como o agachamento.
 */
export type MoveArt = { sheets: Pair[]; first: Pair; still: Pair; loop?: number; down?: true };

/** Passos de cada folha, da primeira pose à última. */
export const STEPS = 15;

export const MOVE_ART: Partial<Record<string, MoveArt>> = {
  'supino-reto': {
    sheets: [
      [require('@/assets/moves/supino-reto.webp'), require('@/assets/moves/supino-reto-lit.webp')],
      [require('@/assets/moves/supino-reto-2.webp'), require('@/assets/moves/supino-reto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-reto-first.webp'), require('@/assets/moves/supino-reto-first-lit.webp')],
    still: [require('@/assets/moves/supino-reto-still.webp'), require('@/assets/moves/supino-reto-still-lit.webp')],
  },
  'supino-inclinado': {
    sheets: [
      [require('@/assets/moves/supino-inclinado.webp'), require('@/assets/moves/supino-inclinado-lit.webp')],
      [require('@/assets/moves/supino-inclinado-2.webp'), require('@/assets/moves/supino-inclinado-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-first.webp'), require('@/assets/moves/supino-inclinado-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-still.webp'), require('@/assets/moves/supino-inclinado-still-lit.webp')],
  },
  'supino-com-halteres': {
    sheets: [
      [require('@/assets/moves/supino-com-halteres.webp'), require('@/assets/moves/supino-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-com-halteres-2.webp'), require('@/assets/moves/supino-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-com-halteres-first.webp'), require('@/assets/moves/supino-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-com-halteres-still.webp'), require('@/assets/moves/supino-com-halteres-still-lit.webp')],
  },
  'supino-inclinado-com-halteres': {
    sheets: [
      [require('@/assets/moves/supino-inclinado-com-halteres.webp'), require('@/assets/moves/supino-inclinado-com-halteres-lit.webp')],
      [require('@/assets/moves/supino-inclinado-com-halteres-2.webp'), require('@/assets/moves/supino-inclinado-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-com-halteres-first.webp'), require('@/assets/moves/supino-inclinado-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-com-halteres-still.webp'), require('@/assets/moves/supino-inclinado-com-halteres-still-lit.webp')],
  },
  'supino-na-maquina': {
    sheets: [
      [require('@/assets/moves/supino-na-maquina.webp'), require('@/assets/moves/supino-na-maquina-lit.webp')],
      [require('@/assets/moves/supino-na-maquina-2.webp'), require('@/assets/moves/supino-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-na-maquina-first.webp'), require('@/assets/moves/supino-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/supino-na-maquina-still.webp'), require('@/assets/moves/supino-na-maquina-still-lit.webp')],
  },
  'supino-reto-no-smith': {
    sheets: [
      [require('@/assets/moves/supino-reto-no-smith.webp'), require('@/assets/moves/supino-reto-no-smith-lit.webp')],
      [require('@/assets/moves/supino-reto-no-smith-2.webp'), require('@/assets/moves/supino-reto-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-reto-no-smith-first.webp'), require('@/assets/moves/supino-reto-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/supino-reto-no-smith-still.webp'), require('@/assets/moves/supino-reto-no-smith-still-lit.webp')],
  },
  'supino-inclinado-no-smith': {
    sheets: [
      [require('@/assets/moves/supino-inclinado-no-smith.webp'), require('@/assets/moves/supino-inclinado-no-smith-lit.webp')],
      [require('@/assets/moves/supino-inclinado-no-smith-2.webp'), require('@/assets/moves/supino-inclinado-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/supino-inclinado-no-smith-first.webp'), require('@/assets/moves/supino-inclinado-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/supino-inclinado-no-smith-still.webp'), require('@/assets/moves/supino-inclinado-no-smith-still-lit.webp')],
  },
  'crucifixo': {
    sheets: [
      [require('@/assets/moves/crucifixo.webp'), require('@/assets/moves/crucifixo-lit.webp')],
      [require('@/assets/moves/crucifixo-2.webp'), require('@/assets/moves/crucifixo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-first.webp'), require('@/assets/moves/crucifixo-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-still.webp'), require('@/assets/moves/crucifixo-still-lit.webp')],
  },
  'crossover': {
    sheets: [
      [require('@/assets/moves/crossover.webp'), require('@/assets/moves/crossover-lit.webp')],
      [require('@/assets/moves/crossover-2.webp'), require('@/assets/moves/crossover-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crossover-first.webp'), require('@/assets/moves/crossover-first-lit.webp')],
    still: [require('@/assets/moves/crossover-still.webp'), require('@/assets/moves/crossover-still-lit.webp')],
  },
  'crucifixo-na-maquina': {
    sheets: [
      [require('@/assets/moves/crucifixo-na-maquina.webp'), require('@/assets/moves/crucifixo-na-maquina-lit.webp')],
      [require('@/assets/moves/crucifixo-na-maquina-2.webp'), require('@/assets/moves/crucifixo-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-na-maquina-first.webp'), require('@/assets/moves/crucifixo-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-na-maquina-still.webp'), require('@/assets/moves/crucifixo-na-maquina-still-lit.webp')],
  },
  'flexao': {
    sheets: [
      [require('@/assets/moves/flexao.webp'), require('@/assets/moves/flexao-lit.webp')],
      [require('@/assets/moves/flexao-2.webp'), require('@/assets/moves/flexao-2-lit.webp')],
    ],
    first: [require('@/assets/moves/flexao-first.webp'), require('@/assets/moves/flexao-first-lit.webp')],
    still: [require('@/assets/moves/flexao-still.webp'), require('@/assets/moves/flexao-still-lit.webp')],
  },
  'desenvolvimento': {
    sheets: [
      [require('@/assets/moves/desenvolvimento.webp'), require('@/assets/moves/desenvolvimento-lit.webp')],
      [require('@/assets/moves/desenvolvimento-2.webp'), require('@/assets/moves/desenvolvimento-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-first.webp'), require('@/assets/moves/desenvolvimento-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-still.webp'), require('@/assets/moves/desenvolvimento-still-lit.webp')],
  },
  'desenvolvimento-com-halteres': {
    sheets: [
      [require('@/assets/moves/desenvolvimento-com-halteres.webp'), require('@/assets/moves/desenvolvimento-com-halteres-lit.webp')],
      [require('@/assets/moves/desenvolvimento-com-halteres-2.webp'), require('@/assets/moves/desenvolvimento-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-com-halteres-first.webp'), require('@/assets/moves/desenvolvimento-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-com-halteres-still.webp'), require('@/assets/moves/desenvolvimento-com-halteres-still-lit.webp')],
  },
  'desenvolvimento-na-maquina': {
    sheets: [
      [require('@/assets/moves/desenvolvimento-na-maquina.webp'), require('@/assets/moves/desenvolvimento-na-maquina-lit.webp')],
      [require('@/assets/moves/desenvolvimento-na-maquina-2.webp'), require('@/assets/moves/desenvolvimento-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-na-maquina-first.webp'), require('@/assets/moves/desenvolvimento-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-na-maquina-still.webp'), require('@/assets/moves/desenvolvimento-na-maquina-still-lit.webp')],
  },
  'desenvolvimento-no-smith': {
    sheets: [
      [require('@/assets/moves/desenvolvimento-no-smith.webp'), require('@/assets/moves/desenvolvimento-no-smith-lit.webp')],
      [require('@/assets/moves/desenvolvimento-no-smith-2.webp'), require('@/assets/moves/desenvolvimento-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/desenvolvimento-no-smith-first.webp'), require('@/assets/moves/desenvolvimento-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/desenvolvimento-no-smith-still.webp'), require('@/assets/moves/desenvolvimento-no-smith-still-lit.webp')],
  },
  'elevacao-lateral': {
    sheets: [
      [require('@/assets/moves/elevacao-lateral.webp'), require('@/assets/moves/elevacao-lateral-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-2.webp'), require('@/assets/moves/elevacao-lateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-first.webp'), require('@/assets/moves/elevacao-lateral-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-still.webp'), require('@/assets/moves/elevacao-lateral-still-lit.webp')],
  },
  'elevacao-lateral-na-polia': {
    sheets: [
      [require('@/assets/moves/elevacao-lateral-na-polia.webp'), require('@/assets/moves/elevacao-lateral-na-polia-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-na-polia-2.webp'), require('@/assets/moves/elevacao-lateral-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-na-polia-first.webp'), require('@/assets/moves/elevacao-lateral-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-na-polia-still.webp'), require('@/assets/moves/elevacao-lateral-na-polia-still-lit.webp')],
  },
  'elevacao-lateral-com-elastico': {
    sheets: [
      [require('@/assets/moves/elevacao-lateral-com-elastico.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-lit.webp')],
      [require('@/assets/moves/elevacao-lateral-com-elastico-2.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-lateral-com-elastico-first.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-lateral-com-elastico-still.webp'), require('@/assets/moves/elevacao-lateral-com-elastico-still-lit.webp')],
  },
  'elevacao-frontal': {
    sheets: [
      [require('@/assets/moves/elevacao-frontal.webp'), require('@/assets/moves/elevacao-frontal-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-2.webp'), require('@/assets/moves/elevacao-frontal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-first.webp'), require('@/assets/moves/elevacao-frontal-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-still.webp'), require('@/assets/moves/elevacao-frontal-still-lit.webp')],
  },
  'elevacao-frontal-na-polia': {
    sheets: [
      [require('@/assets/moves/elevacao-frontal-na-polia.webp'), require('@/assets/moves/elevacao-frontal-na-polia-lit.webp')],
      [require('@/assets/moves/elevacao-frontal-na-polia-2.webp'), require('@/assets/moves/elevacao-frontal-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-frontal-na-polia-first.webp'), require('@/assets/moves/elevacao-frontal-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-frontal-na-polia-still.webp'), require('@/assets/moves/elevacao-frontal-na-polia-still-lit.webp')],
  },
  'face-pull': {
    sheets: [
      [require('@/assets/moves/face-pull.webp'), require('@/assets/moves/face-pull-lit.webp')],
      [require('@/assets/moves/face-pull-2.webp'), require('@/assets/moves/face-pull-2-lit.webp')],
    ],
    first: [require('@/assets/moves/face-pull-first.webp'), require('@/assets/moves/face-pull-first-lit.webp')],
    still: [require('@/assets/moves/face-pull-still.webp'), require('@/assets/moves/face-pull-still-lit.webp')],
  },
  'crucifixo-invertido': {
    sheets: [
      [require('@/assets/moves/crucifixo-invertido.webp'), require('@/assets/moves/crucifixo-invertido-lit.webp')],
      [require('@/assets/moves/crucifixo-invertido-2.webp'), require('@/assets/moves/crucifixo-invertido-2-lit.webp')],
    ],
    first: [require('@/assets/moves/crucifixo-invertido-first.webp'), require('@/assets/moves/crucifixo-invertido-first-lit.webp')],
    still: [require('@/assets/moves/crucifixo-invertido-still.webp'), require('@/assets/moves/crucifixo-invertido-still-lit.webp')],
  },
  'remada-alta': {
    sheets: [
      [require('@/assets/moves/remada-alta.webp'), require('@/assets/moves/remada-alta-lit.webp')],
      [require('@/assets/moves/remada-alta-2.webp'), require('@/assets/moves/remada-alta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-alta-first.webp'), require('@/assets/moves/remada-alta-first-lit.webp')],
    still: [require('@/assets/moves/remada-alta-still.webp'), require('@/assets/moves/remada-alta-still-lit.webp')],
  },
  'encolhimento': {
    sheets: [
      [require('@/assets/moves/encolhimento.webp'), require('@/assets/moves/encolhimento-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-first.webp'), require('@/assets/moves/encolhimento-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-still.webp'), require('@/assets/moves/encolhimento-still-lit.webp')],
  },
  'encolhimento-com-barra': {
    sheets: [
      [require('@/assets/moves/encolhimento-com-barra.webp'), require('@/assets/moves/encolhimento-com-barra-lit.webp')],
    ],
    first: [require('@/assets/moves/encolhimento-com-barra-first.webp'), require('@/assets/moves/encolhimento-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/encolhimento-com-barra-still.webp'), require('@/assets/moves/encolhimento-com-barra-still-lit.webp')],
  },
  'puxada-na-frente': {
    sheets: [
      [require('@/assets/moves/puxada-na-frente.webp'), require('@/assets/moves/puxada-na-frente-lit.webp')],
      [require('@/assets/moves/puxada-na-frente-2.webp'), require('@/assets/moves/puxada-na-frente-2-lit.webp')],
    ],
    first: [require('@/assets/moves/puxada-na-frente-first.webp'), require('@/assets/moves/puxada-na-frente-first-lit.webp')],
    still: [require('@/assets/moves/puxada-na-frente-still.webp'), require('@/assets/moves/puxada-na-frente-still-lit.webp')],
  },
  'pulldown-com-braco-reto': {
    sheets: [
      [require('@/assets/moves/pulldown-com-braco-reto.webp'), require('@/assets/moves/pulldown-com-braco-reto-lit.webp')],
      [require('@/assets/moves/pulldown-com-braco-reto-2.webp'), require('@/assets/moves/pulldown-com-braco-reto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/pulldown-com-braco-reto-first.webp'), require('@/assets/moves/pulldown-com-braco-reto-first-lit.webp')],
    still: [require('@/assets/moves/pulldown-com-braco-reto-still.webp'), require('@/assets/moves/pulldown-com-braco-reto-still-lit.webp')],
  },
  'barra-fixa': {
    sheets: [
      [require('@/assets/moves/barra-fixa.webp'), require('@/assets/moves/barra-fixa-lit.webp')],
      [require('@/assets/moves/barra-fixa-2.webp'), require('@/assets/moves/barra-fixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/barra-fixa-first.webp'), require('@/assets/moves/barra-fixa-first-lit.webp')],
    still: [require('@/assets/moves/barra-fixa-still.webp'), require('@/assets/moves/barra-fixa-still-lit.webp')],
  },
  'remada-curvada': {
    sheets: [
      [require('@/assets/moves/remada-curvada.webp'), require('@/assets/moves/remada-curvada-lit.webp')],
      [require('@/assets/moves/remada-curvada-2.webp'), require('@/assets/moves/remada-curvada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-curvada-first.webp'), require('@/assets/moves/remada-curvada-first-lit.webp')],
    still: [require('@/assets/moves/remada-curvada-still.webp'), require('@/assets/moves/remada-curvada-still-lit.webp')],
  },
  'remada-baixa': {
    sheets: [
      [require('@/assets/moves/remada-baixa.webp'), require('@/assets/moves/remada-baixa-lit.webp')],
      [require('@/assets/moves/remada-baixa-2.webp'), require('@/assets/moves/remada-baixa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-baixa-first.webp'), require('@/assets/moves/remada-baixa-first-lit.webp')],
    still: [require('@/assets/moves/remada-baixa-still.webp'), require('@/assets/moves/remada-baixa-still-lit.webp')],
  },
  'remada-unilateral': {
    sheets: [
      [require('@/assets/moves/remada-unilateral.webp'), require('@/assets/moves/remada-unilateral-lit.webp')],
      [require('@/assets/moves/remada-unilateral-2.webp'), require('@/assets/moves/remada-unilateral-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-unilateral-first.webp'), require('@/assets/moves/remada-unilateral-first-lit.webp')],
    still: [require('@/assets/moves/remada-unilateral-still.webp'), require('@/assets/moves/remada-unilateral-still-lit.webp')],
  },
  'remada-na-maquina': {
    sheets: [
      [require('@/assets/moves/remada-na-maquina.webp'), require('@/assets/moves/remada-na-maquina-lit.webp')],
      [require('@/assets/moves/remada-na-maquina-2.webp'), require('@/assets/moves/remada-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-na-maquina-first.webp'), require('@/assets/moves/remada-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/remada-na-maquina-still.webp'), require('@/assets/moves/remada-na-maquina-still-lit.webp')],
  },
  'remada-com-kettlebell': {
    sheets: [
      [require('@/assets/moves/remada-com-kettlebell.webp'), require('@/assets/moves/remada-com-kettlebell-lit.webp')],
      [require('@/assets/moves/remada-com-kettlebell-2.webp'), require('@/assets/moves/remada-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-com-kettlebell-first.webp'), require('@/assets/moves/remada-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/remada-com-kettlebell-still.webp'), require('@/assets/moves/remada-com-kettlebell-still-lit.webp')],
  },
  'remada-com-elastico': {
    sheets: [
      [require('@/assets/moves/remada-com-elastico.webp'), require('@/assets/moves/remada-com-elastico-lit.webp')],
      [require('@/assets/moves/remada-com-elastico-2.webp'), require('@/assets/moves/remada-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remada-com-elastico-first.webp'), require('@/assets/moves/remada-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/remada-com-elastico-still.webp'), require('@/assets/moves/remada-com-elastico-still-lit.webp')],
  },
  'rosca-direta': {
    sheets: [
      [require('@/assets/moves/rosca-direta.webp'), require('@/assets/moves/rosca-direta-lit.webp')],
      [require('@/assets/moves/rosca-direta-2.webp'), require('@/assets/moves/rosca-direta-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-direta-first.webp'), require('@/assets/moves/rosca-direta-first-lit.webp')],
    still: [require('@/assets/moves/rosca-direta-still.webp'), require('@/assets/moves/rosca-direta-still-lit.webp')],
  },
  'rosca-alternada': {
    sheets: [
      [require('@/assets/moves/rosca-alternada.webp'), require('@/assets/moves/rosca-alternada-lit.webp')],
      [require('@/assets/moves/rosca-alternada-2.webp'), require('@/assets/moves/rosca-alternada-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-alternada-first.webp'), require('@/assets/moves/rosca-alternada-first-lit.webp')],
    still: [require('@/assets/moves/rosca-alternada-still.webp'), require('@/assets/moves/rosca-alternada-still-lit.webp')],
  },
  'rosca-na-polia': {
    sheets: [
      [require('@/assets/moves/rosca-na-polia.webp'), require('@/assets/moves/rosca-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-na-polia-2.webp'), require('@/assets/moves/rosca-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-na-polia-first.webp'), require('@/assets/moves/rosca-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-na-polia-still.webp'), require('@/assets/moves/rosca-na-polia-still-lit.webp')],
  },
  'rosca-com-elastico': {
    sheets: [
      [require('@/assets/moves/rosca-com-elastico.webp'), require('@/assets/moves/rosca-com-elastico-lit.webp')],
      [require('@/assets/moves/rosca-com-elastico-2.webp'), require('@/assets/moves/rosca-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-com-elastico-first.webp'), require('@/assets/moves/rosca-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/rosca-com-elastico-still.webp'), require('@/assets/moves/rosca-com-elastico-still-lit.webp')],
  },
  'rosca-martelo': {
    sheets: [
      [require('@/assets/moves/rosca-martelo.webp'), require('@/assets/moves/rosca-martelo-lit.webp')],
      [require('@/assets/moves/rosca-martelo-2.webp'), require('@/assets/moves/rosca-martelo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-first.webp'), require('@/assets/moves/rosca-martelo-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-still.webp'), require('@/assets/moves/rosca-martelo-still-lit.webp')],
  },
  'rosca-martelo-na-polia': {
    sheets: [
      [require('@/assets/moves/rosca-martelo-na-polia.webp'), require('@/assets/moves/rosca-martelo-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-martelo-na-polia-2.webp'), require('@/assets/moves/rosca-martelo-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-martelo-na-polia-first.webp'), require('@/assets/moves/rosca-martelo-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-martelo-na-polia-still.webp'), require('@/assets/moves/rosca-martelo-na-polia-still-lit.webp')],
  },
  'rosca-scott': {
    sheets: [
      [require('@/assets/moves/rosca-scott.webp'), require('@/assets/moves/rosca-scott-lit.webp')],
      [require('@/assets/moves/rosca-scott-2.webp'), require('@/assets/moves/rosca-scott-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-first.webp'), require('@/assets/moves/rosca-scott-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-still.webp'), require('@/assets/moves/rosca-scott-still-lit.webp')],
  },
  'rosca-scott-com-halter': {
    sheets: [
      [require('@/assets/moves/rosca-scott-com-halter.webp'), require('@/assets/moves/rosca-scott-com-halter-lit.webp')],
      [require('@/assets/moves/rosca-scott-com-halter-2.webp'), require('@/assets/moves/rosca-scott-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-com-halter-first.webp'), require('@/assets/moves/rosca-scott-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-com-halter-still.webp'), require('@/assets/moves/rosca-scott-com-halter-still-lit.webp')],
  },
  'rosca-scott-na-maquina': {
    sheets: [
      [require('@/assets/moves/rosca-scott-na-maquina.webp'), require('@/assets/moves/rosca-scott-na-maquina-lit.webp')],
      [require('@/assets/moves/rosca-scott-na-maquina-2.webp'), require('@/assets/moves/rosca-scott-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-scott-na-maquina-first.webp'), require('@/assets/moves/rosca-scott-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/rosca-scott-na-maquina-still.webp'), require('@/assets/moves/rosca-scott-na-maquina-still-lit.webp')],
  },
  'rosca-inversa': {
    sheets: [
      [require('@/assets/moves/rosca-inversa.webp'), require('@/assets/moves/rosca-inversa-lit.webp')],
      [require('@/assets/moves/rosca-inversa-2.webp'), require('@/assets/moves/rosca-inversa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inversa-first.webp'), require('@/assets/moves/rosca-inversa-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inversa-still.webp'), require('@/assets/moves/rosca-inversa-still-lit.webp')],
  },
  'rosca-inversa-na-polia': {
    sheets: [
      [require('@/assets/moves/rosca-inversa-na-polia.webp'), require('@/assets/moves/rosca-inversa-na-polia-lit.webp')],
      [require('@/assets/moves/rosca-inversa-na-polia-2.webp'), require('@/assets/moves/rosca-inversa-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/rosca-inversa-na-polia-first.webp'), require('@/assets/moves/rosca-inversa-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/rosca-inversa-na-polia-still.webp'), require('@/assets/moves/rosca-inversa-na-polia-still-lit.webp')],
  },
  'triceps-na-polia': {
    sheets: [
      [require('@/assets/moves/triceps-na-polia.webp'), require('@/assets/moves/triceps-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-na-polia-2.webp'), require('@/assets/moves/triceps-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-na-polia-first.webp'), require('@/assets/moves/triceps-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-na-polia-still.webp'), require('@/assets/moves/triceps-na-polia-still-lit.webp')],
  },
  'triceps-coice': {
    sheets: [
      [require('@/assets/moves/triceps-coice.webp'), require('@/assets/moves/triceps-coice-lit.webp')],
      [require('@/assets/moves/triceps-coice-2.webp'), require('@/assets/moves/triceps-coice-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-coice-first.webp'), require('@/assets/moves/triceps-coice-first-lit.webp')],
    still: [require('@/assets/moves/triceps-coice-still.webp'), require('@/assets/moves/triceps-coice-still-lit.webp')],
  },
  'triceps-com-elastico': {
    sheets: [
      [require('@/assets/moves/triceps-com-elastico.webp'), require('@/assets/moves/triceps-com-elastico-lit.webp')],
      [require('@/assets/moves/triceps-com-elastico-2.webp'), require('@/assets/moves/triceps-com-elastico-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-com-elastico-first.webp'), require('@/assets/moves/triceps-com-elastico-first-lit.webp')],
    still: [require('@/assets/moves/triceps-com-elastico-still.webp'), require('@/assets/moves/triceps-com-elastico-still-lit.webp')],
  },
  'triceps-testa': {
    sheets: [
      [require('@/assets/moves/triceps-testa.webp'), require('@/assets/moves/triceps-testa-lit.webp')],
      [require('@/assets/moves/triceps-testa-2.webp'), require('@/assets/moves/triceps-testa-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-first.webp'), require('@/assets/moves/triceps-testa-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-still.webp'), require('@/assets/moves/triceps-testa-still-lit.webp')],
  },
  'triceps-testa-com-halteres': {
    sheets: [
      [require('@/assets/moves/triceps-testa-com-halteres.webp'), require('@/assets/moves/triceps-testa-com-halteres-lit.webp')],
      [require('@/assets/moves/triceps-testa-com-halteres-2.webp'), require('@/assets/moves/triceps-testa-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-com-halteres-first.webp'), require('@/assets/moves/triceps-testa-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-com-halteres-still.webp'), require('@/assets/moves/triceps-testa-com-halteres-still-lit.webp')],
  },
  'triceps-testa-na-polia': {
    sheets: [
      [require('@/assets/moves/triceps-testa-na-polia.webp'), require('@/assets/moves/triceps-testa-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-testa-na-polia-2.webp'), require('@/assets/moves/triceps-testa-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-testa-na-polia-first.webp'), require('@/assets/moves/triceps-testa-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-testa-na-polia-still.webp'), require('@/assets/moves/triceps-testa-na-polia-still-lit.webp')],
  },
  'triceps-frances': {
    sheets: [
      [require('@/assets/moves/triceps-frances.webp'), require('@/assets/moves/triceps-frances-lit.webp')],
      [require('@/assets/moves/triceps-frances-2.webp'), require('@/assets/moves/triceps-frances-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-first.webp'), require('@/assets/moves/triceps-frances-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-still.webp'), require('@/assets/moves/triceps-frances-still-lit.webp')],
  },
  'triceps-frances-com-barra': {
    sheets: [
      [require('@/assets/moves/triceps-frances-com-barra.webp'), require('@/assets/moves/triceps-frances-com-barra-lit.webp')],
      [require('@/assets/moves/triceps-frances-com-barra-2.webp'), require('@/assets/moves/triceps-frances-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-com-barra-first.webp'), require('@/assets/moves/triceps-frances-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-com-barra-still.webp'), require('@/assets/moves/triceps-frances-com-barra-still-lit.webp')],
  },
  'triceps-frances-na-polia': {
    sheets: [
      [require('@/assets/moves/triceps-frances-na-polia.webp'), require('@/assets/moves/triceps-frances-na-polia-lit.webp')],
      [require('@/assets/moves/triceps-frances-na-polia-2.webp'), require('@/assets/moves/triceps-frances-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/triceps-frances-na-polia-first.webp'), require('@/assets/moves/triceps-frances-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/triceps-frances-na-polia-still.webp'), require('@/assets/moves/triceps-frances-na-polia-still-lit.webp')],
  },
  'mergulho': {
    sheets: [
      [require('@/assets/moves/mergulho.webp'), require('@/assets/moves/mergulho-lit.webp')],
      [require('@/assets/moves/mergulho-2.webp'), require('@/assets/moves/mergulho-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mergulho-first.webp'), require('@/assets/moves/mergulho-first-lit.webp')],
    still: [require('@/assets/moves/mergulho-still.webp'), require('@/assets/moves/mergulho-still-lit.webp')],
  },
  'agachamento-livre': {
    sheets: [
      [require('@/assets/moves/agachamento-livre.webp'), require('@/assets/moves/agachamento-livre-lit.webp')],
      [require('@/assets/moves/agachamento-livre-2.webp'), require('@/assets/moves/agachamento-livre-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-livre-first.webp'), require('@/assets/moves/agachamento-livre-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-livre-still.webp'), require('@/assets/moves/agachamento-livre-still-lit.webp')],
    down: true,
  },
  'agachamento-com-halteres': {
    sheets: [
      [require('@/assets/moves/agachamento-com-halteres.webp'), require('@/assets/moves/agachamento-com-halteres-lit.webp')],
      [require('@/assets/moves/agachamento-com-halteres-2.webp'), require('@/assets/moves/agachamento-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-halteres-first.webp'), require('@/assets/moves/agachamento-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-halteres-still.webp'), require('@/assets/moves/agachamento-com-halteres-still-lit.webp')],
    down: true,
  },
  'agachamento-no-smith': {
    sheets: [
      [require('@/assets/moves/agachamento-no-smith.webp'), require('@/assets/moves/agachamento-no-smith-lit.webp')],
      [require('@/assets/moves/agachamento-no-smith-2.webp'), require('@/assets/moves/agachamento-no-smith-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-no-smith-first.webp'), require('@/assets/moves/agachamento-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-no-smith-still.webp'), require('@/assets/moves/agachamento-no-smith-still-lit.webp')],
    down: true,
  },
  'agachamento-goblet': {
    sheets: [
      [require('@/assets/moves/agachamento-goblet.webp'), require('@/assets/moves/agachamento-goblet-lit.webp')],
      [require('@/assets/moves/agachamento-goblet-2.webp'), require('@/assets/moves/agachamento-goblet-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-goblet-first.webp'), require('@/assets/moves/agachamento-goblet-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-goblet-still.webp'), require('@/assets/moves/agachamento-goblet-still-lit.webp')],
    down: true,
  },
  'agachamento-goblet-com-halter': {
    sheets: [
      [require('@/assets/moves/agachamento-goblet-com-halter.webp'), require('@/assets/moves/agachamento-goblet-com-halter-lit.webp')],
      [require('@/assets/moves/agachamento-goblet-com-halter-2.webp'), require('@/assets/moves/agachamento-goblet-com-halter-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-goblet-com-halter-first.webp'), require('@/assets/moves/agachamento-goblet-com-halter-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-goblet-com-halter-still.webp'), require('@/assets/moves/agachamento-goblet-com-halter-still-lit.webp')],
    down: true,
  },
  'agachamento-bulgaro': {
    sheets: [
      [require('@/assets/moves/agachamento-bulgaro.webp'), require('@/assets/moves/agachamento-bulgaro-lit.webp')],
      [require('@/assets/moves/agachamento-bulgaro-2.webp'), require('@/assets/moves/agachamento-bulgaro-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-bulgaro-first.webp'), require('@/assets/moves/agachamento-bulgaro-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-bulgaro-still.webp'), require('@/assets/moves/agachamento-bulgaro-still-lit.webp')],
    down: true,
  },
  'agachamento-bulgaro-com-barra': {
    sheets: [
      [require('@/assets/moves/agachamento-bulgaro-com-barra.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-lit.webp')],
      [require('@/assets/moves/agachamento-bulgaro-com-barra-2.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-bulgaro-com-barra-first.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-bulgaro-com-barra-still.webp'), require('@/assets/moves/agachamento-bulgaro-com-barra-still-lit.webp')],
    down: true,
  },
  'afundo-com-halteres': {
    sheets: [
      [require('@/assets/moves/afundo-com-halteres.webp'), require('@/assets/moves/afundo-com-halteres-lit.webp')],
      [require('@/assets/moves/afundo-com-halteres-2.webp'), require('@/assets/moves/afundo-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-halteres-first.webp'), require('@/assets/moves/afundo-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-halteres-still.webp'), require('@/assets/moves/afundo-com-halteres-still-lit.webp')],
    down: true,
  },
  'afundo-com-barra': {
    sheets: [
      [require('@/assets/moves/afundo-com-barra.webp'), require('@/assets/moves/afundo-com-barra-lit.webp')],
      [require('@/assets/moves/afundo-com-barra-2.webp'), require('@/assets/moves/afundo-com-barra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-com-barra-first.webp'), require('@/assets/moves/afundo-com-barra-first-lit.webp')],
    still: [require('@/assets/moves/afundo-com-barra-still.webp'), require('@/assets/moves/afundo-com-barra-still-lit.webp')],
    down: true,
  },
  'hack': {
    sheets: [
      [require('@/assets/moves/hack.webp'), require('@/assets/moves/hack-lit.webp')],
      [require('@/assets/moves/hack-2.webp'), require('@/assets/moves/hack-2-lit.webp')],
    ],
    first: [require('@/assets/moves/hack-first.webp'), require('@/assets/moves/hack-first-lit.webp')],
    still: [require('@/assets/moves/hack-still.webp'), require('@/assets/moves/hack-still-lit.webp')],
    down: true,
  },
  'leg-press': {
    sheets: [
      [require('@/assets/moves/leg-press.webp'), require('@/assets/moves/leg-press-lit.webp')],
      [require('@/assets/moves/leg-press-2.webp'), require('@/assets/moves/leg-press-2-lit.webp')],
    ],
    first: [require('@/assets/moves/leg-press-first.webp'), require('@/assets/moves/leg-press-first-lit.webp')],
    still: [require('@/assets/moves/leg-press-still.webp'), require('@/assets/moves/leg-press-still-lit.webp')],
    down: true,
  },
  'cadeira-extensora': {
    sheets: [
      [require('@/assets/moves/cadeira-extensora.webp'), require('@/assets/moves/cadeira-extensora-lit.webp')],
      [require('@/assets/moves/cadeira-extensora-2.webp'), require('@/assets/moves/cadeira-extensora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-extensora-first.webp'), require('@/assets/moves/cadeira-extensora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-extensora-still.webp'), require('@/assets/moves/cadeira-extensora-still-lit.webp')],
  },
  'mesa-flexora': {
    sheets: [
      [require('@/assets/moves/mesa-flexora.webp'), require('@/assets/moves/mesa-flexora-lit.webp')],
      [require('@/assets/moves/mesa-flexora-2.webp'), require('@/assets/moves/mesa-flexora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mesa-flexora-first.webp'), require('@/assets/moves/mesa-flexora-first-lit.webp')],
    still: [require('@/assets/moves/mesa-flexora-still.webp'), require('@/assets/moves/mesa-flexora-still-lit.webp')],
  },
  'cadeira-flexora': {
    sheets: [
      [require('@/assets/moves/cadeira-flexora.webp'), require('@/assets/moves/cadeira-flexora-lit.webp')],
      [require('@/assets/moves/cadeira-flexora-2.webp'), require('@/assets/moves/cadeira-flexora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-flexora-first.webp'), require('@/assets/moves/cadeira-flexora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-flexora-still.webp'), require('@/assets/moves/cadeira-flexora-still-lit.webp')],
  },
  'levantamento-terra': {
    sheets: [
      [require('@/assets/moves/levantamento-terra.webp'), require('@/assets/moves/levantamento-terra-lit.webp')],
      [require('@/assets/moves/levantamento-terra-2.webp'), require('@/assets/moves/levantamento-terra-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-first.webp'), require('@/assets/moves/levantamento-terra-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-still.webp'), require('@/assets/moves/levantamento-terra-still-lit.webp')],
  },
  'levantamento-terra-com-halteres': {
    sheets: [
      [require('@/assets/moves/levantamento-terra-com-halteres.webp'), require('@/assets/moves/levantamento-terra-com-halteres-lit.webp')],
      [require('@/assets/moves/levantamento-terra-com-halteres-2.webp'), require('@/assets/moves/levantamento-terra-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/levantamento-terra-com-halteres-first.webp'), require('@/assets/moves/levantamento-terra-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/levantamento-terra-com-halteres-still.webp'), require('@/assets/moves/levantamento-terra-com-halteres-still-lit.webp')],
  },
  'stiff': {
    sheets: [
      [require('@/assets/moves/stiff.webp'), require('@/assets/moves/stiff-lit.webp')],
      [require('@/assets/moves/stiff-2.webp'), require('@/assets/moves/stiff-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-first.webp'), require('@/assets/moves/stiff-first-lit.webp')],
    still: [require('@/assets/moves/stiff-still.webp'), require('@/assets/moves/stiff-still-lit.webp')],
    down: true,
  },
  'stiff-com-halteres': {
    sheets: [
      [require('@/assets/moves/stiff-com-halteres.webp'), require('@/assets/moves/stiff-com-halteres-lit.webp')],
      [require('@/assets/moves/stiff-com-halteres-2.webp'), require('@/assets/moves/stiff-com-halteres-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-com-halteres-first.webp'), require('@/assets/moves/stiff-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/stiff-com-halteres-still.webp'), require('@/assets/moves/stiff-com-halteres-still-lit.webp')],
    down: true,
  },
  'stiff-com-kettlebell': {
    sheets: [
      [require('@/assets/moves/stiff-com-kettlebell.webp'), require('@/assets/moves/stiff-com-kettlebell-lit.webp')],
      [require('@/assets/moves/stiff-com-kettlebell-2.webp'), require('@/assets/moves/stiff-com-kettlebell-2-lit.webp')],
    ],
    first: [require('@/assets/moves/stiff-com-kettlebell-first.webp'), require('@/assets/moves/stiff-com-kettlebell-first-lit.webp')],
    still: [require('@/assets/moves/stiff-com-kettlebell-still.webp'), require('@/assets/moves/stiff-com-kettlebell-still-lit.webp')],
    down: true,
  },
  'extensao-lombar': {
    sheets: [
      [require('@/assets/moves/extensao-lombar.webp'), require('@/assets/moves/extensao-lombar-lit.webp')],
      [require('@/assets/moves/extensao-lombar-2.webp'), require('@/assets/moves/extensao-lombar-2-lit.webp')],
    ],
    first: [require('@/assets/moves/extensao-lombar-first.webp'), require('@/assets/moves/extensao-lombar-first-lit.webp')],
    still: [require('@/assets/moves/extensao-lombar-still.webp'), require('@/assets/moves/extensao-lombar-still-lit.webp')],
  },
  'elevacao-pelvica': {
    sheets: [
      [require('@/assets/moves/elevacao-pelvica.webp'), require('@/assets/moves/elevacao-pelvica-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-2.webp'), require('@/assets/moves/elevacao-pelvica-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-first.webp'), require('@/assets/moves/elevacao-pelvica-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-still.webp'), require('@/assets/moves/elevacao-pelvica-still-lit.webp')],
  },
  'elevacao-pelvica-na-maquina': {
    sheets: [
      [require('@/assets/moves/elevacao-pelvica-na-maquina.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-lit.webp')],
      [require('@/assets/moves/elevacao-pelvica-na-maquina-2.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-pelvica-na-maquina-first.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-pelvica-na-maquina-still.webp'), require('@/assets/moves/elevacao-pelvica-na-maquina-still-lit.webp')],
  },
  'cadeira-abdutora': {
    sheets: [
      [require('@/assets/moves/cadeira-abdutora.webp'), require('@/assets/moves/cadeira-abdutora-lit.webp')],
      [require('@/assets/moves/cadeira-abdutora-2.webp'), require('@/assets/moves/cadeira-abdutora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-abdutora-first.webp'), require('@/assets/moves/cadeira-abdutora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-abdutora-still.webp'), require('@/assets/moves/cadeira-abdutora-still-lit.webp')],
  },
  'cadeira-adutora': {
    sheets: [
      [require('@/assets/moves/cadeira-adutora.webp'), require('@/assets/moves/cadeira-adutora-lit.webp')],
      [require('@/assets/moves/cadeira-adutora-2.webp'), require('@/assets/moves/cadeira-adutora-2-lit.webp')],
    ],
    first: [require('@/assets/moves/cadeira-adutora-first.webp'), require('@/assets/moves/cadeira-adutora-first-lit.webp')],
    still: [require('@/assets/moves/cadeira-adutora-still.webp'), require('@/assets/moves/cadeira-adutora-still-lit.webp')],
  },
  'panturrilha-em-pe': {
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe.webp'), require('@/assets/moves/panturrilha-em-pe-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-first.webp'), require('@/assets/moves/panturrilha-em-pe-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-still.webp'), require('@/assets/moves/panturrilha-em-pe-still-lit.webp')],
  },
  'panturrilha-em-pe-com-halteres': {
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe-com-halteres.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-com-halteres-first.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-com-halteres-still.webp'), require('@/assets/moves/panturrilha-em-pe-com-halteres-still-lit.webp')],
  },
  'panturrilha-em-pe-no-smith': {
    sheets: [
      [require('@/assets/moves/panturrilha-em-pe-no-smith.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-em-pe-no-smith-first.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-em-pe-no-smith-still.webp'), require('@/assets/moves/panturrilha-em-pe-no-smith-still-lit.webp')],
  },
  'panturrilha-sentada': {
    sheets: [
      [require('@/assets/moves/panturrilha-sentada.webp'), require('@/assets/moves/panturrilha-sentada-lit.webp')],
    ],
    first: [require('@/assets/moves/panturrilha-sentada-first.webp'), require('@/assets/moves/panturrilha-sentada-first-lit.webp')],
    still: [require('@/assets/moves/panturrilha-sentada-still.webp'), require('@/assets/moves/panturrilha-sentada-still-lit.webp')],
  },
  'abdominal': {
    sheets: [
      [require('@/assets/moves/abdominal.webp'), require('@/assets/moves/abdominal-lit.webp')],
      [require('@/assets/moves/abdominal-2.webp'), require('@/assets/moves/abdominal-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-first.webp'), require('@/assets/moves/abdominal-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-still.webp'), require('@/assets/moves/abdominal-still-lit.webp')],
  },
  'abdominal-na-polia': {
    sheets: [
      [require('@/assets/moves/abdominal-na-polia.webp'), require('@/assets/moves/abdominal-na-polia-lit.webp')],
      [require('@/assets/moves/abdominal-na-polia-2.webp'), require('@/assets/moves/abdominal-na-polia-2-lit.webp')],
    ],
    first: [require('@/assets/moves/abdominal-na-polia-first.webp'), require('@/assets/moves/abdominal-na-polia-first-lit.webp')],
    still: [require('@/assets/moves/abdominal-na-polia-still.webp'), require('@/assets/moves/abdominal-na-polia-still-lit.webp')],
  },
  'elevacao-de-pernas': {
    sheets: [
      [require('@/assets/moves/elevacao-de-pernas.webp'), require('@/assets/moves/elevacao-de-pernas-lit.webp')],
      [require('@/assets/moves/elevacao-de-pernas-2.webp'), require('@/assets/moves/elevacao-de-pernas-2-lit.webp')],
    ],
    first: [require('@/assets/moves/elevacao-de-pernas-first.webp'), require('@/assets/moves/elevacao-de-pernas-first-lit.webp')],
    still: [require('@/assets/moves/elevacao-de-pernas-still.webp'), require('@/assets/moves/elevacao-de-pernas-still-lit.webp')],
  },
  'prancha': {
    sheets: [
      [require('@/assets/moves/prancha.webp'), require('@/assets/moves/prancha-lit.webp')],
    ],
    first: [require('@/assets/moves/prancha-first.webp'), require('@/assets/moves/prancha-first-lit.webp')],
    still: [require('@/assets/moves/prancha-still.webp'), require('@/assets/moves/prancha-still-lit.webp')],
  },
  'burpee': {
    sheets: [
      [require('@/assets/moves/burpee.webp'), require('@/assets/moves/burpee-lit.webp')],
      [require('@/assets/moves/burpee-2.webp'), require('@/assets/moves/burpee-2-lit.webp')],
      [require('@/assets/moves/burpee-3.webp'), require('@/assets/moves/burpee-3-lit.webp')],
    ],
    first: [require('@/assets/moves/burpee-first.webp'), require('@/assets/moves/burpee-first-lit.webp')],
    still: [require('@/assets/moves/burpee-still.webp'), require('@/assets/moves/burpee-still-lit.webp')],
  },
  'thruster': {
    sheets: [
      [require('@/assets/moves/thruster.webp'), require('@/assets/moves/thruster-lit.webp')],
      [require('@/assets/moves/thruster-2.webp'), require('@/assets/moves/thruster-2-lit.webp')],
    ],
    first: [require('@/assets/moves/thruster-first.webp'), require('@/assets/moves/thruster-first-lit.webp')],
    still: [require('@/assets/moves/thruster-still.webp'), require('@/assets/moves/thruster-still-lit.webp')],
  },
  'agachamento': {
    sheets: [
      [require('@/assets/moves/agachamento.webp'), require('@/assets/moves/agachamento-lit.webp')],
      [require('@/assets/moves/agachamento-2.webp'), require('@/assets/moves/agachamento-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-first.webp'), require('@/assets/moves/agachamento-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-still.webp'), require('@/assets/moves/agachamento-still-lit.webp')],
    down: true,
  },
  'agachamento-com-salto': {
    sheets: [
      [require('@/assets/moves/agachamento-com-salto.webp'), require('@/assets/moves/agachamento-com-salto-lit.webp')],
      [require('@/assets/moves/agachamento-com-salto-2.webp'), require('@/assets/moves/agachamento-com-salto-2-lit.webp')],
    ],
    first: [require('@/assets/moves/agachamento-com-salto-first.webp'), require('@/assets/moves/agachamento-com-salto-first-lit.webp')],
    still: [require('@/assets/moves/agachamento-com-salto-still.webp'), require('@/assets/moves/agachamento-com-salto-still-lit.webp')],
  },
  'afundo': {
    sheets: [
      [require('@/assets/moves/afundo.webp'), require('@/assets/moves/afundo-lit.webp')],
      [require('@/assets/moves/afundo-2.webp'), require('@/assets/moves/afundo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/afundo-first.webp'), require('@/assets/moves/afundo-first-lit.webp')],
    still: [require('@/assets/moves/afundo-still.webp'), require('@/assets/moves/afundo-still-lit.webp')],
    down: true,
  },
  'wall-ball': {
    sheets: [
      [require('@/assets/moves/wall-ball.webp'), require('@/assets/moves/wall-ball-lit.webp')],
      [require('@/assets/moves/wall-ball-2.webp'), require('@/assets/moves/wall-ball-2-lit.webp')],
    ],
    first: [require('@/assets/moves/wall-ball-first.webp'), require('@/assets/moves/wall-ball-first-lit.webp')],
    still: [require('@/assets/moves/wall-ball-still.webp'), require('@/assets/moves/wall-ball-still-lit.webp')],
  },
  'kettlebell-swing': {
    sheets: [
      [require('@/assets/moves/kettlebell-swing.webp'), require('@/assets/moves/kettlebell-swing-lit.webp')],
      [require('@/assets/moves/kettlebell-swing-2.webp'), require('@/assets/moves/kettlebell-swing-2-lit.webp')],
    ],
    first: [require('@/assets/moves/kettlebell-swing-first.webp'), require('@/assets/moves/kettlebell-swing-first-lit.webp')],
    still: [require('@/assets/moves/kettlebell-swing-still.webp'), require('@/assets/moves/kettlebell-swing-still-lit.webp')],
  },
  'box-jump': {
    sheets: [
      [require('@/assets/moves/box-jump.webp'), require('@/assets/moves/box-jump-lit.webp')],
      [require('@/assets/moves/box-jump-2.webp'), require('@/assets/moves/box-jump-2-lit.webp')],
      [require('@/assets/moves/box-jump-3.webp'), require('@/assets/moves/box-jump-3-lit.webp')],
    ],
    first: [require('@/assets/moves/box-jump-first.webp'), require('@/assets/moves/box-jump-first-lit.webp')],
    still: [require('@/assets/moves/box-jump-still.webp'), require('@/assets/moves/box-jump-still-lit.webp')],
  },
  'double-under': {
    sheets: [
      [require('@/assets/moves/double-under.webp'), require('@/assets/moves/double-under-lit.webp')],
    ],
    first: [require('@/assets/moves/double-under-first.webp'), require('@/assets/moves/double-under-first-lit.webp')],
    still: [require('@/assets/moves/double-under-still.webp'), require('@/assets/moves/double-under-still-lit.webp')],
    loop: 24,
  },
  'toes-to-bar': {
    sheets: [
      [require('@/assets/moves/toes-to-bar.webp'), require('@/assets/moves/toes-to-bar-lit.webp')],
      [require('@/assets/moves/toes-to-bar-2.webp'), require('@/assets/moves/toes-to-bar-2-lit.webp')],
      [require('@/assets/moves/toes-to-bar-3.webp'), require('@/assets/moves/toes-to-bar-3-lit.webp')],
    ],
    first: [require('@/assets/moves/toes-to-bar-first.webp'), require('@/assets/moves/toes-to-bar-first-lit.webp')],
    still: [require('@/assets/moves/toes-to-bar-still.webp'), require('@/assets/moves/toes-to-bar-still-lit.webp')],
  },
  'muscle-up': {
    sheets: [
      [require('@/assets/moves/muscle-up.webp'), require('@/assets/moves/muscle-up-lit.webp')],
      [require('@/assets/moves/muscle-up-2.webp'), require('@/assets/moves/muscle-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/muscle-up-first.webp'), require('@/assets/moves/muscle-up-first-lit.webp')],
    still: [require('@/assets/moves/muscle-up-still.webp'), require('@/assets/moves/muscle-up-still-lit.webp')],
  },
  'handstand-push-up': {
    sheets: [
      [require('@/assets/moves/handstand-push-up.webp'), require('@/assets/moves/handstand-push-up-lit.webp')],
      [require('@/assets/moves/handstand-push-up-2.webp'), require('@/assets/moves/handstand-push-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/handstand-push-up-first.webp'), require('@/assets/moves/handstand-push-up-first-lit.webp')],
    still: [require('@/assets/moves/handstand-push-up-still.webp'), require('@/assets/moves/handstand-push-up-still-lit.webp')],
  },
  'snatch': {
    sheets: [
      [require('@/assets/moves/snatch.webp'), require('@/assets/moves/snatch-lit.webp')],
      [require('@/assets/moves/snatch-2.webp'), require('@/assets/moves/snatch-2-lit.webp')],
      [require('@/assets/moves/snatch-3.webp'), require('@/assets/moves/snatch-3-lit.webp')],
    ],
    first: [require('@/assets/moves/snatch-first.webp'), require('@/assets/moves/snatch-first-lit.webp')],
    still: [require('@/assets/moves/snatch-still.webp'), require('@/assets/moves/snatch-still-lit.webp')],
  },
  'clean': {
    sheets: [
      [require('@/assets/moves/clean.webp'), require('@/assets/moves/clean-lit.webp')],
      [require('@/assets/moves/clean-2.webp'), require('@/assets/moves/clean-2-lit.webp')],
      [require('@/assets/moves/clean-3.webp'), require('@/assets/moves/clean-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-first.webp'), require('@/assets/moves/clean-first-lit.webp')],
    still: [require('@/assets/moves/clean-still.webp'), require('@/assets/moves/clean-still-lit.webp')],
  },
  'clean-and-jerk': {
    sheets: [
      [require('@/assets/moves/clean-and-jerk.webp'), require('@/assets/moves/clean-and-jerk-lit.webp')],
      [require('@/assets/moves/clean-and-jerk-2.webp'), require('@/assets/moves/clean-and-jerk-2-lit.webp')],
      [require('@/assets/moves/clean-and-jerk-3.webp'), require('@/assets/moves/clean-and-jerk-3-lit.webp')],
    ],
    first: [require('@/assets/moves/clean-and-jerk-first.webp'), require('@/assets/moves/clean-and-jerk-first-lit.webp')],
    still: [require('@/assets/moves/clean-and-jerk-still.webp'), require('@/assets/moves/clean-and-jerk-still-lit.webp')],
  },
  'deadlift': {
    sheets: [
      [require('@/assets/moves/deadlift.webp'), require('@/assets/moves/deadlift-lit.webp')],
      [require('@/assets/moves/deadlift-2.webp'), require('@/assets/moves/deadlift-2-lit.webp')],
    ],
    first: [require('@/assets/moves/deadlift-first.webp'), require('@/assets/moves/deadlift-first-lit.webp')],
    still: [require('@/assets/moves/deadlift-still.webp'), require('@/assets/moves/deadlift-still-lit.webp')],
  },
  'mountain-climber': {
    sheets: [
      [require('@/assets/moves/mountain-climber.webp'), require('@/assets/moves/mountain-climber-lit.webp')],
      [require('@/assets/moves/mountain-climber-2.webp'), require('@/assets/moves/mountain-climber-2-lit.webp')],
    ],
    first: [require('@/assets/moves/mountain-climber-first.webp'), require('@/assets/moves/mountain-climber-first-lit.webp')],
    still: [require('@/assets/moves/mountain-climber-still.webp'), require('@/assets/moves/mountain-climber-still-lit.webp')],
  },
  'polichinelo': {
    sheets: [
      [require('@/assets/moves/polichinelo.webp'), require('@/assets/moves/polichinelo-lit.webp')],
      [require('@/assets/moves/polichinelo-2.webp'), require('@/assets/moves/polichinelo-2-lit.webp')],
      [require('@/assets/moves/polichinelo-3.webp'), require('@/assets/moves/polichinelo-3-lit.webp')],
    ],
    first: [require('@/assets/moves/polichinelo-first.webp'), require('@/assets/moves/polichinelo-first-lit.webp')],
    still: [require('@/assets/moves/polichinelo-still.webp'), require('@/assets/moves/polichinelo-still-lit.webp')],
  },
  'sit-up': {
    sheets: [
      [require('@/assets/moves/sit-up.webp'), require('@/assets/moves/sit-up-lit.webp')],
      [require('@/assets/moves/sit-up-2.webp'), require('@/assets/moves/sit-up-2-lit.webp')],
    ],
    first: [require('@/assets/moves/sit-up-first.webp'), require('@/assets/moves/sit-up-first-lit.webp')],
    still: [require('@/assets/moves/sit-up-still.webp'), require('@/assets/moves/sit-up-still-lit.webp')],
  },
  'corrida': {
    sheets: [
      [require('@/assets/moves/corrida.webp'), require('@/assets/moves/corrida-lit.webp')],
    ],
    first: [require('@/assets/moves/corrida-first.webp'), require('@/assets/moves/corrida-first-lit.webp')],
    still: [require('@/assets/moves/corrida-still.webp'), require('@/assets/moves/corrida-still-lit.webp')],
    loop: 24,
  },
  'remo': {
    sheets: [
      [require('@/assets/moves/remo.webp'), require('@/assets/moves/remo-lit.webp')],
      [require('@/assets/moves/remo-2.webp'), require('@/assets/moves/remo-2-lit.webp')],
    ],
    first: [require('@/assets/moves/remo-first.webp'), require('@/assets/moves/remo-first-lit.webp')],
    still: [require('@/assets/moves/remo-still.webp'), require('@/assets/moves/remo-still-lit.webp')],
  },
  'corda': {
    sheets: [
      [require('@/assets/moves/corda.webp'), require('@/assets/moves/corda-lit.webp')],
      [require('@/assets/moves/corda-2.webp'), require('@/assets/moves/corda-2-lit.webp')],
    ],
    first: [require('@/assets/moves/corda-first.webp'), require('@/assets/moves/corda-first-lit.webp')],
    still: [require('@/assets/moves/corda-still.webp'), require('@/assets/moves/corda-still-lit.webp')],
  },
};
