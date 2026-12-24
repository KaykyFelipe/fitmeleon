/** O que muda sem mexer no desenho do site. Depois de editar, rode `node site/montar.mjs` e envie a pasta `site/pronto` de novo. */
export default {
  /** Endereço do site, sem barra no fim. */
  endereco: 'https://fitmeleon.com',

  /**
   * Links para baixar o app. Vazio: o botão aparece como "Em breve" e não leva a lugar nenhum.
   * App Store: https://apps.apple.com/br/app/fitmeleon/id0000000000
   * Google Play: https://play.google.com/store/apps/details?id=com.fitmeleon.app
   */
  appStore: '',
  googlePlay: '',

  // O nome do responsável e o e-mail de contato ficam em src/legal/documents.ts, junto com os textos legais do app.
};
