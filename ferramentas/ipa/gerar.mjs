// Gera o .ipa no próprio computador, inclusive no Windows: `npm run ipa`. Passo a passo em docs/instalar-no-iphone.md.
// A parte nativa do iPhone só compila num Mac, então ela vem de um .ipa que já existe (a base).
// Antes de tudo, a pasta é atualizada com a main do GitHub. Para usar o código como está: `npm run ipa -- --sem-atualizar`.
// Daqui saem as telas, a lógica, as imagens e os sons. O arquivo sai sem assinatura, para o Sideloadly assinar.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, parseEnv } from 'node:util';

import { atualizar } from './atualizar.mjs';
import { abrir, escreverZip, itemNovo, lerZip } from './zip.mjs';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const BASE = join(RAIZ, '.ipa', 'base.ipa');
const RETRATO = join(RAIZ, '.ipa', 'nativo.json');
const BIBLIOTECAS = join(RAIZ, '.ipa', 'bibliotecas.txt');
const SAIDA = join(RAIZ, 'dist', 'Fitmeleon.ipa');
const APP = 'Payload/Fitmeleon.app/';
const CODIGO = `${APP}main.jsbundle`;
const CHAVES = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID'];

class Aviso extends Error {}

/** A versão do Hermes fica no começo do código compilado. Se for outra, o app fecha ao abrir. */
const versaoHermes = (codigo) => codigo.readUInt32LE(8);

function rodar(programa, argumentos, oque) {
  const { status, error } = spawnSync(programa, argumentos, { cwd: RAIZ, stdio: 'inherit' });
  if (error || status !== 0) throw new Aviso(`Não deu para ${oque}. O motivo está acima.${error ? ` ${error.message}` : ''}`);
}

/** Traz a main do GitHub. Se algo mudou, este comando recomeça, porque ele mesmo pode ter mudado. */
function trazerNovidades() {
  const { aviso, erro, mudou, novos, guardou } = atualizar(RAIZ);
  if (erro) throw new Aviso(erro);
  if (aviso) console.warn(`Aviso: ${aviso}`);
  if (!mudou) return false;
  console.log(`Pasta atualizada: ${novos} mudança(s) do GitHub.${guardou ? ' O que você mudou aqui foi mantido.' : ''}`);
  const { status } = spawnSync(process.execPath, [...process.argv.slice(1), '--sem-atualizar'], { cwd: process.cwd(), stdio: 'inherit' });
  process.exitCode = status ?? 1;
  return true;
}

/** Instala as bibliotecas quando a lista delas mudou desde o último .ipa. */
function instalarBibliotecas() {
  const lista = createHash('sha256').update(readFileSync(join(RAIZ, 'package-lock.json'))).digest('hex');
  if (existsSync(BIBLIOTECAS) && readFileSync(BIBLIOTECAS, 'utf8') === lista) return;
  if (!process.env.npm_execpath) throw new Aviso('Rode pelo npm: npm run ipa');
  console.log('Conferindo as bibliotecas...');
  rodar(process.execPath, [process.env.npm_execpath, 'install', '--no-save', '--no-audit', '--no-fund'], 'instalar as bibliotecas');
  mkdirSync(join(RAIZ, '.ipa'), { recursive: true });
  writeFileSync(BIBLIOTECAS, lista);
}

function lerChaves() {
  const arquivo = join(RAIZ, '.env');
  const env = existsSync(arquivo) ? parseEnv(readFileSync(arquivo, 'utf8')) : {};
  const faltam = CHAVES.map((chave) => `EXPO_PUBLIC_FIREBASE_${chave}`).filter((chave) => !env[chave]);
  if (faltam.length) throw new Aviso(`Preencha no .env: ${faltam.join(', ')}. Sem isso, o app abre sem conexão.`);
  if (!env.EXPO_PUBLIC_MAPBOX_TOKEN) console.warn('Aviso: sem EXPO_PUBLIC_MAPBOX_TOKEN, a corrida e o feed saem sem o mapa de ruas.');
  return env;
}

/** O que entra na parte nativa: bibliotecas, permissões, ícone e configuração do iPhone. */
async function retratoNativo() {
  const doExpo = createRequire(createRequire(import.meta.url).resolve('expo/package.json'));
  const { createFingerprintAsync, SourceSkips } = doExpo('@expo/fingerprint');
  return createFingerprintAsync(RAIZ, {
    platforms: ['ios'],
    silent: true,
    sourceSkips: SourceSkips.PackageJsonScriptsAll | SourceSkips.GitIgnore | SourceSkips.ExpoConfigExtraSection,
  });
}

/** A configuração sem o ícone, a abertura e o que é só do Android ou do navegador: nada disso faz o app do iPhone fechar. */
function configuracaoQueImporta(fonte) {
  if (!fonte?.contents) return undefined;
  const { icon, splash, android, web, extra, plugins = [], ...resto } = JSON.parse(fonte.contents);
  const { icon: _icone, ...ios } = resto.ios ?? {};
  const nome = (plugin) => (Array.isArray(plugin) ? plugin[0] : plugin);
  return JSON.stringify({ ...resto, ios, plugins: plugins.filter((plugin) => nome(plugin) !== 'expo-splash-screen') });
}

/** O que mudou na parte nativa desde a base: `graves` pode fechar o app; `visuais` só deixa a imagem antiga. */
function mudancas(antes, agora) {
  const mapa = (retrato) => new Map(retrato.sources.map((fonte) => [fonte.filePath ?? fonte.id, fonte]));
  const [a, b] = [mapa(antes), mapa(agora)];
  const graves = [];
  const visuais = [];
  for (const nome of new Set([...a.keys(), ...b.keys()])) {
    const [velha, nova] = [a.get(nome), b.get(nome)];
    if (velha?.hash === nova?.hash) continue;
    const imagem = nome.startsWith('assets/images/');
    const soVisual = nome === 'expoConfig' && configuracaoQueImporta(velha) === configuracaoQueImporta(nova);
    (imagem || soVisual ? visuais : graves).push(nome);
  }
  return { graves, visuais };
}

async function prepararBase(caminho, mesmoAssim) {
  const agora = await retratoNativo();
  if (caminho) {
    const origem = resolve(caminho);
    if (!existsSync(origem)) throw new Aviso(`Não achei o arquivo ${origem}.`);
    const itens = lerZip(readFileSync(origem));
    if (!itens.some((item) => item.nome === CODIGO)) throw new Aviso('Esse .ipa não é do Fitmeleon, ou é uma versão de desenvolvimento.');
    mkdirSync(join(RAIZ, '.ipa'), { recursive: true });
    if (origem !== BASE) copyFileSync(origem, BASE);
    writeFileSync(RETRATO, JSON.stringify(agora));
    console.log('Base guardada em .ipa/base.ipa.');
    return itens;
  }
  if (!existsSync(BASE) || !existsSync(RETRATO)) {
    throw new Aviso('Falta a base. Na primeira vez, aponte um .ipa do Fitmeleon que já funcione:\n  npm run ipa -- "C:\\caminho\\Fitmeleon.ipa"');
  }
  const mudou = mudancas(JSON.parse(readFileSync(RETRATO, 'utf8')), agora);
  if (mudou.visuais.length) {
    console.warn('Aviso: o ícone ou a imagem de abertura mudou. Neste .ipa eles continuam os antigos, até haver uma base nova.');
  }
  if (mudou.graves.length) {
    const lista = mudou.graves.map((nome) => `  - ${nome}`).join('\n');
    if (!mesmoAssim) {
      throw new Aviso(
        `A parte nativa mudou desde a base:\n${lista}\n` +
          'Com a base antiga, o app pode fechar ao abrir. Compile uma base nova num Mac e rode: npm run ipa -- "caminho do .ipa"\n' +
          'Se a mudança não afeta o iPhone, rode: npm run ipa -- --mesmo-assim',
      );
    }
    console.warn(`Aviso: seguindo com a base antiga, apesar das mudanças:\n${lista}`);
  }
  return lerZip(readFileSync(BASE));
}

/** Mesmos passos da compilação no Mac: junta o código e as imagens e compila com o Hermes. */
function gerarCodigo(pasta) {
  const js = join(pasta, 'main.js');
  const app = join(pasta, 'app');
  mkdirSync(app);
  const expo = join(RAIZ, 'node_modules', 'expo', 'bin', 'cli');
  const processos = String(Math.max(1, Math.floor(availableParallelism() / 2)));
  rodar(
    process.execPath,
    [expo, 'export:embed', '--entry-file', 'index.js', '--platform', 'ios', '--dev', 'false', '--minify', 'false',
      '--reset-cache', '--max-workers', processos, '--bundle-output', js, '--assets-dest', app],
    'juntar o código do app',
  );
  const programa = { win32: 'win64-bin/hermesc.exe', darwin: 'osx-bin/hermesc', linux: 'linux64-bin/hermesc' }[process.platform];
  if (!programa) throw new Aviso('Este sistema não tem o compilador do Hermes.');
  const hermes = join(RAIZ, 'node_modules', 'hermes-compiler', 'hermesc', programa);
  rodar(hermes, ['-emit-binary', '-w', '-O', '-out', join(app, 'main.jsbundle'), js], 'compilar o código com o Hermes');
  return app;
}

function montar(base, app, env) {
  const novos = readdirSync(app, { recursive: true })
    .map((nome) => join(app, nome))
    .filter((caminho) => statSync(caminho).isFile())
    .map((caminho) => itemNovo(APP + relative(app, caminho).split(sep).join('/'), readFileSync(caminho)));
  const codigo = abrir(novos.find((item) => item.nome === CODIGO));
  if (versaoHermes(codigo) !== versaoHermes(abrir(base.find((item) => item.nome === CODIGO)))) {
    throw new Aviso('A base usa outra versão do Hermes. Compile uma base nova num Mac.');
  }
  if (!codigo.includes(env.EXPO_PUBLIC_FIREBASE_PROJECT_ID)) throw new Aviso('As chaves do Firebase não entraram no app.');
  const nativos = base.filter((item) => item.nome !== CODIGO && !item.nome.startsWith(`${APP}assets/`));
  const ipa = escreverZip([...nativos, ...novos]);
  for (const item of lerZip(ipa)) abrir(item);
  mkdirSync(join(RAIZ, 'dist'), { recursive: true });
  writeFileSync(SAIDA, ipa);
  return ipa.length;
}

async function principal() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { 'mesmo-assim': { type: 'boolean' }, 'sem-atualizar': { type: 'boolean' } } });
  if (!values['sem-atualizar'] && trazerNovidades()) return;
  instalarBibliotecas();
  const env = lerChaves();
  const base = await prepararBase(positionals[0], values['mesmo-assim']);
  const pasta = mkdtempSync(join(tmpdir(), 'fitmeleon-ipa-'));
  try {
    const tamanho = montar(base, gerarCodigo(pasta), env);
    console.log(`\nPronto: dist/Fitmeleon.ipa (${(tamanho / 1e6).toFixed(1)} MB). Arraste para o Sideloadly.`);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

principal().catch((erro) => {
  console.error(`\n${erro instanceof Aviso ? erro.message : erro.stack}`);
  process.exitCode = 1;
});
