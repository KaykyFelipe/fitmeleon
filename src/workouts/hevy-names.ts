// Caminho com extensão: os testes rodam no Node.
import { CARDIO, findExercise, sameName, type Equipment } from './catalog.ts';

/** O nome que cada exercício tem no arquivo do Hevy, em inglês, e o nosso. Sem maiúsculas nem acento. */
const ENGLISH: Record<string, string> = {
  'bench press (barbell)': 'Supino reto', 'bench press (dumbbell)': 'Supino com halteres', 'bench press (smith machine)': 'Supino reto no Smith',
  'bench press - close grip (barbell)': 'Supino fechado', 'bench press - wide grip (barbell)': 'Supino com pegada aberta', 'bench press (cable)': 'Supino na polia',
  'incline bench press (barbell)': 'Supino inclinado', 'incline bench press (dumbbell)': 'Supino inclinado com halteres', 'incline bench press (smith machine)': 'Supino inclinado no Smith',
  'decline bench press (barbell)': 'Supino declinado', 'decline bench press (dumbbell)': 'Supino declinado com halteres', 'decline bench press (smith machine)': 'Supino declinado no Smith',
  'decline bench press (machine)': 'Supino declinado na máquina', 'chest press (machine)': 'Supino na máquina', 'incline chest press (machine)': 'Supino inclinado na máquina',
  'iso-lateral chest press (machine)': 'Supino articulado', 'floor press (barbell)': 'Supino no chão', 'floor press (dumbbell)': 'Supino no chão com halteres',
  'chest press (band)': 'Supino com elástico', 'plate press': 'Supino com anilha', 'plate squeeze (svend press)': 'Supino com anilha',
  'chest fly (dumbbell)': 'Crucifixo', 'chest fly (machine)': 'Crucifixo na máquina', 'butterfly (pec deck)': 'Crucifixo na máquina', 'incline chest fly (dumbbell)': 'Crucifixo inclinado',
  'decline chest fly (dumbbell)': 'Crucifixo declinado', 'cable fly crossovers': 'Crossover', 'low cable fly crossovers': 'Crossover na polia baixa', 'single arm cable crossover': 'Crossover unilateral',
  'chest fly (band)': 'Crucifixo com elástico', 'pullover (dumbbell)': 'Pullover com halter', 'pullover (machine)': 'Pullover na máquina',
  'chest dip': 'Paralelas', 'chest dip (weighted)': 'Paralelas com carga', 'chest dip (assisted)': 'Paralelas assistidas', 'ring dips': 'Paralelas nas argolas',
  'push up': 'Flexão', 'push up (weighted)': 'Flexão com carga', 'push up - close grip': 'Flexão fechada', 'incline push ups': 'Flexão inclinada', 'decline push up': 'Flexão declinada',
  'diamond push up': 'Flexão diamante', 'kneeling push up': 'Flexão de joelhos', 'clap push ups': 'Flexão com palma', 'one arm push up': 'Flexão de um braço', 'ring push up': 'Flexão nas argolas', 'pike pushup': 'Flexão pike',
  'overhead press (barbell)': 'Desenvolvimento', 'standing military press (barbell)': 'Desenvolvimento', 'overhead press (dumbbell)': 'Desenvolvimento com halteres', 'overhead press (smith machine)': 'Desenvolvimento no Smith',
  'shoulder press (dumbbell)': 'Desenvolvimento com halteres', 'shoulder press (machine plates)': 'Desenvolvimento na máquina', 'seated shoulder press (machine)': 'Desenvolvimento na máquina', 'seated overhead press (barbell)': 'Desenvolvimento sentado',
  'seated overhead press (dumbbell)': 'Desenvolvimento sentado com halteres', 'arnold press (dumbbell)': 'Desenvolvimento Arnold', 'kettlebell shoulder press': 'Desenvolvimento com kettlebell', 'push press': 'Push press',
  'lateral raise (dumbbell)': 'Elevação lateral', 'lateral raise (cable)': 'Elevação lateral na polia', 'single arm lateral raise (cable)': 'Elevação lateral na polia', 'lateral raise (machine)': 'Elevação lateral na máquina',
  'lateral raise (band)': 'Elevação lateral com elástico', 'seated lateral raise (dumbbell)': 'Elevação lateral sentado', 'front raise (dumbbell)': 'Elevação frontal', 'front raise (cable)': 'Elevação frontal na polia',
  'front raise (barbell)': 'Elevação frontal com barra', 'plate front raise': 'Elevação frontal com anilha', 'front raise (band)': 'Elevação frontal com elástico', 'face pull': 'Face pull',
  'rear delt reverse fly (machine)': 'Crucifixo invertido', 'rear delt reverse fly (dumbbell)': 'Crucifixo invertido com halteres', 'rear delt reverse fly (cable)': 'Crucifixo invertido na polia', 'chest supported reverse fly (dumbbell)': 'Crucifixo invertido no banco',
  'band pullaparts': 'Abertura com elástico', 'upright row (barbell)': 'Remada alta', 'upright row (dumbbell)': 'Remada alta com halteres', 'upright row (cable)': 'Remada alta na polia',
  'shoulder taps': 'Toque no ombro', 'handstand hold': 'Parada de mão', 'handstand push up': 'Handstand push up', 'around the world': 'Volta ao mundo',
  'shrug (dumbbell)': 'Encolhimento', 'shrug (barbell)': 'Encolhimento com barra', 'shrug (cable)': 'Encolhimento na polia', 'shrug (smith machine)': 'Encolhimento no Smith', 'shrug (machine)': 'Encolhimento na máquina',
  'lat pulldown (cable)': 'Puxada na frente', 'lat pulldown - close grip (cable)': 'Puxada fechada', 'reverse grip lat pulldown (cable)': 'Puxada supinada', 'single arm lat pulldown': 'Puxada unilateral',
  'lat pulldown (machine)': 'Puxada na máquina', 'lat pulldown (band)': 'Puxada com elástico', 'straight arm lat pulldown (cable)': 'Pulldown com braço reto', 'rope straight arm pulldown': 'Pulldown com corda',
  'pull up': 'Barra fixa', 'pull up (weighted)': 'Barra fixa com carga', 'pull up (assisted)': 'Barra fixa assistida', 'pull up (band)': 'Barra fixa com elástico', 'wide pull up': 'Barra fixa aberta', 'negative pull up': 'Barra fixa negativa',
  'chin up': 'Barra fixa supinada', 'scapular pull ups': 'Barra fixa escapular', 'ring pull up': 'Barra fixa nas argolas', 'kipping pull up': 'Barra fixa com kipping', 'front lever hold': 'Front lever', 'inverted row': 'Remada invertida', 'muscle up': 'Muscle up',
  'bent over row (barbell)': 'Remada curvada', 'bent over row (dumbbell)': 'Remada curvada com halteres', 'reverse grip bent over row (barbell)': 'Remada curvada supinada', 'pendlay row (barbell)': 'Remada Pendlay',
  't bar row': 'Remada cavalinho', 'meadows rows (barbell)': 'Remada Meadows', 'chest supported incline row (dumbbell)': 'Remada com apoio no banco', 'dumbbell row': 'Remada unilateral',
  'seated cable row - v grip (cable)': 'Remada baixa', 'seated cable row - bar grip': 'Remada baixa', 'seated cable row - bar wide grip': 'Remada baixa aberta', 'single arm cable row': 'Remada unilateral na polia',
  'seated row (machine)': 'Remada na máquina', 'iso-lateral row (machine)': 'Remada articulada', 'iso-lateral high row (machine)': 'Remada articulada alta', 'iso-lateral low row': 'Remada articulada baixa',
  'bent over row (band)': 'Remada com elástico', 'renegade row (dumbbell)': 'Remada renegada', 'gorilla row (kettlebell)': 'Remada gorila',
  'bicep curl (barbell)': 'Rosca direta', 'bicep curl (dumbbell)': 'Rosca simultânea com halteres', 'bicep curl (cable)': 'Rosca na polia', 'ez bar biceps curl': 'Rosca direta com barra W', 'single arm curl (cable)': 'Rosca unilateral na polia',
  'hammer curl (dumbbell)': 'Rosca martelo', 'hammer curl (cable)': 'Rosca martelo na polia', 'hammer curl (band)': 'Rosca martelo com elástico', 'cross body hammer curl': 'Rosca martelo cruzada',
  'preacher curl (barbell)': 'Rosca Scott', 'preacher curl (dumbbell)': 'Rosca Scott com halter', 'preacher curl (machine)': 'Rosca Scott na máquina', 'reverse curl (barbell)': 'Rosca inversa', 'reverse curl (cable)': 'Rosca inversa na polia',
  'reverse curl (dumbbell)': 'Rosca inversa com halteres', '21s bicep curl': 'Rosca 21', 'concentration curl': 'Rosca concentrada', 'seated incline curl (dumbbell)': 'Rosca inclinada com halteres',
  'spider curl (barbell)': 'Rosca spider', 'spider curl (dumbbell)': 'Rosca spider com halteres', 'drag curl': 'Rosca arrastada', 'zottman curl (dumbbell)': 'Rosca Zottman', 'overhead curl (cable)': 'Rosca na polia alta',
  'behind the back curl (cable)': 'Rosca bayesiana', 'plate curl': 'Rosca com anilha', 'kettlebell curl': 'Rosca com kettlebell', 'seated palms up wrist curl': 'Rosca de punho', 'seated wrist extension (barbell)': 'Rosca de punho inversa',
  'behind the back bicep wrist curl (barbell)': 'Rosca de punho atrás do corpo', 'wrist roller': 'Rolinho de punho', 'dead hang': 'Suspensão na barra',
  'triceps pushdown': 'Tríceps na polia', 'triceps rope pushdown': 'Tríceps na corda', 'reverse grip triceps pushdown': 'Tríceps na polia inversa', 'single arm triceps pushdown (cable)': 'Tríceps unilateral na polia', 'triceps pressdown': 'Tríceps na polia',
  'triceps kickback (dumbbell)': 'Tríceps coice', 'triceps kickback (cable)': 'Tríceps coice na polia', 'skullcrusher (barbell)': 'Tríceps testa', 'skullcrusher (dumbbell)': 'Tríceps testa com halteres',
  'triceps extension (dumbbell)': 'Tríceps francês', 'triceps extension (barbell)': 'Tríceps francês com barra', 'triceps extension (cable)': 'Tríceps francês na polia', 'overhead triceps extension (cable)': 'Tríceps francês na polia',
  'single arm tricep extension (dumbbell)': 'Tríceps francês unilateral', 'triceps extension (machine)': 'Tríceps na máquina', 'triceps dip': 'Mergulho', 'bench dip': 'Mergulho no banco', 'floor triceps dip': 'Mergulho no chão', 'seated dip machine': 'Mergulho na máquina', 'jm press (barbell)': 'JM press',
  'squat (barbell)': 'Agachamento livre', 'full squat': 'Agachamento livre', 'squat (dumbbell)': 'Agachamento com halteres', 'squat (smith machine)': 'Agachamento no Smith', 'squat (machine)': 'Agachamento na máquina', 'squat (bodyweight)': 'Agachamento', 'squat (band)': 'Agachamento com elástico',
  'goblet squat': 'Agachamento goblet com halter', 'kettlebell goblet squat': 'Agachamento goblet', 'front squat': 'Agachamento frontal', 'sumo squat (barbell)': 'Agachamento sumô', 'sumo squat (dumbbell)': 'Agachamento sumô com halter', 'sumo squat (kettlebell)': 'Agachamento sumô com kettlebell',
  'box squat (barbell)': 'Agachamento no banco', 'pause squat (barbell)': 'Agachamento pausado', 'zercher squat': 'Agachamento Zercher', 'pendulum squat (machine)': 'Agachamento pêndulo', 'belt squat (machine)': 'Agachamento com cinto',
  'sissy squat (weighted)': 'Agachamento sissy', 'pistol squat': 'Agachamento pistola', 'wall sit': 'Cadeirinha na parede', 'jump squat': 'Agachamento com salto', 'overhead squat': 'Agachamento overhead', 'hack squat (machine)': 'Hack', 'hack squat': 'Hack',
  'bulgarian split squat': 'Agachamento búlgaro', 'split squat (dumbbell)': 'Afundo com halteres', 'lunge': 'Afundo', 'lunge (dumbbell)': 'Afundo com halteres', 'lunge (barbell)': 'Afundo com barra', 'reverse lunge': 'Afundo reverso',
  'reverse lunge (dumbbell)': 'Afundo reverso com halteres', 'reverse lunge (barbell)': 'Afundo reverso com barra', 'lateral lunge': 'Afundo lateral', 'curtsy lunge (dumbbell)': 'Afundo cruzado', 'jumping lunge': 'Afundo com salto', 'walking lunge': 'Passada', 'walking lunge (dumbbell)': 'Passada com halteres',
  'step up': 'Subida no banco', 'dumbbell step up': 'Subida no banco com halteres', 'leg press (machine)': 'Leg press', 'leg press horizontal (machine)': 'Leg press horizontal', 'single leg press (machine)': 'Leg press unilateral',
  'leg extension (machine)': 'Cadeira extensora', 'single leg extensions': 'Cadeira extensora unilateral', 'lying leg curl (machine)': 'Mesa flexora', 'seated leg curl (machine)': 'Cadeira flexora', 'standing leg curls': 'Flexora em pé', 'nordic hamstrings curls': 'Flexão nórdica', 'glute ham raise': 'Elevação de tronco no banco romano',
  'deadlift (barbell)': 'Levantamento terra', 'deadlift (dumbbell)': 'Levantamento terra com halteres', 'deadlift (smith machine)': 'Levantamento terra no Smith', 'deadlift (trap bar)': 'Levantamento terra com barra hexagonal', 'deadlift (band)': 'Levantamento terra com elástico',
  'sumo deadlift': 'Levantamento terra sumô', 'romanian deadlift (barbell)': 'Levantamento terra romeno', 'romanian deadlift (dumbbell)': 'Levantamento terra romeno com halteres', 'straight leg deadlift': 'Stiff', 'single leg romanian deadlift (dumbbell)': 'Stiff unilateral', 'rack pull': 'Rack pull',
  'good morning (barbell)': 'Bom dia', 'back extension (hyperextension)': 'Extensão lombar', 'back extension (weighted hyperextension)': 'Extensão lombar com carga', 'back extension (machine)': 'Extensão lombar na máquina', 'reverse hyperextension': 'Hiperextensão reversa', 'superman': 'Superman',
  'hip thrust (barbell)': 'Elevação pélvica', 'hip thrust (machine)': 'Elevação pélvica na máquina', 'hip thrust (smith machine)': 'Elevação pélvica no Smith', 'single leg hip thrust': 'Elevação pélvica unilateral', 'glute bridge': 'Ponte de glúteos', 'single leg glute bridge': 'Ponte de glúteos unilateral',
  'frog pumps (dumbbell)': 'Ponte sapo', 'cable pull through': 'Pull through', 'glute kickback (machine)': 'Glúteo na máquina', 'standing cable glute kickbacks': 'Glúteo na polia', 'glute kickback on floor': 'Glúteo quatro apoios',
  'hip abduction (machine)': 'Cadeira abdutora', 'hip adduction (machine)': 'Cadeira adutora', 'clamshell': 'Ostra', 'fire hydrants': 'Abdução quatro apoios', 'lateral band walks': 'Caminhada lateral com elástico',
  'standing calf raise (machine)': 'Panturrilha em pé', 'standing calf raise (dumbbell)': 'Panturrilha em pé com halteres', 'standing calf raise (smith)': 'Panturrilha em pé no Smith', 'standing calf raise (barbell)': 'Panturrilha com barra', 'standing calf raise': 'Panturrilha livre',
  'seated calf raise': 'Panturrilha sentada', 'calf press (machine)': 'Panturrilha no leg press', 'single leg standing calf raise': 'Panturrilha unilateral',
  'crunch': 'Abdominal', 'crunch (weighted)': 'Abdominal com carga', 'crunch (machine)': 'Abdominal na máquina', 'cable crunch': 'Abdominal na polia', 'decline crunch': 'Abdominal declinado', 'bicycle crunch': 'Abdominal bicicleta', 'reverse crunch': 'Abdominal infra', 'oblique crunch': 'Abdominal oblíquo',
  'jackknife sit up': 'Abdominal canivete', 'v up': 'Abdominal canivete', 'flutter kicks': 'Abdominal tesoura', 'scissor crossover kick': 'Abdominal tesoura', 'sit up': 'Sit up', 'hanging leg raise': 'Elevação de pernas', 'hanging knee raise': 'Elevação de joelhos na barra', 'lying leg raise': 'Elevação de pernas deitado', 'lying knee raise': 'Elevação de joelhos deitado',
  'leg raise parallel bars': 'Elevação de pernas na paralela', 'knee raise parallel bars': 'Elevação de joelhos na paralela', 'ab wheel': 'Roda abdominal', 'russian twist (bodyweight)': 'Giro russo', 'russian twist (weighted)': 'Giro russo com carga', 'heel taps': 'Toque nos calcanhares', 'toe touch': 'Toque nos pés', 'toes to bar': 'Toes to bar',
  'dead bug': 'Dead bug', 'bird dog': 'Bird dog', 'hollow rock': 'Hollow rock', 'dragon flag': 'Dragon flag', 'l-sit hold': 'L-sit', 'plank': 'Prancha', 'side plank': 'Prancha lateral', 'reverse plank': 'Prancha reversa', 'cable core palloff press': 'Pallof', 'torso rotation': 'Rotação de tronco na máquina', 'landmine 180': 'Rotação na landmine', 'side bend (dumbbell)': 'Inclinação lateral',
  'burpee': 'Burpee', 'burpee over the bar': 'Burpee sobre a barra', 'thruster (barbell)': 'Thruster', 'thruster (kettlebell)': 'Thruster com kettlebell', 'wall ball': 'Wall ball', 'ball slams': 'Ball slam', 'kettlebell swing': 'Kettlebell swing', 'box jump': 'Box jump', 'lateral box jump': 'Box jump lateral', 'frog jumps': 'Salto sapo',
  'snatch': 'Snatch', 'power snatch': 'Power snatch', 'hang snatch': 'Hang snatch', 'dumbbell snatch': 'Snatch com halter', 'kettlebell snatch': 'Snatch com kettlebell', 'clean': 'Clean', 'power clean': 'Power clean', 'hang clean': 'Hang clean', 'kettlebell clean': 'Clean com kettlebell', 'clean pull': 'Clean pull', 'kettlebell high pull': 'High pull', 'jump shrug': 'Jump shrug',
  'clean and jerk': 'Clean and jerk', 'clean and press': 'Clean and press', 'split jerk': 'Split jerk', 'mountain climber': 'Mountain climber', 'jumping jack': 'Polichinelo', 'high knees': 'Joelho alto', 'jump rope': 'Pular corda', 'battle ropes': 'Corda naval', 'farmers walk': 'Caminhada do fazendeiro', 'sled push': 'Trenó',
  'running': 'Corrida', 'walking': 'Caminhada', 'treadmill': 'Esteira', 'cycling': 'Bicicleta ergométrica', 'spinning': 'Bicicleta ergométrica', 'air bike': 'Air bike', 'elliptical trainer': 'Elíptico', 'stair machine (floors)': 'Simulador de escadas', 'stair machine (steps)': 'Simulador de escadas', 'rowing machine': 'Remo indoor',
};
/** O mesmo, com o Hevy em português, quando o nome de lá é outro. */
const PORTUGUESE: Record<string, string> = {
  'voador (pec deck)': 'Crucifixo na máquina', 'supino iso-lateral (maquina)': 'Supino articulado',
  'puxada alta (cabo)': 'Puxada na frente', 'remada sentada com barra (cabo)': 'Remada baixa', 'remada baixa iso-lateral': 'Remada articulada baixa',
  'agachamento hack (maquina)': 'Hack', 'leg press 45 (maquina)': 'Leg press', 'panturrilha sentado (maquina)': 'Panturrilha sentada',
};
/** O começo do nome, antes do aparelho, que lá é outro. */
const ALIAS: Record<string, string> = {
  'desenvolvimento de ombros': 'desenvolvimento', 'extensao de triceps acima da cabeca': 'triceps frances', 'puxada alta': 'puxada',
};
/** A rosca direta é a nossa com barra; nos outros aparelhos ela tem nome próprio. */
const CURL: Record<string, string> = { cabo: 'Rosca na polia', polia: 'Rosca na polia', halter: 'Rosca simultânea com halteres', halteres: 'Rosca simultânea com halteres' };
const KNOWN = new Map(Object.entries({ ...ENGLISH, ...PORTUGUESE }));

/** O que vem entre parênteses quando o Hevy está em português, e como o nosso nome diz a mesma coisa. */
const GEAR: Record<string, { is: Equipment; ways: string[] }> = {
  barra: { is: 'Barra', ways: ['', ' com barra'] },
  halter: { is: 'Halteres', ways: ['', ' com halteres', ' com halter'] },
  halteres: { is: 'Halteres', ways: ['', ' com halteres', ' com halter'] },
  maquina: { is: 'Máquina', ways: ['', ' na máquina'] },
  cabo: { is: 'Polia', ways: ['', ' na polia'] },
  polia: { is: 'Polia', ways: ['', ' na polia'] },
  smith: { is: 'Smith', ways: [' no Smith'] },
  'maquina smith': { is: 'Smith', ways: [' no Smith'] },
  kettlebell: { is: 'Kettlebell', ways: ['', ' com kettlebell'] },
  elastico: { is: 'Elástico', ways: ['', ' com elástico'] },
  faixa: { is: 'Elástico', ways: ['', ' com elástico'] },
};

/** O nosso nome para um exercício do arquivo. `null` quando não dá para ter certeza: a pessoa escolhe um parecido ou fica o nome de lá. */
export function knownName(name: string): string | null {
  const key = sameName(name).replace(/(\d)[º°]/g, '$1');
  const listed = KNOWN.get(key);
  if (listed) return listed;
  const parts = key.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (!parts) return findExercise(name)?.name ?? null;
  const gear = GEAR[parts[2]];
  if (!gear) return null;
  if (parts[1] === 'rosca direta' && CURL[parts[2]]) return CURL[parts[2]];
  for (const way of gear.ways) {
    const found = findExercise((ALIAS[parts[1]] ?? parts[1]) + way);
    if (found?.equipment === gear.is) return found.name;
  }
  return null;
}

/** Os que contam por tempo e distância mesmo quando o arquivo traz mais alguma coisa. */
export const isMachineCardio = (name: string) => CARDIO.some((e) => sameName(e.name) === sameName(name));

/** Para o teste: todo nome daqui precisa existir no catálogo. */
export const TARGETS = [...new Set([ENGLISH, PORTUGUESE, CURL].flatMap((names) => Object.values(names)))];
