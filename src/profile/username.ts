/** Regras do @ de cada pessoa, sem interface. As mesmas estão em firebase/firestore.rules. Testes em username.test.ts. */

export const MIN_USERNAME = 3;
export const MAX_USERNAME = 20;

/** Nomes que fariam alguém se passar pelo app. */
const RESERVED = ['admin', 'administrador', 'ajuda', 'oficial', 'suporte', 'support', 'equipe', 'seguranca', 'moderador'];

/** O que a pessoa digita vira um @ possível: minúsculas, sem acento, sem espaço e sem o próprio @. */
export const cleanUsername = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, MAX_USERNAME);

/** O que impede este @, ou `null` se só falta saber se está livre. */
export function usernameProblem(name: string): string | null {
  if (name.length < MIN_USERNAME) return `Use pelo menos ${MIN_USERNAME} caracteres.`;
  if (name.length > MAX_USERNAME) return `Use até ${MAX_USERNAME} caracteres.`;
  if (!/^[a-z0-9._]+$/.test(name)) return 'Use só letras, números, ponto e _.';
  if (!/^[a-z0-9]/.test(name)) return 'Comece com uma letra ou um número.';
  if (name.endsWith('.') || name.includes('..')) return 'O ponto fica entre duas letras.';
  if (RESERVED.includes(name) || name.includes('fitmeleon')) return 'Esse nome é reservado. Escolha outro.';
  return null;
}

/** Opções a partir do nome e do sobrenome, da mais limpa à que quase sempre está livre. */
export function usernameIdeas(fullName: string): string[] {
  const words = fullName.trim().split(/\s+/).map((w) => cleanUsername(w).replace(/[._]/g, '')).filter(Boolean);
  const [first, last] = [words[0] ?? '', words.length > 1 ? words[words.length - 1]! : ''];
  if (!first) return [];
  const tail = [...fullName].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 90, 7) + 10;
  const all = last ? [first + last, `${first}.${last}`, `${first}_${last}`, `${last}.${first}`, `${first}${last}${tail}`, `${first}.treina${tail}`] : [first, `${first}.treina`, `${first}${tail}`];
  return [...new Set(all.map((n) => n.slice(0, MAX_USERNAME)))].filter((n) => usernameProblem(n) === null);
}
