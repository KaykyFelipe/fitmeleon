// As versões das bibliotecas que têm parte nativa no iPhone. Quem compila grava a lista dentro do app; o `npm run ipa` a confere,
// porque código novo sobre biblioteca nativa antiga faz o app fechar.
// Na compilação: node ferramentas/ipa/nativo.mjs <pasta do Fitmeleon.app>
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARCA = 'fitmeleon-nativo.json';
const RAIZ = join(import.meta.dirname, '..', '..');

/** As peças nativas do próprio Fitmeleon, na pasta modules. Sem elas o app abre, mas o que fazem não acontece. */
export const eDoApp = (nome) => nome.startsWith('modules/');

/** O conteúdo do código para o iPhone resumido em oito letras. A quebra de linha do Windows não conta como mudança. */
function resumo(pasta) {
  const conta = createHash('sha256');
  for (const nome of readdirSync(pasta, { recursive: true }).map(String).filter((n) => /\.(swift|h|m|mm|podspec)$/.test(n)).sort()) {
    conta.update(readFileSync(join(pasta, nome), 'utf8').replaceAll('\r\n', '\n'));
  }
  return conta.digest('hex').slice(0, 8);
}

/** Nome e versão de cada pacote instalado com código para o iPhone, e o resumo de cada peça do app. */
export function versoesNativas(raiz = RAIZ) {
  const trava = JSON.parse(readFileSync(join(raiz, 'package-lock.json'), 'utf8')).packages;
  const versoes = {};
  for (const lugar of Object.keys(trava).sort()) {
    const pasta = join(raiz, lugar);
    if (!lugar.startsWith('node_modules/') || !existsSync(join(pasta, 'package.json'))) continue;
    const nativo = [pasta, join(pasta, 'ios')].some((p) => existsSync(p) && readdirSync(p).some((nome) => nome.endsWith('.podspec')));
    if (nativo) versoes[lugar.slice('node_modules/'.length)] = JSON.parse(readFileSync(join(pasta, 'package.json'), 'utf8')).version;
  }
  const pecas = join(raiz, 'modules');
  for (const nome of existsSync(pecas) ? readdirSync(pecas).sort() : []) {
    const ios = join(pecas, nome, 'ios');
    if (existsSync(ios)) versoes[`modules/${nome}`] = resumo(ios);
  }
  return versoes;
}

/** O que está diferente entre a base e o projeto. `graves` faz o app fechar; `faltando` são as peças do app que a base não tem ou tem velhas. */
export function diferencas(base, projeto) {
  const nomes = [...new Set([...Object.keys(base), ...Object.keys(projeto)])].filter((nome) => base[nome] !== projeto[nome]);
  const graves = nomes
    .filter((nome) => !eDoApp(nome))
    .map((nome) => `${nome}: ${base[nome] ?? 'não tem'} na base, ${projeto[nome] ?? 'não tem'} no projeto`);
  return { graves, faltando: nomes.filter((nome) => eDoApp(nome) && projeto[nome]) };
}

/** A extensão da Ilha Dinâmica vem do plugin de modules/fitmeleon-ios. Sem ela o app abre igual, e ninguém notaria a falta. */
const ILHA = join('PlugIns', 'FitmeleonIlha.appex');
/** A lista de ações que o Xcode tira do código. Sem a da ilha no app, os botões dela aparecem e não fazem nada. */
const ACOES = join('Metadata.appintents', 'extract.actionsdata');
const temBotoes = (pasta) => existsSync(join(pasta, ACOES)) && readFileSync(join(pasta, ACOES), 'utf8').includes('ToqueDaIlha');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(join(process.argv[2], ILHA))) throw new Error(`O app saiu sem ${ILHA}: a Ilha Dinâmica não funcionaria.`);
  if (!temBotoes(process.argv[2])) throw new Error(`O app saiu sem a ação ToqueDaIlha em ${ACOES}: os botões da Ilha Dinâmica não funcionariam.`);
  const versoes = versoesNativas();
  writeFileSync(join(process.argv[2], MARCA), JSON.stringify(versoes));
  console.log(`${Object.keys(versoes).length} bibliotecas nativas anotadas.`);
}
