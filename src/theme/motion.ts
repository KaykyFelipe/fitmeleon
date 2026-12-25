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

/** Mola de pasta, papel, cartão e botão. */
export const SPRING = { damping: 14, stiffness: 170 } as const;

/** Mola de percurso longo, como pasta que entra e opção que sobe: chega rápido, passa um pouco e para. A de cima, com a massa padrão, balançaria por segundos. */
export const GLIDE = { mass: 1, damping: 17, stiffness: 170 } as const;

/** Mola de menu: aparece junto com o toque e assenta em 0,2 s. */
export const SNAP = { mass: 1, damping: 32, stiffness: 520 } as const;

/** Mola que fecha: chega sem passar do ponto. Tampa e papel que voltam para dentro não podem atravessar o fundo. */
export const SHUT = { mass: 1, damping: 30, stiffness: 210 } as const;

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
