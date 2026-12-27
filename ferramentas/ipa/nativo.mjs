// As versões das bibliotecas que têm parte nativa no iPhone. Quem compila grava a lista dentro do app; o `npm run ipa` a confere,
// porque código novo sobre biblioteca nativa antiga faz o app fechar.
// Na compilação: node ferramentas/ipa/nativo.mjs <pasta do Fitmeleon.app>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARCA = 'fitmeleon-nativo.json';
const RAIZ = join(import.meta.dirname, '..', '..');

/** Nome e versão de cada pacote instalado com código para o iPhone. */
export function versoesNativas(raiz = RAIZ) {
  const trava = JSON.parse(readFileSync(join(raiz, 'package-lock.json'), 'utf8')).packages;
  const versoes = {};
  for (const lugar of Object.keys(trava).sort()) {
    const pasta = join(raiz, lugar);
    if (!lugar.startsWith('node_modules/') || !existsSync(join(pasta, 'package.json'))) continue;
    const nativo = [pasta, join(pasta, 'ios')].some((p) => existsSync(p) && readdirSync(p).some((nome) => nome.endsWith('.podspec')));
    if (nativo) versoes[lugar.slice('node_modules/'.length)] = JSON.parse(readFileSync(join(pasta, 'package.json'), 'utf8')).version;
  }
  return versoes;
}

/** O que está diferente entre a base e o projeto, uma frase por biblioteca. */
export function diferencas(base, projeto) {
  return [...new Set([...Object.keys(base), ...Object.keys(projeto)])]
    .filter((nome) => base[nome] !== projeto[nome])
    .map((nome) => `${nome}: ${base[nome] ?? 'não tem'} na base, ${projeto[nome] ?? 'não tem'} no projeto`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const versoes = versoesNativas();
  writeFileSync(join(process.argv[2], MARCA), JSON.stringify(versoes));
  console.log(`${Object.keys(versoes).length} bibliotecas nativas anotadas.`);
}
