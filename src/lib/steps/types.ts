/** De onde vêm os passos: o Apple Saúde ou o Health Connect (`health`), ou o contador do próprio aparelho (`phone`). */
export type StepSource = 'health' | 'phone';

/** O que a pessoa liga: os passos do dia e as calorias que o relógio gravou nos treinos. */
export type HealthPart = 'steps' | 'calories';

/** O que a pessoa liberou na tela do celular, e em qual. `parts` vazio é uma recusa. */
export type Asked = { source: StepSource; parts: HealthPart[] };

/** O contador de passos do próprio aparelho, para quem não usa o Apple Saúde nem o Health Connect. */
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
}

/** O app da Samsung. Ele só manda os passos para o Health Connect depois que a pessoa libera dentro dele. */
export interface SamsungHealth {
  installed(): boolean;
  open(): void;
}
