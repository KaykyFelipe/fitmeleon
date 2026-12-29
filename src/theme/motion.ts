import { withSequence, withTiming } from 'react-native-reanimated';

/** Tempos das animações, em milissegundos (docs/especificacao.md, seção 5). Nenhuma tela inventa o seu. */
export const TIME = {
  /** Botão e cartão que afundam ao toque. */
  touch: 90,
  /** Tubo apagando. */
  fade: 180,
  /** Troca de aba, de tela e de estado. */
  swap: 320,
  /** Linha que se desenha: percurso, gráfico, contorno. */
  trace: 800,
  /** Número subindo. */
  count: 900,
} as const;

/**
 * A festa da Sequência, em milissegundos desde o começo. É a única cena longa do app: um relógio só leva todas as peças.
 * Um toque pula para o fim.
 */
export const SHOW = {
  /** A faísca chega voando e para na frente do camaleão. */
  bait: 900,
  /** A língua vai (e volta no mesmo tempo). */
  lick: 120,
  /** A cor desce pelo corpo. */
  gulp: 1140,
  /** A pele racha, e a luz sai pelas frestas. */
  crack: 1500,
  /** Estoura: os cacos voam e o fogo cobre a tela. */
  blaze: 2140,
  full: 2320,
  /** O fogo se junta e toma a forma da chama. O que cobria a tela é puxado para dentro dela. */
  form: 2200,
  drain: 2860,
  drained: 3260,
  settle: 3180,
  /** Aqui começa quem só veio olhar: a chama se forma já no lugar. */
  short: 2700,
  /** O número rola. */
  roll: 3140,
  rolled: 3880,
  /** O cartão da semana sobe, e os dias acendem um a um. */
  card: 3620,
  days: 4040,
  /** Uma brasa salta da chama e cai no lugar do dia, que fica em brasa. */
  ember: 4220,
  touch: 4680,
  /** Dali salta a ficha do dia: sobe girando, esfria até a cor do treino e bate no lugar. */
  leap: 4820,
  land: 5600,
  words: 5760,
  end: 6900,
} as const;

/** Mola de pasta, papel, cartão e botão. */
export const SPRING = { damping: 14, stiffness: 170 } as const;

/** Mola de percurso longo, como pasta que entra e opção que sobe: chega rápido, passa um pouco e para. A de cima, com a massa padrão, balançaria por segundos. */
export const GLIDE = { mass: 1, damping: 17, stiffness: 170 } as const;

/** Mola de menu: aparece junto com o toque e assenta em 0,2 s. */
export const SNAP = { mass: 1, damping: 32, stiffness: 520 } as const;

/** Mola que fecha: chega sem passar do ponto. Tampa e papel que voltam para dentro não podem atravessar o fundo. */
export const SHUT = { mass: 1, damping: 30, stiffness: 210 } as const;

/** Mola da barra que encolhe até a casa, com o topo e o Novo post junto: assenta em meio segundo e passa só um pouco. */
export const FOLD = { mass: 1, damping: 21, stiffness: 170 } as const;
/** Quando ela já parou, em milissegundos. */
export const FOLD_MS = 560;

/** Intervalo entre itens que entram em sequência. Use em até oito itens. */
export const STAGGER = 60;

/** Tubo ligando: acende, falha duas vezes e firma. Nunca em ciclo, para não virar luz piscando. */
export const ignite = () =>
  withSequence(
    withTiming(1, { duration: 35 }),
    withTiming(0.12, { duration: 35 }),
    withTiming(0.8, { duration: 40 }),
    withTiming(0.25, { duration: 25 }),
    withTiming(1, { duration: 280 }),
  );
