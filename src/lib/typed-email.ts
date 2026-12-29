/** O e-mail digitado em Entrar, para não digitar de novo em Recuperar a senha. Vai pela memória: no endereço da tela, ele ficaria no histórico do navegador. */
let typed = '';

export const rememberEmail = (email: string) => {
  typed = email;
};
export const rememberedEmail = () => typed;
