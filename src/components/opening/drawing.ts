/** A logo da abertura. Os traços são os de `ferramentas/marca/icones.mjs`, que gera o ícone do app. */

/** As duas folhas do rosto. Cada traço sai de baixo, sobe pelo meio e dá a volta: é o caminho da luz. */
export const LEFT = 'M501 608V467A176 176 0 0 0 325 292V435A176 174 0 0 0 501 608Z';
export const RIGHT = 'M523 608V467A176 176 0 0 1 699 292V435A176 174 0 0 1 523 608Z';
export const LEAVES = LEFT + RIGHT;
export const TAIL =
  'M503 577C474 535 462 490 458 424L456.4 415.0L453.4 406.6L449.1 398.9L443.6 392.1L437.1 386.5L429.8 382.1L422.1 379.1L414.1 377.5L406.1 377.2L398.2 378.3L390.8 380.7L384.1 384.3L378.1 388.9L373.1 394.3L369.2 400.4L366.5 406.9L364.9 413.7L364.5 420.5L365.3 427.2L367.1 433.5L370.0 439.2L373.7 444.3L378.1 448.6L383.1 452.0L388.5 454.4L394.1 455.8L399.7 456.2L405.2 455.7L410.4 454.2L415.1 452.0L419.2 449.0L422.7 445.5L425.5 441.5L427.4 437.3L428.6 432.8L428.9 428.4L428.5 424.2L427.4 420.1L425.7 416.5L423.4 413.3L420.7 410.7L417.7 408.7L414.5 407.3L411.2 406.5L408.0 406.3L404.9 406.7L402.0 407.6L399.5 408.9L397.4 410.6L395.7 412.5L394.4 414.7L393.6 416.9L393.3 419.0L393.4 421.1L393.9 423.0L394.6 424.7L395.7 426.1L396.9 427.1L398.2 427.9L399.5 428.3';
export const SMILE = 'M519 549C580 555 628 530 663 490';
export const EYE = { x: 620, y: 415, r: 51 };
/** A pupila fica um pouco para cima e para a direita: ele olha para quem abriu o app. */
export const PUPIL = { x: 631, y: 405, r: 24 };
/** O verde, o azul, o roxo, o vermelho e o laranja da marca, de um lado ao outro do rosto. */
export const RAINBOW = ['#2fd873', '#2f86ff', '#9a5cff', '#ff4545', '#ff9a1f'];
export const SPREAD = [0, 0.24, 0.5, 0.76, 1];
export const EDGES = { left: 325, right: 699 };
/** O centro do desenho e quantos pontos da tela valem uma unidade: os mesmos da imagem de abertura em `app.json` (200 para 520). */
export const MIDDLE = { x: 512, y: 450 };
export const UNIT = 200 / 520;

/** O fundo e o vidro apagado, iguais aos da imagem de abertura: a animação começa sem salto. */
export const NIGHT = '#0b0c0d';
export const GLASS = { fill: '#121518', line: '#2c3238', width: 7 };
/** O escuro dos recortes do rosto: olho, espiral e boca. */
export const CUT = '#08090b';

/** Em milissegundos, desde o primeiro quadro. */
export const BEAT = {
  /** A luz corre pelos tubos até aqui. */
  lit: 560,
  /** A cor toma a pele. */
  skin: 420,
  /** O olho abre. */
  eye: 600,
  /** As anilhas entram pelos lados e batem. */
  plates: 760,
  slam: 1000,
  /** O peso desce e ele empurra de volta. */
  low: 1150,
  high: 1370,
  rest: 1540,
  /** Mergulho no olho: a pupila vira a janela do app. */
  dive: 1600,
  end: 2200,
} as const;
