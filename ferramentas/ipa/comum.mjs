// O que `npm run ipa` e `npm run apk` fazem igual: atualizar a pasta, instalar as bibliotecas e conferir as chaves.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

import { atualizar } from './atualizar.mjs';

export const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const BIBLIOTECAS = join(RAIZ, '.ipa', 'bibliotecas.txt');
const CHAVES = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID'];

/** Um problema que a pessoa resolve: aparece só o texto, sem o rastro do erro. */
export class Aviso extends Error {}

export function executar(principal) {
  principal().catch((erro) => {
    console.error(`\n${erro instanceof Aviso ? erro.message : erro.stack}`);
    process.exitCode = 1;
  });
}

export function rodar(programa, argumentos, oque, opcoes) {
  const { status, error } = spawnSync(programa, argumentos, { cwd: RAIZ, stdio: 'inherit', ...opcoes });
  if (error || status !== 0) throw new Aviso(`Não deu para ${oque}. O motivo está acima.${error ? ` ${error.message}` : ''}`);
}

/** Traz a main do GitHub. Se algo mudou, este comando recomeça, porque ele mesmo pode ter mudado. */
export function trazerNovidades() {
  const { aviso, erro, mudou, novos, guardou } = atualizar(RAIZ);
  if (erro) throw new Aviso(erro);
  if (aviso) console.warn(`Aviso: ${aviso}`);
  if (!mudou) return false;
  console.log(`Pasta atualizada: ${novos} mudança(s) do GitHub.${guardou ? ' O que você mudou aqui foi mantido.' : ''}`);
  const { status } = spawnSync(process.execPath, [...process.argv.slice(1), '--sem-atualizar'], { cwd: process.cwd(), stdio: 'inherit' });
  process.exitCode = status ?? 1;
  return true;
}

/** Instala as bibliotecas quando a lista delas mudou desde a última geração. */
export function instalarBibliotecas() {
  const lista = createHash('sha256').update(readFileSync(join(RAIZ, 'package-lock.json'))).digest('hex');
  if (existsSync(BIBLIOTECAS) && readFileSync(BIBLIOTECAS, 'utf8') === lista) return;
  if (!process.env.npm_execpath) throw new Aviso('Rode pelo npm: npm run ipa ou npm run apk');
  console.log('Conferindo as bibliotecas...');
  rodar(process.execPath, [process.env.npm_execpath, 'install', '--no-save', '--no-audit', '--no-fund'], 'instalar as bibliotecas');
  mkdirSync(join(RAIZ, '.ipa'), { recursive: true });
  writeFileSync(BIBLIOTECAS, lista);
}

export function lerChaves() {
  const arquivo = join(RAIZ, '.env');
  const env = existsSync(arquivo) ? parseEnv(readFileSync(arquivo, 'utf8')) : {};
  const faltam = CHAVES.map((chave) => `EXPO_PUBLIC_FIREBASE_${chave}`).filter((chave) => !env[chave]);
  if (faltam.length) throw new Aviso(`Preencha no .env: ${faltam.join(', ')}. Sem isso, o app abre sem conexão.`);
  if (!env.EXPO_PUBLIC_MAPBOX_TOKEN) console.warn('Aviso: sem EXPO_PUBLIC_MAPBOX_TOKEN, a corrida e o feed saem sem o mapa de ruas.');
  return env;
}
