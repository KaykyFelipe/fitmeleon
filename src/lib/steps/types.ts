/** De onde vêm os passos: o Apple Saúde (`health`) ou o contador do próprio aparelho (`phone`). */
export type StepSource = 'health' | 'phone';

/** O que a pessoa liga: os passos do dia e as calorias que o relógio gravou nos treinos. */
export type HealthPart = 'steps' | 'calories';

/** O que a pessoa liberou na tela do celular, e em qual. `parts` vazio é uma recusa. */
export type Asked = { source: StepSource; parts: HealthPart[] };

/** O contador de passos do próprio aparelho: o único no Android e, no iPhone, o de quem não usa o Apple Saúde. */
export interface PhoneCounter {
  /** Quantos dias o aparelho guarda, contando hoje. */
  readonly days: number;
  available(): Promise<boolean>;
  /** Abre o pedido do celular. Nada começa a contar aqui. */
  allow(): Promise<boolean>;
  /** Começa a contar. Repetir não faz mal: no Android, a contagem precisa ser renovada ao abrir o app. */
  count(): Promise<void>;
  /** `null` sem nenhum registro no período. */
  read(from: Date, to: Date): Promise<number | null>;
  stop(): Promise<void>;
  /** Avisa a cada passo, com o app aberto. `more`: passos desde que começou a avisar, ou `null` quando `read` já traz o número certo na hora. Devolve como parar. */
  watch(onStep: (more: number | null) => void): () => void;
}
