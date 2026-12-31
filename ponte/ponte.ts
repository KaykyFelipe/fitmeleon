// Liga a VPS ao painel dos donos: leva o modelo e o esforço até a Claude CLI e avisa que tudo está de pé. Não vê o login da CLI.
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

import { BEAT_MS, choiceOf, fileOf, type CliChoice } from './cli.ts';
import { enter, stop } from './conta.ts';

const AJUSTES = process.env.AJUSTES || '/ajustes';
const ESTADO = process.env.ESTADO || '/estado';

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
  const { db, uid } = await enter();

  let now: CliChoice | null = null;
  let sending = false;
  let told = false;
  async function beat() {
    // Sem internet, o envio espera; outro por cima só faria fila.
    if (!now || sending) return;
    sending = true;
    try {
      await setDoc(doc(db, 'panel', 'bridgeState'), { by: uid, at: serverTimestamp(), cli: { ...(await lookAtCli()), ...now } });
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
