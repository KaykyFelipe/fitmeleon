import type { IconName } from '@/components/onboarding/controls';
import { MODALITIES } from '@/theme';
import type { Goal, HealthGroup, Level, Modality, Muscle, Sex } from './flow';

type Option<T extends string = string> = { value: T; label: string; icon: IconName; hint?: string };

export const SEXES: Option<Sex>[] = [
  { value: 'feminino', label: 'Feminino', icon: 'gender-female' },
  { value: 'masculino', label: 'Masculino', icon: 'gender-male' },
  { value: 'nao_dizer', label: 'Prefiro não dizer', icon: 'minus-circle-outline' },
];

export const SOURCES: (Option & { reply: string })[] = [
  { value: 'instagram', label: 'Instagram', icon: 'instagram', reply: 'Vim do Instagram' },
  { value: 'tiktok', label: 'TikTok', icon: 'music-note', reply: 'Vim do TikTok' },
  { value: 'youtube', label: 'YouTube', icon: 'youtube', reply: 'Vim do YouTube' },
  { value: 'indicacao', label: 'Indicação de alguém', icon: 'account-heart-outline', reply: 'Me indicaram' },
  { value: 'loja', label: 'Loja de apps', icon: 'storefront-outline', reply: 'Achei na loja' },
  { value: 'google', label: 'Google', icon: 'google', reply: 'Vim do Google' },
  { value: 'outro', label: 'Outro', icon: 'dots-horizontal', reply: 'Vim de outro lugar' },
];

export const GOALS: Option<Goal>[] = [
  { value: 'perder', label: 'Perder gordura', icon: 'trending-down' },
  { value: 'ganhar', label: 'Ganhar massa', icon: 'arm-flex-outline' },
  { value: 'recomposicao', label: 'Trocar gordura por músculo', icon: 'swap-horizontal' },
  { value: 'manter', label: 'Manter e me sentir bem', icon: 'heart-outline' },
  { value: 'nao_sei', label: 'Ainda não sei', icon: 'help-circle-outline' },
];

export const MODALITY_OPTIONS: { value: Modality; label: string; icon: IconName; color: string }[] = [
  { value: 'gym', label: 'Musculação', icon: 'dumbbell', color: MODALITIES.gym.color },
  { value: 'run', label: 'Corrida', icon: 'run-fast', color: MODALITIES.run.color },
  { value: 'crossfit', label: 'Crossfit', icon: 'kettlebell', color: MODALITIES.crossfit.color },
  { value: 'home', label: 'Em casa', icon: 'home-variant-outline', color: MODALITIES.home.color },
];

export const LEVELS: Option<Level>[] = [
  { value: 'iniciante', label: 'Iniciante', icon: 'sprout-outline', hint: 'Estou começando ou voltando agora' },
  { value: 'intermediario', label: 'Intermediário', icon: 'leaf', hint: 'Treino com alguma frequência' },
  { value: 'avancado', label: 'Avançado', icon: 'tree-outline', hint: 'Treino há anos, faz parte da rotina' },
];

export const MUSCLES: { value: Muscle; label: string; sides: ('frente' | 'costas')[] }[] = [
  { value: 'peito', label: 'Peito', sides: ['frente'] },
  { value: 'ombros', label: 'Ombros', sides: ['frente', 'costas'] },
  { value: 'bracos', label: 'Braços', sides: ['frente', 'costas'] },
  { value: 'abdomen', label: 'Abdômen', sides: ['frente'] },
  { value: 'pernas', label: 'Pernas', sides: ['frente', 'costas'] },
  { value: 'costas', label: 'Costas', sides: ['costas'] },
  { value: 'gluteos', label: 'Glúteos', sides: ['costas'] },
  { value: 'panturrilhas', label: 'Panturrilhas', sides: ['costas'] },
];

export const WEEK = [
  { letter: 'S', name: 'Segunda' }, { letter: 'T', name: 'Terça' }, { letter: 'Q', name: 'Quarta' }, { letter: 'Q', name: 'Quinta' },
  { letter: 'S', name: 'Sexta' }, { letter: 'S', name: 'Sábado' }, { letter: 'D', name: 'Domingo' },
];

export const DURATIONS = [30, 45, 60, 90];

export const PLACES: Option[] = [
  { value: 'academia', label: 'Academia completa', icon: 'weight-lifter' },
  { value: 'casa_pesos', label: 'Em casa, com pesos', icon: 'dumbbell' },
  { value: 'peso_corpo', label: 'Só com o peso do corpo', icon: 'human-handsup' },
];

export const ACTIVITIES: Option[] = [
  { value: 'sentado', label: 'Mais tempo na cadeira', icon: 'seat-outline' },
  { value: 'misto', label: 'Um pouco de cada', icon: 'walk' },
  { value: 'em_pe', label: 'Em pé ou andando', icon: 'shoe-print' },
];

export const MEALS: Option[] = [
  { value: 'cafe', label: 'Café da manhã', icon: 'coffee-outline' },
  { value: 'lanche', label: 'Lanche', icon: 'food-apple-outline' },
  { value: 'pre_treino', label: 'Pré-treino', icon: 'lightning-bolt-outline' },
  { value: 'almoco', label: 'Almoço', icon: 'silverware-fork-knife' },
  { value: 'pos_treino', label: 'Pós-treino', icon: 'cup-outline' },
  { value: 'jantar', label: 'Jantar', icon: 'pot-steam-outline' },
  { value: 'ceia', label: 'Ceia', icon: 'weather-night' },
];

export const DIET_STYLES = [
  { value: 'flexivel', label: 'Flexível' }, { value: 'low_carb', label: 'Low-carb' }, { value: 'vegetariana', label: 'Vegetariana' },
  { value: 'vegana', label: 'Vegana' }, { value: 'pescetariana', label: 'Pescetariana' },
];

export const RESTRICTIONS = [
  { value: 'carne_vermelha', label: 'Carne vermelha' }, { value: 'porco', label: 'Porco' }, { value: 'frango', label: 'Frango' },
  { value: 'peixe', label: 'Peixe' }, { value: 'frutos_do_mar', label: 'Frutos do mar' }, { value: 'ovos', label: 'Ovos' },
  { value: 'laticinios', label: 'Laticínios' }, { value: 'gluten', label: 'Glúten' }, { value: 'soja', label: 'Soja' },
  { value: 'oleaginosas', label: 'Oleaginosas' },
];

export const ALLERGIES = [
  { value: 'lactose', label: 'Lactose' }, { value: 'gluten', label: 'Glúten' }, { value: 'amendoim', label: 'Amendoim' },
  { value: 'castanhas', label: 'Castanhas' }, { value: 'ovo', label: 'Ovo' }, { value: 'soja', label: 'Soja' },
  { value: 'frutos_do_mar', label: 'Frutos do mar' },
];

export const HEALTH_GROUPS: { value: HealthGroup; label: string; icon: IconName }[] = [
  { value: 'workouts', label: 'Treinos', icon: 'dumbbell' },
  { value: 'distanceRoutes', label: 'Distância e rotas', icon: 'map-marker-path' },
  { value: 'heartRate', label: 'Frequência cardíaca', icon: 'heart-pulse' },
  { value: 'stepsEnergy', label: 'Passos e energia ativa', icon: 'fire' },
  { value: 'weightMeasures', label: 'Peso e medidas', icon: 'scale-bathroom' },
  { value: 'sleep', label: 'Sono', icon: 'sleep' },
];
