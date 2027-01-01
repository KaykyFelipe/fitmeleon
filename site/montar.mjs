/**
 * Monta o site em `site/pronto`, a pasta que vai para o servidor. Uso: node site/montar.mjs
 * Sem dependências. Os textos legais vêm do código do app, para o site nunca ficar diferente dele.
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';

import config from './config.mjs';

const AQUI = import.meta.dirname;
const PRONTO = path.join(AQUI, 'pronto');
const ler = (arquivo) => readFile(path.join(AQUI, arquivo), 'utf8');
/** Código do app sem os tipos do TypeScript. O Node avisa que a função é nova; o aviso não ajuda quem monta o site. */
process.removeAllListeners('warning').on('warning', () => {});
const doApp = async (arquivo) => stripTypeScriptTypes(await ler(`../src/${arquivo}`));
const { CONTACT, LEGAL_DATE, PRIVACY, TERMS } = await import(`data:text/javascript,${encodeURIComponent(await doApp('legal/documents.ts'))}`);

const seguro = (texto) => String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const falta = (texto) => texto.includes('a definir');

const LOJAS = [
  { nome: 'App Store', icone: 'apple', link: config.appStore, antes: 'Baixar na', breve: 'Em breve na', de: 'da' },
  { nome: 'Google Play', icone: 'google-play', link: config.googlePlay, antes: 'Baixar no', breve: 'Em breve no', de: 'do' },
];

const lojas = LOJAS.map(({ nome, icone, link, antes, breve }) => {
  const dentro = `<svg aria-hidden="true"><use href="#i-${icone}"/></svg><span><small>${link ? antes : breve}</small> ${nome}</span>`;
  return link ? `<a class="loja" href="${seguro(link)}" rel="noopener">${dentro}</a>` : `<span class="loja breve">${dentro}</span>`;
}).join('\n');

/** `[[tela nome | descrição]]` vira uma tela do app; `[[fone nome | descrição]]`, a tela dentro do celular. */
const tela = (nome, alt) => `<img class="tela" src="/img/telas/${nome}.webp" width="780" height="1688" alt="${seguro(alt)}" decoding="async">`;
const fone = (telas) => `<div class="fone"><div class="vidro">${telas}<svg class="hora" viewBox="0 0 390 54" aria-hidden="true"><use href="#barra"/></svg></div></div>`;
const pecas = (html) =>
  html
    .replace(/\[\[fone (\S+) \| ([^\]]+)\]\]/g, (_, nome, alt) => fone(tela(nome, alt)))
    .replace(/\[\[fones ([^\]]+)\]\]/g, (_, lista) => fone(lista.split(';').map((t) => tela(...t.split('|').map((x) => x.trim()))).join('')));

const contato = falta(CONTACT) ? seguro(CONTACT) : `<a href="mailto:${seguro(CONTACT)}">${seguro(CONTACT)}</a>`;
const comLinks = (texto) => (falta(CONTACT) ? seguro(texto) : seguro(texto).replaceAll(seguro(CONTACT), contato));
const ancora = (titulo) => titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\d+\. /, '').replace(/[^a-z0-9]+/g, '-');

const documento = ({ title, intro, sections }) => `
<h1>${seguro(title)}</h1>
<p class="data">Versão de ${LEGAL_DATE}</p>
<p class="abre">${seguro(intro)}</p>
${sections.map((s) => `<section id="${ancora(s.title)}"><h2>${seguro(s.title)}</h2>${s.paragraphs.map((p) => `<p>${comLinks(p)}</p>`).join('')}</section>`).join('\n')}`;

const base = await ler('paginas/base.html');
const partes = { desenhos: await ler('paginas/desenhos.svg'), rodape: await ler('paginas/rodape.html') };
const valores = { endereco: config.endereco, lojas, contato, ano: new Date().getFullYear() };
const encher = (html, extra) => {
  const tudo = { ...partes, ...valores, ...extra };
  let feito = html;
  // Duas passadas: as partes também têm valores dentro.
  for (let i = 0; i < 2; i++) feito = feito.replace(/\{\{(\w+)\}\}/g, (_, chave) => tudo[chave] ?? erro(`não existe o valor {{${chave}}}`));
  return pecas(feito);
};
const erro = (motivo) => {
  throw new Error(`Site não montado: ${motivo}.`);
};

const PAGINAS = [
  { caminho: '/', arquivo: 'index.html', classe: 'inicio', script: 'inicio.js', titulo: 'Fitmeleon | App de treino e dieta', descricao: 'Musculação, corrida, crossfit e treino em casa em um app só. Cada esporte acende o Fitmeleon com a sua cor.', corpo: await ler('paginas/inicio.html') },
  { caminho: '/app/', classe: 'baixe', titulo: 'Baixar o app | Fitmeleon', descricao: 'Baixe o Fitmeleon, grátis para iPhone e Android.', corpo: await ler('paginas/app.html') },
  { caminho: '/termos/', titulo: 'Termos de Uso | Fitmeleon', descricao: 'As regras para usar o Fitmeleon.', corpo: `<main id="conteudo" class="texto-longo">${documento(TERMS)}</main>` },
  { caminho: '/privacidade/', titulo: 'Política de Privacidade | Fitmeleon', descricao: 'Quais dados o Fitmeleon usa, para quê e quais são os seus direitos pela LGPD.', corpo: `<main id="conteudo" class="texto-longo">${documento(PRIVACY)}${await ler('paginas/privacidade-site.html')}</main>` },
  { caminho: '/lgpd/', titulo: 'Seus dados e a LGPD | Fitmeleon', descricao: 'Que dados o Fitmeleon guarda, quem vê cada um e como pedir cópia, correção ou exclusão.', corpo: await ler('paginas/lgpd.html') },
  { caminho: '/404.html', arquivo: '404.html', titulo: 'Página não encontrada | Fitmeleon', descricao: 'Esta página não existe.', corpo: await ler('paginas/404.html'), fora: true },
];

await rm(PRONTO, { recursive: true, force: true });
await cp(path.join(AQUI, 'publico'), PRONTO, { recursive: true });
for (const p of PAGINAS) {
  const destino = path.join(PRONTO, p.arquivo ?? path.join(p.caminho, 'index.html'));
  await mkdir(path.dirname(destino), { recursive: true });
  const robos = p.fora ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${config.endereco}${p.caminho}">`;
  await writeFile(destino, encher(base, { ...p, classe: p.classe ?? 'documento', script: p.script ? `<script type="module" src="/js/${p.script}"></script>` : '', robos }));
}

// O boneco e o corpo em linhas são só do site: sai o TypeScript, fica o desenho.
for (const nome of ['boneco', 'corpo']) {
  await writeFile(path.join(PRONTO, `js/${nome}.js`), stripTypeScriptTypes(await ler(`desenhos/${nome}.ts`)));
}

const mapa = PAGINAS.filter((p) => !p.fora).map((p) => `<url><loc>${config.endereco}${p.caminho}</loc></url>`).join('');
await writeFile(path.join(PRONTO, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${mapa}</urlset>\n`);
await writeFile(path.join(PRONTO, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.endereco}/sitemap.xml\n`);

// A página de um link de perfil ou de post: só o molde. Quem põe os dados é site/links/servidor.ts, fora da pasta pública.
const MOLDES = path.join(AQUI, 'pronto-links');
const loja = config.appStore.match(/id(\d+)/)?.[1];
await rm(MOLDES, { recursive: true, force: true });
await mkdir(MOLDES, { recursive: true });
await writeFile(path.join(MOLDES, 'compartilhado.html'), encher(await ler('paginas/compartilhado.html'), { faixaDaLoja: loja ? `<meta name="apple-itunes-app" content="app-id=${loja}, app-argument=%%app%%">` : '' }));

// Com a conta paga da Apple e a assinatura do Android, o celular abre o link direto no app, sem passar pela página.
const SABIDO = path.join(PRONTO, '.well-known');
await mkdir(SABIDO, { recursive: true });
if (config.appleTeam)
  await writeFile(path.join(SABIDO, 'apple-app-site-association'), JSON.stringify({ applinks: { details: [{ appIDs: [`${config.appleTeam}.com.fitmeleon.app`], components: [{ '/': '/@*' }, { '/': '/p/*' }] }] } }));
if (config.androidAssinaturas.length)
  await writeFile(
    path.join(SABIDO, 'assetlinks.json'),
    JSON.stringify([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.fitmeleon.app', sha256_cert_fingerprints: config.androidAssinaturas } }]),
  );

console.log(`Site montado em ${path.relative(process.cwd(), PRONTO) || '.'}`);
const avisos = [
  falta(CONTACT) && 'o e-mail de contato (CONTACT, em src/legal/documents.ts)',
  ...LOJAS.map((l) => !l.link && `o link ${l.de} ${l.nome} (site/config.mjs)`),
].filter(Boolean);
if (avisos.length) console.log(`Falta preencher antes de divulgar:\n- ${avisos.join('\n- ')}`);
