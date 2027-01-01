/** Os endereços de perfil e de post: a página do site e a tela do app que abre por ela. Lógica pura. Testes em links.test.ts. */

export const SITE = 'https://fitmeleon.com';
export const profileLink = (username: string) => `${SITE}/@${username}`;
export const postLink = (id: string) => `${SITE}/p/${id}`;

/** O caminho da tela para um endereço que abriu o app. `null` no que não é nosso: quem chama deixa como veio. */
export function screenOf(address: string): string | null {
  // No navegador e em alguns avisos do sistema, só vem o caminho.
  const path = address.replace(/^https?:\/\/(www\.)?fitmeleon\.com(?=\/)/i, '').replace(/^fitmeleon:\/{2,3}/i, '/');
  const [, name] = path.match(/^\/(?:@|%40|u\/)([a-z0-9._]{3,20})\/?(?:[?#].*)?$/i) ?? [];
  if (name) return `/u/${name.toLowerCase()}`;
  const [, id] = path.match(/^\/p(?:ost)?\/([\w-]{1,128})\/?(?:[?#].*)?$/) ?? [];
  return id ? `/post/${id}` : null;
}
