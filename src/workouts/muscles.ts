/** Grupos musculares e o desenho do corpo. O desenho é próprio do Fitmeleon: não vem de nenhum banco de imagens. */

export const MUSCLES = {
  chest: 'Peito',
  shoulders: 'Ombros',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  forearms: 'Antebraços',
  traps: 'Trapézio',
  back: 'Costas',
  lowerBack: 'Lombar',
  abs: 'Abdômen',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior da coxa',
  adductors: 'Adutores',
  calves: 'Panturrilhas',
} as const;

export type Muscle = keyof typeof MUSCLES;
export const MUSCLE_IDS = Object.keys(MUSCLES) as Muscle[];

export type Side = 'front' | 'back';

/** Área do desenho. O corpo é simétrico em torno de x = 100: cada forma é a metade direita. */
export const BODY_BOX = { x: 26, y: 4, width: 148, height: 386 };

const SHOULDER = 'M132 71C146 71 155 82 155 99C150 104 143 105 139 101C139 90 136 80 126 75Z';
const UPPER_ARM = 'M141 106C147 107 153 105 156 103C161 118 161 131 156 141C150 143 146 141 144 137C141 127 140 115 141 106Z';
const FOREARM = 'M145 142C151 145 157 144 160 141C167 155 169 172 167 188L158 190C152 176 146 160 145 142Z';

export const BODY: Record<Side, Partial<Record<Muscle, string>>> = {
  front: {
    traps: 'M100 56L108 52C110 62 120 68 131 71L100 74Z',
    shoulders: SHOULDER,
    chest: 'M102 77L126 76C135 82 138 92 137 102C130 114 113 117 102 111Z',
    biceps: UPPER_ARM,
    forearms: FOREARM,
    abs:
      'M102 116h13q3 0 3 3v10q0 3 -3 3h-13zM102 135h13q3 0 3 3v10q0 3 -3 3h-13zM102 154h13q3 0 3 3v8q0 3 -3 3h-13zM102 171h16c0 13 -6 24 -16 30Z' +
      'M121 117C128 115 133 111 137 107C138 124 136 140 134 152C134 162 136 170 138 179L121 174Z',
    adductors: 'M102 206L107 201C105 222 108 246 112 264C106 256 102 236 102 206Z',
    quads: 'M109 207C112 196 121 186 131 183C143 196 147 220 144 244C142 260 137 271 131 277C123 277 117 271 115 261C110 245 108 226 109 207Z',
    calves: 'M113 294C120 298 130 298 136 292C143 306 141 326 134 344L131 364L120 364L118 344C112 326 109 308 113 294Z',
  },
  back: {
    traps: 'M101 52L109 54C112 64 122 69 132 72C122 82 112 100 101 124Z',
    shoulders: SHOULDER,
    back: 'M124 80C132 80 138 88 138 101L124 107L111 104C113 94 118 86 124 80ZM109 108L123 112L138 105C139 122 134 140 124 154C114 150 105 139 102 127Z',
    lowerBack: 'M102 131C106 145 114 154 122 158L120 177L102 179Z',
    triceps: UPPER_ARM,
    forearms: FOREARM,
    glutes: 'M102 183C112 177 128 177 138 182C145 196 141 213 129 216C114 218 104 213 102 205Z',
    hamstrings: 'M106 219C116 223 132 222 141 214C145 236 141 258 135 276C127 280 119 278 115 272C109 254 105 236 106 219Z',
    calves: 'M113 290C120 284 130 284 136 290C144 304 141 324 133 341L121 341C113 326 109 306 113 290Z',
  },
};

/** Pés, mãos e joelhos: completam o corpo, sem cor. */
export const BODY_REST =
  'M119 368L131 368L139 381Q129 386 118 381ZM157 199a7 10 0 1 0 14 0a7 10 0 1 0 -14 0ZM116 284a8 5 0 1 0 16 0a8 5 0 1 0 -16 0Z';
export const BODY_HEAD = 'M85 28a15 19 0 1 0 30 0a15 19 0 1 0 -30 0ZM92 44h16v12H92Z';

/** O lado do corpo que mostra melhor o músculo. De frente, só aparece a pontinha do trapézio. */
export const sideOf = (m: Muscle): Side => (BODY.front[m] && m !== 'traps' ? 'front' : 'back');
