import type { Pair } from './move-art';
import type { SportId } from './more-sports';

// Gerado junto com as imagens de assets/sports, por ferramentas/manequim/pack_esporte.py. Não mude à mão.

/** Onde há desenho dentro do quadro, em partes do lado dele. */
export type Box = [x: number, y: number, width: number, height: number];

/**
 * O gesto de um esporte: 32 quadros em duas folhas, que dão `turns` voltas em uma volta do relógio. Eles ficam mais juntos onde o corpo anda
 * rápido, e `pace` diz qual mostrar a cada 1/60 de segundo de uma volta: um caractere por passo, de '0' em diante.
 * `box`: o espaço do movimento inteiro; `stillBox`: o da imagem parada.
 */
export type SportArt = { sheets: Pair[]; first: Pair; still: Pair; loop: number; turns: number; pace: string; box: Box; stillBox: Box };

export const SPORT_ART: Record<SportId, () => SportArt> = {
  futebol: () => ({
    sheets: [
      [require('@/assets/sports/futebol.webp'), require('@/assets/sports/futebol-lit.webp')],
      [require('@/assets/sports/futebol-2.webp'), require('@/assets/sports/futebol-2-lit.webp')],
    ],
    first: [require('@/assets/sports/futebol-first.webp'), require('@/assets/sports/futebol-first-lit.webp')],
    still: [require('@/assets/sports/futebol-still.webp'), require('@/assets/sports/futebol-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.035, 0.138, 0.912, 0.84],
    stillBox: [0.237, 0.167, 0.385, 0.81],
    pace: '000011111111222222223333344445556666777778888999:::;;<<==>>>????@@@@@AAAABBBBCCCCDDDDDDEEEEEEEFFFFFFGGGGGHHHHIIIIIIJJJJJJKKKKKKLLLLMMMMNNNNNNNNNOOOOOOOOOOOOOOOO00000000',
  }),
  volei: () => ({
    sheets: [
      [require('@/assets/sports/volei.webp'), require('@/assets/sports/volei-lit.webp')],
      [require('@/assets/sports/volei-2.webp'), require('@/assets/sports/volei-2-lit.webp')],
    ],
    first: [require('@/assets/sports/volei-first.webp'), require('@/assets/sports/volei-first-lit.webp')],
    still: [require('@/assets/sports/volei-still.webp'), require('@/assets/sports/volei-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.228, 0.018, 0.54, 0.968],
    stillBox: [0.263, 0.047, 0.46, 0.77],
    pace: '00001111112222233334445566777888899::::;;;;<<<<=====>>>>>???@@@AAABBBCCCCDDDDDEEEEEFFFFGGHIJKKKKKKLLLLLLLLLLLLMMMMMMMMMMMMMMNNNNNNNNNNNNNNNNNOOOOOOOOOOOOOOOOOO000000000',
  }),
  basquete: () => ({
    sheets: [
      [require('@/assets/sports/basquete.webp'), require('@/assets/sports/basquete-lit.webp')],
      [require('@/assets/sports/basquete-2.webp'), require('@/assets/sports/basquete-2-lit.webp')],
    ],
    first: [require('@/assets/sports/basquete-first.webp'), require('@/assets/sports/basquete-first-lit.webp')],
    still: [require('@/assets/sports/basquete-still.webp'), require('@/assets/sports/basquete-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.305, 0.013, 0.388, 0.973],
    stillBox: [0.337, 0.088, 0.225, 0.875],
    pace: '0000000111111111222233455566666777789::;;<<<<=====>>>??@AABCCCDDDDDDEEEEEEEEEFFFFFFGGGGGHHHHHHIIIIIIJJJJJJKKKKKKKLLLLLLLMMMMMMMMMMMNNNNNNNNNNNNNNNOOOOOOOOOOOOOOO0000000',
  }),
  handebol: () => ({
    sheets: [
      [require('@/assets/sports/handebol.webp'), require('@/assets/sports/handebol-lit.webp')],
      [require('@/assets/sports/handebol-2.webp'), require('@/assets/sports/handebol-2-lit.webp')],
    ],
    first: [require('@/assets/sports/handebol-first.webp'), require('@/assets/sports/handebol-first-lit.webp')],
    still: [require('@/assets/sports/handebol-still.webp'), require('@/assets/sports/handebol-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.138, 0.017, 0.7, 0.972],
    stillBox: [0.252, 0.088, 0.577, 0.813],
    pace: '00000111111122223333344455556666677777778888888999999::::;;;<<<====>>>>>??????@@@@@AAAAABBBBBCCCCCCCCDDDDDDDEEFHIJKKKKLLLLLLLLMMMMMMNNNNNNNNNNNOOOOOOOOOOOOOOOOO00000000',
  }),
  tenis: () => ({
    sheets: [
      [require('@/assets/sports/tenis.webp'), require('@/assets/sports/tenis-lit.webp')],
      [require('@/assets/sports/tenis-2.webp'), require('@/assets/sports/tenis-2-lit.webp')],
    ],
    first: [require('@/assets/sports/tenis-first.webp'), require('@/assets/sports/tenis-first-lit.webp')],
    still: [require('@/assets/sports/tenis-still.webp'), require('@/assets/sports/tenis-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.028, 0.022, 0.952, 0.965],
    stillBox: [0.437, 0.28, 0.427, 0.702],
    pace: '0000111111222233333344444444555555566678:;=>???@@@@AAAABBBBCCCDDDDEEEEEFFFFFGGGGHHHIIIIIJJJJJJJJKKKKKKKKKLLLLLLLLLMMMMMMMMMMMMNNNNNNNNNNNNNNNNOOOOOOOOOOOOOOOOOO00000000',
  }),
  'tenis-de-mesa': () => ({
    sheets: [
      [require('@/assets/sports/tenis-de-mesa.webp'), require('@/assets/sports/tenis-de-mesa-lit.webp')],
      [require('@/assets/sports/tenis-de-mesa-2.webp'), require('@/assets/sports/tenis-de-mesa-2-lit.webp')],
    ],
    first: [require('@/assets/sports/tenis-de-mesa-first.webp'), require('@/assets/sports/tenis-de-mesa-first-lit.webp')],
    still: [require('@/assets/sports/tenis-de-mesa-still.webp'), require('@/assets/sports/tenis-de-mesa-still-lit.webp')],
    loop: 32,
    turns: 7,
    box: [0.128, 0.02, 0.787, 0.967],
    stillBox: [0.282, 0.038, 0.555, 0.943],
    pace: '00011112233344555666777788899:;;<<=>>?@@ABBCCDDDDEEEEEEEFFFFFGGGHHHIIJJJKKKLLLLLMMMMMMMMMMNNNNNNNNNNNNOOOOOOOOOOOO000000',
  }),
  badminton: () => ({
    sheets: [
      [require('@/assets/sports/badminton.webp'), require('@/assets/sports/badminton-lit.webp')],
      [require('@/assets/sports/badminton-2.webp'), require('@/assets/sports/badminton-2-lit.webp')],
    ],
    first: [require('@/assets/sports/badminton-first.webp'), require('@/assets/sports/badminton-first-lit.webp')],
    still: [require('@/assets/sports/badminton-still.webp'), require('@/assets/sports/badminton-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.138, 0.012, 0.737, 0.975],
    stillBox: [0.327, 0.045, 0.318, 0.873],
    pace: '0000111112222233334444444555555556666666777777888889999:::;;;<<==>>????@@@AAACDEGHHIIIIJJJJJJJJJKKKKKKKKLLLLLLLLMMMMMMMMMMMMNNNNNNNNNNNNNNNNNOOOOOOOOOOOOOOOOOO000000000',
  }),
  'muay-thai': () => ({
    sheets: [
      [require('@/assets/sports/muay-thai.webp'), require('@/assets/sports/muay-thai-lit.webp')],
      [require('@/assets/sports/muay-thai-2.webp'), require('@/assets/sports/muay-thai-2-lit.webp')],
    ],
    first: [require('@/assets/sports/muay-thai-first.webp'), require('@/assets/sports/muay-thai-first-lit.webp')],
    still: [require('@/assets/sports/muay-thai-still.webp'), require('@/assets/sports/muay-thai-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.068, 0.013, 0.828, 0.973],
    stillBox: [0.247, 0.035, 0.637, 0.943],
    pace: '00000000111111111112222223333334445566778899::;<<==>>>>????@@@AABCCDDEEFFFGGHHHIIIJJJJKKKKKKKKKLLLLLLLLLLLLMMMMMMMMMMMMMMMNNNNNNNNNNNNNNNNNNOOOOOOOOOOOOOOOOOOO000000000',
  }),
  boxe: () => ({
    sheets: [
      [require('@/assets/sports/boxe.webp'), require('@/assets/sports/boxe-lit.webp')],
      [require('@/assets/sports/boxe-2.webp'), require('@/assets/sports/boxe-2-lit.webp')],
    ],
    first: [require('@/assets/sports/boxe-first.webp'), require('@/assets/sports/boxe-first-lit.webp')],
    still: [require('@/assets/sports/boxe-still.webp'), require('@/assets/sports/boxe-still-lit.webp')],
    loop: 32,
    turns: 7,
    box: [0.168, 0.012, 0.64, 0.975],
    stillBox: [0.168, 0.025, 0.64, 0.962],
    pace: '0000011111123345666777778889:;;<<=>?@@ABBBBCCCCCCDDDEFFGHIIJJJJKKKKKKKKLLLLLLLLLLMMMMMMMMMMNNNNNNNNNNNOOOOOOOOOOOO000000',
  }),
  judo: () => ({
    sheets: [
      [require('@/assets/sports/judo.webp'), require('@/assets/sports/judo-lit.webp')],
      [require('@/assets/sports/judo-2.webp'), require('@/assets/sports/judo-2-lit.webp')],
    ],
    first: [require('@/assets/sports/judo-first.webp'), require('@/assets/sports/judo-first-lit.webp')],
    still: [require('@/assets/sports/judo-still.webp'), require('@/assets/sports/judo-still-lit.webp')],
    loop: 32,
    turns: 4,
    box: [0.195, 0.035, 0.598, 0.952],
    stillBox: [0.202, 0.18, 0.548, 0.798],
    pace: '0000000011111111111111222222222233333344445555566667777888999::;;;<<=====>>>>>>>>>????????????@@@@@@@@@@@@@@@@@@AAAAAAAAAAAAAAAABBBBBBCCDDEEFFGGGHHHHIIIIIJJJJJKKKKKLLLLMMMMMNNNNNNNNNNOOOOOOOOOOOOOOOOO0000000000',
  }),
  carate: () => ({
    sheets: [
      [require('@/assets/sports/carate.webp'), require('@/assets/sports/carate-lit.webp')],
      [require('@/assets/sports/carate-2.webp'), require('@/assets/sports/carate-2-lit.webp')],
    ],
    first: [require('@/assets/sports/carate-first.webp'), require('@/assets/sports/carate-first-lit.webp')],
    still: [require('@/assets/sports/carate-still.webp'), require('@/assets/sports/carate-still-lit.webp')],
    loop: 32,
    turns: 6,
    box: [0.16, 0.013, 0.68, 0.973],
    stillBox: [0.16, 0.023, 0.668, 0.963],
    pace: '00000001111111111222223468:<<====>>>>>>>>>>>????????????????@@@@@@@@@@@AAAAABBCCDEFGIIJKKLLLMMMMMMMMMMNNNNNNNNNNNNNNNOOOOOOOOOOOOOOO00000000',
  }),
  natacao: () => ({
    sheets: [
      [require('@/assets/sports/natacao.webp'), require('@/assets/sports/natacao-lit.webp')],
      [require('@/assets/sports/natacao-2.webp'), require('@/assets/sports/natacao-2-lit.webp')],
    ],
    first: [require('@/assets/sports/natacao-first.webp'), require('@/assets/sports/natacao-first-lit.webp')],
    still: [require('@/assets/sports/natacao-still.webp'), require('@/assets/sports/natacao-still-lit.webp')],
    loop: 32,
    turns: 7,
    box: [0.013, 0.265, 0.973, 0.468],
    stillBox: [0.092, 0.283, 0.883, 0.372],
    pace: '001111222333444455556666777888999:::;;;;<<<<=====>>>>>????@@@@AAAABBBCCCDDDDEEEEFFFFGGGHHHIIIJJJKKKKLLLLMMMMMNNNNNOOOO00',
  }),
  surfe: () => ({
    sheets: [
      [require('@/assets/sports/surfe.webp'), require('@/assets/sports/surfe-lit.webp')],
      [require('@/assets/sports/surfe-2.webp'), require('@/assets/sports/surfe-2-lit.webp')],
    ],
    first: [require('@/assets/sports/surfe-first.webp'), require('@/assets/sports/surfe-first-lit.webp')],
    still: [require('@/assets/sports/surfe-still.webp'), require('@/assets/sports/surfe-still-lit.webp')],
    loop: 32,
    turns: 3,
    box: [0.055, 0.093, 0.89, 0.872],
    stillBox: [0.055, 0.287, 0.89, 0.678],
    pace: '000000111111111112222222223333333344444444555555555556666666666666666666677777777777777777777888888888899999:::::;;;<<<<====>>>>????@@@@@AAAAAAAABBBBBBBBBBCCCCCCCDDDDDEEEEEFFFFGGGGGHHHHHIIIIIIJJJJJJJJJJJJJJKKKKKKKKKKKKKKKKKKKKLLLLLLLLLLLLLLLMMMMMMMMMMMNNNNNNNNNNOOOOOOOOOOO0000000',
  }),
  remo: () => ({
    sheets: [
      [require('@/assets/sports/remo.webp'), require('@/assets/sports/remo-lit.webp')],
      [require('@/assets/sports/remo-2.webp'), require('@/assets/sports/remo-2-lit.webp')],
    ],
    first: [require('@/assets/sports/remo-first.webp'), require('@/assets/sports/remo-first-lit.webp')],
    still: [require('@/assets/sports/remo-still.webp'), require('@/assets/sports/remo-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.013, 0.178, 0.973, 0.643],
    stillBox: [0.013, 0.18, 0.973, 0.642],
    pace: '0000011111111222223333444445556666777889:;;<<==>>>>????????@@@@@@@AAAABBBCCCDDDDEEEEEFFFFFFGGGGGGHHHHHHHIIIIIIIIJJJJJJJJKKKKKKKLLLLLLLMMMMMMMNNNNNNNNNOOOOOOOOOOOO000000',
  }),
  ioga: () => ({
    sheets: [
      [require('@/assets/sports/ioga.webp'), require('@/assets/sports/ioga-lit.webp')],
      [require('@/assets/sports/ioga-2.webp'), require('@/assets/sports/ioga-2-lit.webp')],
    ],
    first: [require('@/assets/sports/ioga-first.webp'), require('@/assets/sports/ioga-first-lit.webp')],
    still: [require('@/assets/sports/ioga-still.webp'), require('@/assets/sports/ioga-still-lit.webp')],
    loop: 32,
    turns: 2,
    box: [0.012, 0.178, 0.975, 0.808],
    stillBox: [0.073, 0.272, 0.913, 0.715],
    pace: '0000001111111112222223333344444555556666677777788888888889999999999999:::::::::::::;;;;;;;;;;;;<<<<<<<<<<<<<================>>>>>>>>>>>>>>>>>>>>>>>>>>???????????????????????????????????????@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBCCCCCCCCCCCCCCCDDDDDDDDDDDDDEEEEEEEEEEEEFFFFFFFFFFFFFGGGGGGGGGGGGGHHHHHHHHHHIIIIIIIJJJJJJKKKKKKLLLLLMMMMMMNNNNNNNOOOOOOOOOOO0000000',
  }),
  skate: () => ({
    sheets: [
      [require('@/assets/sports/skate.webp'), require('@/assets/sports/skate-lit.webp')],
      [require('@/assets/sports/skate-2.webp'), require('@/assets/sports/skate-2-lit.webp')],
    ],
    first: [require('@/assets/sports/skate-first.webp'), require('@/assets/sports/skate-first-lit.webp')],
    still: [require('@/assets/sports/skate-still.webp'), require('@/assets/sports/skate-still-lit.webp')],
    loop: 32,
    turns: 5,
    box: [0.125, 0.005, 0.752, 0.987],
    stillBox: [0.16, 0.01, 0.69, 0.788],
    pace: '000011111122223333334444455667899:;;<<===>>>????@@@@@@AAAAABBBBCCCDDEEEFFGGGHHHHIIIIIIJJJJJJJJKKKKKKKKKLLLLLLLLLLLMMMMMMMMMMMMMNNNNNNNNNNNNNNNOOOOOOOOOOOOOOOOO000000000',
  }),
  danca: () => ({
    sheets: [
      [require('@/assets/sports/danca.webp'), require('@/assets/sports/danca-lit.webp')],
      [require('@/assets/sports/danca-2.webp'), require('@/assets/sports/danca-2-lit.webp')],
    ],
    first: [require('@/assets/sports/danca-first.webp'), require('@/assets/sports/danca-first-lit.webp')],
    still: [require('@/assets/sports/danca-still.webp'), require('@/assets/sports/danca-still-lit.webp')],
    loop: 32,
    turns: 12,
    box: [0.108, 0.013, 0.782, 0.987],
    stillBox: [0.243, 0.017, 0.615, 0.962],
    pace: '011122333445677899:::;;<<<==>>???@@@AAABBCCCDDEFGGHIIJJJKKLLLMMNNOOO00',
  }),
};
