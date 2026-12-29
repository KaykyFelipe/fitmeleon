/** O banco aceita 500 gravações por vez. A folga é do documento do corpo e dos registros de autorização. */
const DAYS_PER_TRIP = 400;

export type Grant = { id: string; withdrawnAt: unknown };
/** Uma ida ao banco: os dias de peso que saem, as autorizações retiradas e se é a última, a que apaga o documento do corpo. */
export type Trip = { days: string[]; grants: string[]; last: boolean };

/**
 * Como retirar a autorização dos dados do corpo sem deixar sobra. Os pesos saem primeiro: se a internet cair no meio,
 * a autorização ainda aparece em Configurações, e tocar de novo termina.
 */
export function withdrawal(days: string[], grants: Grant[]): Trip[] {
  const trips = Math.max(1, Math.ceil(days.length / DAYS_PER_TRIP));
  return Array.from({ length: trips }, (_, i) => {
    const last = i === trips - 1;
    return {
      days: days.slice(i * DAYS_PER_TRIP, (i + 1) * DAYS_PER_TRIP),
      grants: last ? grants.filter((g) => !g.withdrawnAt).map((g) => g.id) : [],
      last,
    };
  });
}
