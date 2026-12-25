import type { Muscle } from './muscles.ts';

export const EQUIPMENT = ['Barra', 'Halteres', 'Polia', 'Máquina', 'Smith', 'Kettlebell', 'Elástico', 'Peso do corpo', 'Outros'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export type Exercise = {
  id: string;
  name: string;
  /** `gym` se registra com séries e carga; `functional`, como movimento de WOD ou de treino em casa. */
  kind: 'gym' | 'functional';
  equipment: Equipment;
  primary: Muscle;
  secondary: Muscle[];
};

/** Compara nomes sem ligar para maiúscula, acento ou espaço a mais. */
export const sameName = (name: string) =>
  name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

type Row = [name: string, equipment: Equipment, primary: Muscle, ...secondary: Muscle[]];

const GYM: Row[] = [
  ['Supino reto', 'Barra', 'chest', 'shoulders', 'triceps'],
  ['Supino inclinado', 'Barra', 'chest', 'shoulders', 'triceps'],
  ['Supino com halteres', 'Halteres', 'chest', 'shoulders', 'triceps'],
  ['Supino inclinado com halteres', 'Halteres', 'chest', 'shoulders', 'triceps'],
  ['Supino na máquina', 'Máquina', 'chest', 'shoulders', 'triceps'],
  ['Supino reto no Smith', 'Smith', 'chest', 'shoulders', 'triceps'],
  ['Supino inclinado no Smith', 'Smith', 'chest', 'shoulders', 'triceps'],
  ['Crucifixo', 'Halteres', 'chest', 'shoulders'],
  ['Crossover', 'Polia', 'chest', 'shoulders'],
  ['Crucifixo na máquina', 'Máquina', 'chest', 'shoulders'],
  ['Flexão', 'Peso do corpo', 'chest', 'triceps', 'shoulders'],
  ['Desenvolvimento', 'Barra', 'shoulders', 'triceps'],
  ['Desenvolvimento com halteres', 'Halteres', 'shoulders', 'triceps'],
  ['Desenvolvimento na máquina', 'Máquina', 'shoulders', 'triceps'],
  ['Desenvolvimento no Smith', 'Smith', 'shoulders', 'triceps'],
  ['Elevação lateral', 'Halteres', 'shoulders'],
  ['Elevação lateral na polia', 'Polia', 'shoulders'],
  ['Elevação lateral com elástico', 'Elástico', 'shoulders'],
  ['Elevação frontal', 'Halteres', 'shoulders'],
  ['Elevação frontal na polia', 'Polia', 'shoulders'],
  ['Face pull', 'Polia', 'shoulders', 'traps', 'back'],
  ['Crucifixo invertido', 'Máquina', 'shoulders', 'back', 'traps'],
  ['Remada alta', 'Barra', 'shoulders', 'traps', 'biceps'],
  ['Encolhimento', 'Halteres', 'traps'],
  ['Encolhimento com barra', 'Barra', 'traps'],
  ['Puxada na frente', 'Polia', 'back', 'biceps'],
  ['Pulldown com braço reto', 'Polia', 'back', 'triceps'],
  ['Barra fixa', 'Peso do corpo', 'back', 'biceps', 'forearms'],
  ['Remada curvada', 'Barra', 'back', 'biceps', 'lowerBack'],
  ['Remada baixa', 'Polia', 'back', 'biceps'],
  ['Remada unilateral', 'Halteres', 'back', 'biceps'],
  ['Remada na máquina', 'Máquina', 'back', 'biceps'],
  ['Remada com kettlebell', 'Kettlebell', 'back', 'biceps'],
  ['Remada com elástico', 'Elástico', 'back', 'biceps'],
  ['Rosca direta', 'Barra', 'biceps', 'forearms'],
  ['Rosca alternada', 'Halteres', 'biceps', 'forearms'],
  ['Rosca na polia', 'Polia', 'biceps', 'forearms'],
  ['Rosca com elástico', 'Elástico', 'biceps', 'forearms'],
  ['Rosca martelo', 'Halteres', 'biceps', 'forearms'],
  ['Rosca martelo na polia', 'Polia', 'biceps', 'forearms'],
  ['Rosca Scott', 'Barra', 'biceps', 'forearms'],
  ['Rosca Scott com halter', 'Halteres', 'biceps', 'forearms'],
  ['Rosca Scott na máquina', 'Máquina', 'biceps', 'forearms'],
  ['Rosca inversa', 'Barra', 'forearms', 'biceps'],
  ['Rosca inversa na polia', 'Polia', 'forearms', 'biceps'],
  ['Tríceps na polia', 'Polia', 'triceps'],
  ['Tríceps coice', 'Halteres', 'triceps'],
  ['Tríceps com elástico', 'Elástico', 'triceps'],
  ['Tríceps testa', 'Barra', 'triceps'],
  ['Tríceps testa com halteres', 'Halteres', 'triceps'],
  ['Tríceps testa na polia', 'Polia', 'triceps'],
  ['Tríceps francês', 'Halteres', 'triceps'],
  ['Tríceps francês com barra', 'Barra', 'triceps'],
  ['Tríceps francês na polia', 'Polia', 'triceps'],
  ['Mergulho', 'Peso do corpo', 'triceps', 'chest', 'shoulders'],
  ['Agachamento livre', 'Barra', 'quads', 'glutes', 'hamstrings', 'lowerBack'],
  ['Agachamento com halteres', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Agachamento no Smith', 'Smith', 'quads', 'glutes', 'hamstrings'],
  ['Agachamento goblet', 'Kettlebell', 'quads', 'glutes', 'abs'],
  ['Agachamento goblet com halter', 'Halteres', 'quads', 'glutes', 'abs'],
  ['Agachamento búlgaro', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Agachamento búlgaro com barra', 'Barra', 'quads', 'glutes', 'hamstrings'],
  ['Afundo com halteres', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Afundo com barra', 'Barra', 'quads', 'glutes', 'hamstrings'],
  ['Hack', 'Máquina', 'quads', 'glutes'],
  ['Leg press', 'Máquina', 'quads', 'glutes', 'hamstrings'],
  ['Cadeira extensora', 'Máquina', 'quads'],
  ['Mesa flexora', 'Máquina', 'hamstrings', 'calves'],
  ['Cadeira flexora', 'Máquina', 'hamstrings', 'calves'],
  ['Levantamento terra', 'Barra', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Levantamento terra com halteres', 'Halteres', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Stiff', 'Barra', 'hamstrings', 'glutes', 'lowerBack'],
  ['Stiff com halteres', 'Halteres', 'hamstrings', 'glutes', 'lowerBack'],
  ['Stiff com kettlebell', 'Kettlebell', 'hamstrings', 'glutes', 'lowerBack'],
  ['Extensão lombar', 'Peso do corpo', 'lowerBack', 'glutes', 'hamstrings'],
  ['Elevação pélvica', 'Barra', 'glutes', 'hamstrings'],
  ['Elevação pélvica na máquina', 'Máquina', 'glutes', 'hamstrings'],
  ['Cadeira abdutora', 'Máquina', 'glutes'],
  ['Cadeira adutora', 'Máquina', 'adductors'],
  ['Panturrilha em pé', 'Máquina', 'calves'],
  ['Panturrilha em pé com halteres', 'Halteres', 'calves'],
  ['Panturrilha em pé no Smith', 'Smith', 'calves'],
  ['Panturrilha sentada', 'Máquina', 'calves'],
  ['Abdominal', 'Peso do corpo', 'abs'],
  ['Abdominal na polia', 'Polia', 'abs'],
  ['Elevação de pernas', 'Peso do corpo', 'abs', 'forearms'],
  ['Prancha', 'Peso do corpo', 'abs', 'lowerBack', 'shoulders'],
];

const FUNCTIONAL: Row[] = [
  ['Burpee', 'Peso do corpo', 'chest', 'quads', 'shoulders', 'triceps'],
  ['Thruster', 'Barra', 'quads', 'shoulders', 'glutes', 'triceps'],
  ['Agachamento', 'Peso do corpo', 'quads', 'glutes'],
  ['Agachamento com salto', 'Peso do corpo', 'quads', 'glutes', 'calves'],
  ['Afundo', 'Peso do corpo', 'quads', 'glutes', 'hamstrings'],
  ['Wall ball', 'Outros', 'quads', 'shoulders', 'glutes'],
  ['Kettlebell swing', 'Kettlebell', 'glutes', 'hamstrings', 'lowerBack', 'shoulders'],
  ['Box jump', 'Outros', 'quads', 'glutes', 'calves'],
  ['Double under', 'Outros', 'calves', 'shoulders'],
  ['Toes to bar', 'Peso do corpo', 'abs', 'back', 'forearms'],
  ['Muscle up', 'Peso do corpo', 'back', 'chest', 'triceps', 'biceps'],
  ['Handstand push up', 'Peso do corpo', 'shoulders', 'triceps'],
  ['Snatch', 'Barra', 'hamstrings', 'shoulders', 'back', 'traps', 'quads'],
  ['Clean', 'Barra', 'hamstrings', 'traps', 'back', 'quads'],
  ['Clean and jerk', 'Barra', 'quads', 'shoulders', 'hamstrings', 'traps', 'triceps'],
  ['Deadlift', 'Barra', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Mountain climber', 'Peso do corpo', 'abs', 'shoulders', 'quads'],
  ['Polichinelo', 'Peso do corpo', 'calves', 'shoulders'],
  ['Sit up', 'Peso do corpo', 'abs'],
  ['Corrida', 'Peso do corpo', 'quads', 'calves', 'hamstrings'],
  ['Remo', 'Máquina', 'back', 'quads', 'hamstrings', 'biceps'],
  ['Corda', 'Outros', 'back', 'biceps', 'forearms'],
];

const build = (kind: Exercise['kind']) => ([name, equipment, primary, ...secondary]: Row): Exercise => ({
  id: sameName(name).replace(/ /g, '-'), name, kind, equipment, primary, secondary,
});

export const EXERCISES: Exercise[] = [...GYM.map(build('gym')), ...FUNCTIONAL.map(build('functional'))];

const BY_NAME = new Map(EXERCISES.map((e) => [sameName(e.name), e]));

/** Exercício do catálogo com esse nome, mesmo com a carga junto ("Thruster 40 kg"); `undefined` quando a pessoa escreveu outro. */
export const findExercise = (name: string) => BY_NAME.get(sameName(name.replace(/\d+([.,]\d+)?\s*(kg|lb)\b/i, '')));

/**
 * O mesmo exercício com cada equipamento. São exercícios separados de propósito: 20 kg na polia não são 20 kg no halter,
 * e a última carga de um não serve para o outro.
 */
const FAMILIES: string[][] = [
  ['Supino reto', 'Supino com halteres', 'Supino na máquina', 'Supino reto no Smith'],
  ['Supino inclinado', 'Supino inclinado com halteres', 'Supino inclinado no Smith'],
  ['Crucifixo', 'Crossover', 'Crucifixo na máquina'],
  ['Desenvolvimento', 'Desenvolvimento com halteres', 'Desenvolvimento na máquina', 'Desenvolvimento no Smith'],
  ['Elevação lateral', 'Elevação lateral na polia', 'Elevação lateral com elástico'],
  ['Elevação frontal', 'Elevação frontal na polia'],
  ['Encolhimento', 'Encolhimento com barra'],
  ['Remada curvada', 'Remada unilateral', 'Remada baixa', 'Remada na máquina', 'Remada com kettlebell', 'Remada com elástico'],
  ['Rosca direta', 'Rosca alternada', 'Rosca na polia', 'Rosca com elástico'],
  ['Rosca inversa', 'Rosca inversa na polia'],
  ['Rosca martelo', 'Rosca martelo na polia'],
  ['Rosca Scott', 'Rosca Scott com halter', 'Rosca Scott na máquina'],
  ['Tríceps na polia', 'Tríceps coice', 'Tríceps com elástico'],
  ['Tríceps testa', 'Tríceps testa com halteres', 'Tríceps testa na polia'],
  ['Tríceps francês', 'Tríceps francês com barra', 'Tríceps francês na polia'],
  ['Agachamento livre', 'Agachamento com halteres', 'Hack', 'Agachamento no Smith', 'Agachamento'],
  ['Agachamento goblet', 'Agachamento goblet com halter'],
  ['Agachamento búlgaro', 'Agachamento búlgaro com barra'],
  ['Afundo', 'Afundo com halteres', 'Afundo com barra'],
  ['Levantamento terra', 'Levantamento terra com halteres'],
  ['Stiff', 'Stiff com halteres', 'Stiff com kettlebell'],
  ['Elevação pélvica', 'Elevação pélvica na máquina'],
  ['Panturrilha em pé', 'Panturrilha em pé com halteres', 'Panturrilha em pé no Smith'],
  ['Abdominal', 'Abdominal na polia'],
];

const FAMILY = new Map(FAMILIES.flatMap((names) => names.map((n) => [sameName(n), names.map((m) => BY_NAME.get(sameName(m))!)] as const)));

/** O exercício com cada equipamento em que dá para fazer, ele incluído. Vazia quando só existe um jeito. */
export const variantsOf = (name: string): Exercise[] => FAMILY.get(sameName(findExercise(name)?.name ?? name)) ?? [];

/** Busca por nome, músculo ou equipamento. Com músculo escolhido, os que têm ele como principal vêm antes. */
export function searchExercises(filter: { text?: string; muscle?: Muscle | null; equipment?: Equipment | null }, names: Record<Muscle, string>): Exercise[] {
  const words = sameName(filter.text ?? '').split(' ').filter(Boolean);
  const found = EXERCISES.filter((e) => {
    if (filter.equipment && e.equipment !== filter.equipment) return false;
    if (filter.muscle && e.primary !== filter.muscle && !e.secondary.includes(filter.muscle)) return false;
    const text = sameName(`${e.name} ${names[e.primary]} ${e.equipment}`);
    return words.every((w) => text.includes(w));
  });
  return filter.muscle ? found.sort((a, b) => Number(b.primary === filter.muscle) - Number(a.primary === filter.muscle)) : found;
}
