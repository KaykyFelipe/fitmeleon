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
    {
      title: 'Tabela de alimentos',
      paragraphs: [
        'Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, NEPA/Unicamp: nepa.unicamp.br/taco.',
        'USDA FoodData Central, em domínio público: fdc.nal.usda.gov.',
        'Marcas e códigos de barras: © colaboradores do Open Food Facts, com a licença Open Database License (ODbL): openfoodfacts.org e opendatacommons.org/licenses/odbl/1-0.',
      ],
    },
    {
      title: 'Fotos dos alimentos',
      paragraphs: [
        'O Fitmeleon recortou as fotos, pôs o contorno e, em algumas, ajustou a cor.',
        'Wikimedia Commons: coxinha, Horacio Cambeiro (CC BY 3.0); palmito, Valter Campanato/Agência Brasil (CC BY 3.0 BR); mandioca cozida, Juan Emilio Prades Bel (CC BY 4.0); mandioca frita, Jan Beck (CC BY 2.0).',
        'iNaturalist: caju, Lucas Kaminski; chuchu, Matthias Blume; pistache, zebedeugalinha (CC BY 4.0).',
        'Nutrition5k, Google: amêndoas, clara de ovo, cogumelo, maçã, pizza e rúcula (CC BY 4.0): github.com/google-research-datasets/Nutrition5k.',
        'Embalagens das marcas: © colaboradores do Open Food Facts, com a licença CC BY-SA 3.0, que vale também para os recortes: openfoodfacts.org e creativecommons.org/licenses/by-sa/3.0.',
        'As marcas pertencem aos seus donos. O Fitmeleon não tem ligação com elas.',
        'As outras são de domínio público ou CC0, reunidas no PD12M. Licenças: creativecommons.org/licenses/by/2.0, creativecommons.org/licenses/by/3.0, creativecommons.org/licenses/by/3.0/br e creativecommons.org/licenses/by/4.0.',
      ],
    },
    { title: 'Mapas', paragraphs: ['© Mapbox e © colaboradores do OpenStreetMap.'] },
  ],
};
