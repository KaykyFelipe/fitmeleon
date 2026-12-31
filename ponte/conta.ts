// A entrada da VPS no Firebase, com o código que o painel deu. A ponte e o servidor da IA usam a mesma conta.
import { readFile } from 'node:fs/promises';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

import { openPass } from './cli.ts';

const CODIGO = process.env.CODIGO || '/run/ponte/codigo';
/** Só nos testes: a máquina dos emuladores do Firebase. */
const EMULADOR = process.env.EMULADOR;
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? e);

/** Para e deixa o Docker ligar de novo. Acesso retirado não volta sozinho: espera mais, para não insistir à toa. */
export async function stop(e: unknown): Promise<never> {
  const refused = /permission-denied|invalid-credential|user-not-found|user-disabled|código inválido/.test(`${codeOf(e)} ${e}`);
  console.error(refused ? 'O painel não reconhece esta VPS. Gere outro código na aba IA e rode a instalação de novo.' : `Sem conexão com o Firebase: ${codeOf(e)}`);
  await new Promise((done) => setTimeout(done, refused ? 300_000 : 15_000));
  process.exit(1);
}

export async function enter() {
  const pass = openPass(await readFile(CODIGO, 'utf8'));
  const app = initializeApp({ apiKey: pass.apiKey, projectId: pass.projectId });
  const [auth, db] = [getAuth(app), getFirestore(app)];
  if (EMULADOR) {
    connectAuthEmulator(auth, `http://${EMULADOR}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, EMULADOR, 8080);
  }
  const { user } = await signInWithEmailAndPassword(auth, pass.email, pass.password);
  return { db, uid: user.uid };
}
