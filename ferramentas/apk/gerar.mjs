// Gera o .apk de teste no próprio computador: `npm run apk`. Passo a passo em docs/instalar-no-android.md.
// Antes, a pasta é atualizada com a main do GitHub. Para usar o código como está: `npm run apk -- --sem-atualizar`.
// `--limpo` recria a pasta android/ do zero. A assinatura é a de teste do Expo: não serve para a Play Store.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { Aviso, executar, instalarBibliotecas, lerChaves, RAIZ, rodar, trazerNovidades } from '../ipa/comum.mjs';
import { abrir, lerZip } from '../ipa/zip.mjs';

const ANDROID = join(RAIZ, 'android');
const ORIGEM = join(ANDROID, '.origem');
const SAIDA = join(RAIZ, 'dist', 'Fitmeleon.apk');
const WINDOWS = process.platform === 'win32';

const primeiroQueExiste = (caminhos) => caminhos.find((caminho) => caminho && existsSync(caminho));

/** O Java do Android Studio é o que combina com o Gradle. Sem ele, serve o JAVA_HOME, do 17 em diante. */
function acharJava() {
  const pasta = primeiroQueExiste([
    WINDOWS && join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Android', 'Android Studio', 'jbr'),
    process.platform === 'darwin' && '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    process.env.JAVA_HOME,
  ]);
  const programa = pasta && join(pasta, 'bin', WINDOWS ? 'java.exe' : 'java');
  const versao = programa && Number(/version "(\d+)/.exec(spawnSync(programa, ['-version'], { encoding: 'utf8' }).stderr ?? '')?.[1]);
  if (!(versao >= 17)) throw new Aviso('Falta o Java 17 ou mais novo. O jeito mais simples é instalar o Android Studio: https://developer.android.com/studio');
  return { pasta, programa };
}

function acharSdk() {
  const sdk = primeiroQueExiste([
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    WINDOWS && join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk'),
    join(homedir(), 'Library', 'Android', 'sdk'),
    join(homedir(), 'Android', 'Sdk'),
  ]);
  if (!sdk) throw new Aviso('Falta o SDK do Android. Instale o Android Studio e abra uma vez, para ele baixar o SDK: https://developer.android.com/studio');
  return sdk;
}

/** O CMake 4 traz o ninja 1.12, o primeiro que aceita caminhos longos no Windows. */
function acharCmake(sdk) {
  const pasta = join(sdk, 'cmake');
  const versoes = existsSync(pasta) ? readdirSync(pasta).filter((nome) => Number(nome.split('.')[0]) >= 4) : [];
  const versao = versoes.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
  if (!versao) throw new Aviso('Falta o CMake 4 no SDK. No Android Studio: Settings → Languages & Frameworks → Android SDK → SDK Tools → Show Package Details → CMake → 4.1.2.');
  const { stdout } = spawnSync('reg', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem', '/v', 'LongPathsEnabled'], { encoding: 'utf8' });
  if (!/0x1\b/.test(stdout ?? '')) {
    console.warn('Aviso: o Windows está sem caminhos longos. Se a compilação parar em "Filename longer than 260", veja docs/instalar-no-android.md.');
  }
  return versao;
}

/** Cria ou atualiza a pasta android/. Recria do zero quando a configuração ou as bibliotecas mudaram, ou se a última vez falhou. */
function prepararAndroid(limpo) {
  const resumo = createHash('sha256');
  for (const nome of ['app.json', 'package.json', 'package-lock.json']) resumo.update(readFileSync(join(RAIZ, nome)));
  const origem = resumo.digest('hex');
  const igual = existsSync(ORIGEM) && readFileSync(ORIGEM, 'utf8') === origem;
  const expo = join(RAIZ, 'node_modules', 'expo', 'bin', 'cli');
  const argumentos = [expo, 'prebuild', '--platform', 'android', '--no-install'];
  // O padrão do Expo é recriar a pasta, o que joga fora o que já foi compilado.
  if (igual && !limpo) argumentos.push('--no-clean');
  rodar(process.execPath, argumentos, 'criar o projeto Android', { env: { ...process.env, CI: '1', EXPO_NO_GIT_STATUS: '1' } });
  // Sem a marca até o fim: se a compilação falhar, a próxima começa do zero.
  rmSync(ORIGEM, { force: true });
  return () => writeFileSync(ORIGEM, origem);
}

/**
 * Um módulo por vez (`--no-parallel`): o Gradle liga o mesmo .so em várias pastas e, no Windows, um módulo não consegue
 * trocar o arquivo que outro está lendo. Em paralelo, a compilação para ao acaso com "Unable to delete directory".
 */
function compilar(java, sdk, cmake) {
  const argumentos = [
    '-jar', join(ANDROID, 'gradle', 'wrapper', 'gradle-wrapper.jar'),
    'app:assembleRelease', '-PreactNativeArchitectures=arm64-v8a',
    '-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m', '--no-parallel', '--max-workers=6', '--no-daemon', '--console=plain', '--quiet',
  ];
  if (cmake) argumentos.push('--init-script', join(RAIZ, 'ferramentas', 'apk', 'cmake.gradle'));
  const env = { ...process.env, JAVA_HOME: java.pasta, ANDROID_HOME: sdk, NODE_ENV: 'production', FITMELEON_CMAKE: cmake ?? '' };
  console.log('Compilando. Leva alguns minutos, e a primeira vez demora mais.');
  rodar(java.programa, argumentos, 'compilar o app', { cwd: ANDROID, env });
}

function entregar(chaves) {
  const pronto = join(ANDROID, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
  const apk = readFileSync(pronto);
  const codigo = lerZip(apk).find((item) => item.nome === 'assets/index.android.bundle');
  if (!codigo || !abrir(codigo).includes(chaves.EXPO_PUBLIC_FIREBASE_PROJECT_ID)) throw new Aviso('As chaves do Firebase não entraram no app.');
  mkdirSync(join(RAIZ, 'dist'), { recursive: true });
  copyFileSync(pronto, SAIDA);
  console.log(`\nPronto: dist/Fitmeleon.apk (${(apk.length / 1e6).toFixed(1)} MB). Mande para o celular e toque nele para instalar.`);
}

async function principal() {
  const { values } = parseArgs({ options: { limpo: { type: 'boolean' }, 'sem-atualizar': { type: 'boolean' } } });
  if (!values['sem-atualizar'] && trazerNovidades()) return;
  const java = acharJava();
  const sdk = acharSdk();
  const cmake = WINDOWS ? acharCmake(sdk) : undefined;
  instalarBibliotecas();
  const chaves = lerChaves();
  if (!chaves.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) console.warn('Aviso: sem EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env, o app sai sem o botão Continuar com o Google.');
  const marcarPronto = prepararAndroid(values.limpo);
  compilar(java, sdk, cmake);
  marcarPronto();
  entregar(chaves);
}

executar(principal);
