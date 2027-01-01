/**
 * Onde a pilha de refeições e o Leon estão na aba Dieta, medidos no toque que abre a conversa. Quando a dieta nova fica pronta, as pastas e ele pulam para
 * estes lugares, e a aba aparece por baixo sem nada sair do lugar.
 */
type Spot = { x: number; y: number };
/** `start`: os pés do Leon no convite, de onde ele pula para a conversa. */
export const landing: { pile: Spot | null; leon: Spot | null; start: Spot | null } = { pile: null, leon: null, start: null };
