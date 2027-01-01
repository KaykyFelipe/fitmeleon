/** O que muda sem mexer no desenho do site. Depois de editar, publique de novo (site/LEIA-ME.md, "Atualizar"). */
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

  /**
   * Para o link de um perfil ou post abrir direto no app, sem passar pela página. Precisam também de mudança no app.json.
   * appleTeam: o Team ID da conta paga da Apple, com 10 letras e números. androidAssinaturas: os SHA-256 das chaves que assinam o app.
   */
  appleTeam: '',
  androidAssinaturas: [],

  // O nome do responsável e o e-mail de contato ficam em src/legal/documents.ts, junto com os textos legais do app.
};
