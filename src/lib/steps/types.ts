/** O contador de passos do próprio aparelho, para quem não usa o Apple Saúde nem o Health Connect. */
export interface PhoneCounter {
  /** Quantos dias o aparelho guarda, contando hoje. */
  readonly days: number;
  available(): Promise<boolean>;
  /** Pede a permissão e começa a contar. */
  start(): Promise<boolean>;
  /** Ao abrir o app, sem pedir nada: no Android, a contagem precisa ser renovada. */
  renew(): Promise<void>;
  /** `null` sem nenhum registro no período. */
  read(from: Date, to: Date): Promise<number | null>;
  stop(): Promise<void>;
}
