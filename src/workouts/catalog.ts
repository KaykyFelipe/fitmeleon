import type { MoveId } from './figure.ts';
import type { Muscle } from './muscles.ts';

/** O que fica na mão do boneco. */
export type Load = 'bar' | 'dumbbell' | 'ball' | 'bell' | 'none';
export const EQUIPMENT = ['Barra', 'Halteres', 'Polia', 'Máquina', 'Peso do corpo', 'Outros'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export type Exercise = {
  id: string;
  name: string;
  /** `gym` se registra com séries e carga; `functional`, como movimento de WOD ou de treino em casa. */
  kind: 'gym' | 'functional';
  move: MoveId;
  load: Load;
  equipment: Equipment;
  primary: Muscle;
  secondary: Muscle[];
};

/** Compara nomes sem ligar para maiúscula, acento ou espaço a mais. */
export const sameName = (name: string) =>
  name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

type Row = [name: string, move: MoveId, load: Load, equipment: Equipment, primary: Muscle, ...secondary: Muscle[]];

const GYM: Row[] = [
  ['Supino reto', 'bench', 'bar', 'Barra', 'chest', 'shoulders', 'triceps'],
  ['Supino inclinado', 'incline', 'bar', 'Barra', 'chest', 'shoulders', 'triceps'],
  ['Supino com halteres', 'bench', 'dumbbell', 'Halteres', 'chest', 'shoulders', 'triceps'],
  ['Supino inclinado com halteres', 'incline', 'dumbbell', 'Halteres', 'chest', 'shoulders', 'triceps'],
  ['Supino na máquina', 'chestPress', 'none', 'Máquina', 'chest', 'shoulders', 'triceps'],
  ['Crucifixo', 'fly', 'dumbbell', 'Halteres', 'chest', 'shoulders'],
  ['Crossover', 'crossover', 'none', 'Polia', 'chest', 'shoulders'],
  ['Crucifixo na máquina', 'fly', 'none', 'Máquina', 'chest', 'shoulders'],
  ['Flexão', 'pushup', 'none', 'Peso do corpo', 'chest', 'triceps', 'shoulders'],
  ['Desenvolvimento', 'press', 'bar', 'Barra', 'shoulders', 'triceps'],
  ['Desenvolvimento com halteres', 'press', 'dumbbell', 'Halteres', 'shoulders', 'triceps'],
  ['Desenvolvimento na máquina', 'seatedPress', 'none', 'Máquina', 'shoulders', 'triceps'],
  ['Elevação lateral', 'lateral', 'dumbbell', 'Halteres', 'shoulders'],
  ['Elevação lateral na polia', 'cableLateral', 'none', 'Polia', 'shoulders'],
  ['Elevação frontal', 'front', 'dumbbell', 'Halteres', 'shoulders'],
  ['Elevação frontal na polia', 'cableFront', 'none', 'Polia', 'shoulders'],
  ['Face pull', 'facepull', 'none', 'Polia', 'shoulders', 'traps', 'back'],
  ['Encolhimento', 'shrug', 'dumbbell', 'Halteres', 'traps'],
  ['Encolhimento com barra', 'shrug', 'bar', 'Barra', 'traps'],
  ['Puxada na frente', 'pulldown', 'none', 'Polia', 'back', 'biceps'],
  ['Barra fixa', 'pullup', 'none', 'Peso do corpo', 'back', 'biceps', 'forearms'],
  ['Remada curvada', 'row', 'bar', 'Barra', 'back', 'biceps', 'lowerBack'],
  ['Remada baixa', 'seatedRow', 'none', 'Polia', 'back', 'biceps'],
  ['Remada unilateral', 'row', 'dumbbell', 'Halteres', 'back', 'biceps'],
  ['Remada na máquina', 'machineRow', 'none', 'Máquina', 'back', 'biceps'],
  ['Rosca direta', 'curl', 'bar', 'Barra', 'biceps', 'forearms'],
  ['Rosca alternada', 'curl', 'dumbbell', 'Halteres', 'biceps', 'forearms'],
  ['Rosca na polia', 'cableCurl', 'none', 'Polia', 'biceps', 'forearms'],
  ['Rosca martelo', 'curl', 'dumbbell', 'Halteres', 'biceps', 'forearms'],
  ['Rosca martelo na polia', 'cableCurl', 'none', 'Polia', 'biceps', 'forearms'],
  ['Rosca Scott', 'preacher', 'bar', 'Barra', 'biceps', 'forearms'],
  ['Rosca Scott com halter', 'preacher', 'dumbbell', 'Halteres', 'biceps', 'forearms'],
  ['Rosca Scott na máquina', 'preacher', 'none', 'Máquina', 'biceps', 'forearms'],
  ['Tríceps na polia', 'pushdown', 'none', 'Polia', 'triceps'],
  ['Tríceps coice', 'kickback', 'dumbbell', 'Halteres', 'triceps'],
  ['Tríceps testa', 'skull', 'bar', 'Barra', 'triceps'],
  ['Tríceps testa com halteres', 'skull', 'dumbbell', 'Halteres', 'triceps'],
  ['Tríceps testa na polia', 'cableSkull', 'none', 'Polia', 'triceps'],
  ['Tríceps francês', 'overhead', 'dumbbell', 'Halteres', 'triceps'],
  ['Tríceps francês com barra', 'overhead', 'bar', 'Barra', 'triceps'],
  ['Tríceps francês na polia', 'cableOverhead', 'none', 'Polia', 'triceps'],
  ['Mergulho', 'dip', 'none', 'Peso do corpo', 'triceps', 'chest', 'shoulders'],
  ['Agachamento livre', 'squat', 'bar', 'Barra', 'quads', 'glutes', 'hamstrings', 'lowerBack'],
  ['Agachamento com halteres', 'squat', 'dumbbell', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Agachamento búlgaro', 'bulgarian', 'dumbbell', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Agachamento búlgaro com barra', 'bulgarian', 'bar', 'Barra', 'quads', 'glutes', 'hamstrings'],
  ['Afundo com halteres', 'lunge', 'dumbbell', 'Halteres', 'quads', 'glutes', 'hamstrings'],
  ['Afundo com barra', 'lunge', 'bar', 'Barra', 'quads', 'glutes', 'hamstrings'],
  ['Hack', 'squat', 'none', 'Máquina', 'quads', 'glutes'],
  ['Leg press', 'legPress', 'none', 'Máquina', 'quads', 'glutes', 'hamstrings'],
  ['Cadeira extensora', 'extension', 'none', 'Máquina', 'quads'],
  ['Mesa flexora', 'lyingCurl', 'none', 'Máquina', 'hamstrings', 'calves'],
  ['Cadeira flexora', 'seatedCurl', 'none', 'Máquina', 'hamstrings', 'calves'],
  ['Levantamento terra', 'deadlift', 'bar', 'Barra', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Levantamento terra com halteres', 'deadlift', 'dumbbell', 'Halteres', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Stiff', 'hinge', 'bar', 'Barra', 'hamstrings', 'glutes', 'lowerBack'],
  ['Stiff com halteres', 'hinge', 'dumbbell', 'Halteres', 'hamstrings', 'glutes', 'lowerBack'],
  ['Elevação pélvica', 'hipThrust', 'bar', 'Barra', 'glutes', 'hamstrings'],
  ['Elevação pélvica na máquina', 'hipThrust', 'none', 'Máquina', 'glutes', 'hamstrings'],
  ['Cadeira abdutora', 'abduct', 'none', 'Máquina', 'glutes'],
  ['Cadeira adutora', 'adduct', 'none', 'Máquina', 'adductors'],
  ['Panturrilha em pé', 'calfRaise', 'none', 'Máquina', 'calves'],
  ['Panturrilha em pé com halteres', 'calfRaise', 'dumbbell', 'Halteres', 'calves'],
  ['Panturrilha sentada', 'seatedCalf', 'none', 'Máquina', 'calves'],
  ['Abdominal', 'crunch', 'none', 'Peso do corpo', 'abs'],
  ['Abdominal na polia', 'cableCrunch', 'none', 'Polia', 'abs'],
  ['Prancha', 'plank', 'none', 'Peso do corpo', 'abs', 'lowerBack', 'shoulders'],
];

const FUNCTIONAL: Row[] = [
  ['Burpee', 'burpee', 'none', 'Peso do corpo', 'chest', 'quads', 'shoulders', 'triceps'],
  ['Thruster', 'thruster', 'bar', 'Barra', 'quads', 'shoulders', 'glutes', 'triceps'],
  ['Agachamento', 'airSquat', 'none', 'Peso do corpo', 'quads', 'glutes'],
  ['Agachamento com salto', 'jumpSquat', 'none', 'Peso do corpo', 'quads', 'glutes', 'calves'],
  ['Afundo', 'lunge', 'none', 'Peso do corpo', 'quads', 'glutes', 'hamstrings'],
  ['Wall ball', 'thruster', 'ball', 'Outros', 'quads', 'shoulders', 'glutes'],
  ['Kettlebell swing', 'swing', 'ball', 'Outros', 'glutes', 'hamstrings', 'lowerBack', 'shoulders'],
  ['Box jump', 'boxJump', 'none', 'Outros', 'quads', 'glutes', 'calves'],
  ['Double under', 'hop', 'none', 'Outros', 'calves', 'shoulders'],
  ['Toes to bar', 'toesToBar', 'none', 'Peso do corpo', 'abs', 'back', 'forearms'],
  ['Muscle up', 'pullup', 'none', 'Peso do corpo', 'back', 'chest', 'triceps', 'biceps'],
  ['Handstand push up', 'handstand', 'none', 'Peso do corpo', 'shoulders', 'triceps'],
  ['Snatch', 'snatch', 'bar', 'Barra', 'hamstrings', 'shoulders', 'back', 'traps', 'quads'],
  ['Clean', 'clean', 'bar', 'Barra', 'hamstrings', 'traps', 'back', 'quads'],
  ['Clean and jerk', 'snatch', 'bar', 'Barra', 'quads', 'shoulders', 'hamstrings', 'traps', 'triceps'],
  ['Deadlift', 'deadlift', 'bar', 'Barra', 'hamstrings', 'glutes', 'lowerBack', 'back'],
  ['Mountain climber', 'climber', 'none', 'Peso do corpo', 'abs', 'shoulders', 'quads'],
  ['Polichinelo', 'jack', 'none', 'Peso do corpo', 'calves', 'shoulders'],
  ['Sit up', 'crunch', 'none', 'Peso do corpo', 'abs'],
  ['Corrida', 'run', 'none', 'Peso do corpo', 'quads', 'calves', 'hamstrings'],
  ['Remo', 'rower', 'none', 'Máquina', 'back', 'quads', 'hamstrings', 'biceps'],
  ['Corda', 'pullup', 'none', 'Outros', 'back', 'biceps', 'forearms'],
];

const build = (kind: Exercise['kind']) => ([name, move, load, equipment, primary, ...secondary]: Row): Exercise => ({
  id: sameName(name).replace(/ /g, '-'), name, kind, move, load, equipment, primary, secondary,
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
  ['Supino reto', 'Supino com halteres', 'Supino na máquina'],
  ['Supino inclinado', 'Supino inclinado com halteres'],
  ['Crucifixo', 'Crossover', 'Crucifixo na máquina'],
  ['Desenvolvimento', 'Desenvolvimento com halteres', 'Desenvolvimento na máquina'],
  ['Elevação lateral', 'Elevação lateral na polia'],
  ['Elevação frontal', 'Elevação frontal na polia'],
  ['Encolhimento', 'Encolhimento com barra'],
  ['Remada curvada', 'Remada unilateral', 'Remada baixa', 'Remada na máquina'],
  ['Rosca direta', 'Rosca alternada', 'Rosca na polia'],
  ['Rosca martelo', 'Rosca martelo na polia'],
  ['Rosca Scott', 'Rosca Scott com halter', 'Rosca Scott na máquina'],
  ['Tríceps na polia', 'Tríceps coice'],
  ['Tríceps testa', 'Tríceps testa com halteres', 'Tríceps testa na polia'],
  ['Tríceps francês', 'Tríceps francês com barra', 'Tríceps francês na polia'],
  ['Agachamento livre', 'Agachamento com halteres', 'Hack', 'Agachamento'],
  ['Agachamento búlgaro', 'Agachamento búlgaro com barra'],
  ['Afundo', 'Afundo com halteres', 'Afundo com barra'],
  ['Levantamento terra', 'Levantamento terra com halteres'],
  ['Stiff', 'Stiff com halteres'],
  ['Elevação pélvica', 'Elevação pélvica na máquina'],
  ['Panturrilha em pé', 'Panturrilha em pé com halteres'],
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
