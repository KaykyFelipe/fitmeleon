import type { LegalDocument } from './documents';

/** Quem fez o que o app usa. A licença do BodyParts3D pede o crédito com estas palavras: não mude a frase em inglês. */
export const CREDITS: LegalDocument = {
  title: 'Créditos',
  intro: 'O Fitmeleon usa trabalhos de outras pessoas. Obrigado a quem fez.',
  final: true,
  sections: [
    {
      title: 'Manequim dos exercícios',
      paragraphs: [
        'Músculos: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. O Fitmeleon adaptou as formas a outro corpo e redesenhou o volume, as fibras e as cores.',
        'Base e licença: dbarchive.biosciencedbc.jp/en/bodyparts3d e creativecommons.org/licenses/by/4.0.',
        'Corpo e esqueleto: MakeHuman e MPFB, em domínio público (CC0).',
      ],
    },
    { title: 'Mapas', paragraphs: ['© Mapbox e © colaboradores do OpenStreetMap.'] },
  ],
};
