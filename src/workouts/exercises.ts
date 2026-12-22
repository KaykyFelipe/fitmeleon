import type { Activity } from '@/profile/types';
import { sameName } from './form';

/** Nomes comuns para sugerir enquanto a pessoa digita. Ela pode escrever qualquer outro. */
const GYM = [
  'Supino reto', 'Supino inclinado', 'Supino com halteres', 'Crucifixo', 'Crossover', 'Flexão', 'Desenvolvimento', 'Elevação lateral', 'Elevação frontal',
  'Puxada na frente', 'Barra fixa', 'Remada curvada', 'Remada baixa', 'Remada unilateral', 'Face pull', 'Encolhimento', 'Rosca direta', 'Rosca alternada',
  'Rosca martelo', 'Rosca Scott', 'Tríceps na polia', 'Tríceps testa', 'Tríceps francês', 'Mergulho', 'Agachamento livre', 'Agachamento búlgaro', 'Hack',
  'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Cadeira flexora', 'Levantamento terra', 'Stiff', 'Elevação pélvica', 'Cadeira abdutora',
  'Cadeira adutora', 'Panturrilha em pé', 'Panturrilha sentada', 'Abdominal', 'Prancha',
];
const MOVES = [
  'Burpee', 'Thruster', 'Agachamento', 'Agachamento com salto', 'Wall ball', 'Kettlebell swing', 'Box jump', 'Double under', 'Barra fixa', 'Toes to bar',
  'Muscle up', 'Handstand push up', 'Flexão', 'Snatch', 'Clean', 'Clean and jerk', 'Levantamento terra', 'Deadlift', 'Afundo', 'Mountain climber',
  'Polichinelo', 'Prancha', 'Abdominal', 'Sit up', 'Corrida', 'Remo', 'Corda',
];

/** Até quatro sugestões: primeiro o que a pessoa já usou, depois a lista comum. */
export function suggestions(kind: 'gym' | 'moves', typed: string, activities: Activity[]): string[] {
  const used = activities.flatMap((a) => (kind === 'gym' ? a.sets.map((s) => s.exercise) : a.moves.map((m) => m.name)));
  const query = sameName(typed);
  const seen = new Set<string>([query]);
  const found: string[] = [];
  for (const name of [...used, ...(kind === 'gym' ? GYM : MOVES)]) {
    const key = sameName(name);
    if (seen.has(key) || !key.includes(query)) continue;
    seen.add(key);
    found.push(name);
    if (found.length === 4) break;
  }
  return found;
}
