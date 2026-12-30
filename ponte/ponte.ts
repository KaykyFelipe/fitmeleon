// Liga a VPS ao painel dos donos: leva o modelo e o esforço até a Claude CLI e avisa que tudo está de pé. Não vê o login da CLI.
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getFirestore, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

import { BEAT_MS, choiceOf, fileOf, openPass, type CliChoice } from './cli.ts';

const CODIGO = process.env.CODIGO || '/run/ponte/codigo';
const AJUSTES = process.env.AJUSTES || '/ajustes';
const ESTADO = process.env.ESTADO || '/estado';
/** Só nos testes: a máquina dos emuladores do Firebase. */
const EMULADOR = process.env.EMULADOR;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? e);

/** Para e deixa o Docker ligar de novo. Acesso retirado não volta sozinho: espera mais, para não insistir à toa. */
async function stop(e: unknown): Promise<never> {
  const refused = /permission-denied|invalid-credential|user-not-found|user-disabled|código inválido/.test(`${codeOf(e)} ${e}`);
  console.error(refused ? 'O painel não reconhece esta VPS. Gere outro código na aba IA e rode a instalação de novo.' : `Sem conexão com o Firebase: ${codeOf(e)}`);
  await wait(refused ? 300_000 : 15_000);
  process.exit(1);
}

/** Troca o arquivo de uma vez: a CLI nunca lê um pela metade. */
async function apply(choice: CliChoice) {
  const [path, text] = [`${AJUSTES}/managed-settings.json`, fileOf(choice)];
  if ((await readFile(path, 'utf8').catch(() => '')) === text) return;
  await writeFile(`${path}.novo`, text, { mode: 0o644 });
  await rename(`${path}.novo`, path);
  console.log('Ajustes da CLI:', text.trim());
}

/** O contêiner da CLI escreve a versão dela em um arquivo, de minuto em minuto. */
async function lookAtCli() {
  const path = `${ESTADO}/versao`;
  const [text, info] = await Promise.all([readFile(path, 'utf8'), stat(path)]).catch(() => ['', null] as const);
  return { on: info !== null && Date.now() - info.mtimeMs < BEAT_MS * 2.5, version: /^\d+\.\d+\.\d+/.exec(text)?.[0] ?? '' };
}

async function main() {
  const pass = openPass(await readFile(CODIGO, 'utf8'));
  const app = initializeApp({ apiKey: pass.apiKey, projectId: pass.projectId });
  const [auth, db] = [getAuth(app), getFirestore(app)];
  if (EMULADOR) {
    connectAuthEmulator(auth, `http://${EMULADOR}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, EMULADOR, 8080);
  }
  const { user } = await signInWithEmailAndPassword(auth, pass.email, pass.password);

  let now: CliChoice | null = null;
  let sending = false;
  let told = false;
  async function beat() {
    // Sem internet, o envio espera; outro por cima só faria fila.
    if (!now || sending) return;
    sending = true;
    try {
      await setDoc(doc(db, 'panel', 'bridgeState'), { by: user.uid, at: serverTimestamp(), cli: { ...(await lookAtCli()), ...now } });
      if (!told) console.log('Ponte conectada ao painel');
      told = true;
    } finally {
      sending = false;
    }
  }

  // Do banco, e não da memória: sem internet, a escolha que já vale continua valendo.
  onSnapshot(doc(db, 'panel', 'cli'), { includeMetadataChanges: true }, (saved) => {
    if (saved.metadata.fromCache) return;
    const next = choiceOf(saved.data());
    if (now?.model === next.model && now.effort === next.effort) return;
    void apply(next).then(() => {
      now = next;
      return beat();
    }).catch(stop);
  }, (e) => void stop(e));
  setInterval(() => void beat().catch(stop), BEAT_MS);
}

process.on('SIGTERM', () => process.exit(0));
main().catch(stop);
