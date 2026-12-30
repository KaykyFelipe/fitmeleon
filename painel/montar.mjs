/** Monta o painel em `painel/pronto`. Uso: npm run painel. O `firebase deploy --only hosting` roda sozinho antes de publicar. */
import { build } from 'esbuild';
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';

const AQUI = import.meta.dirname;
const PRONTO = path.join(AQUI, 'pronto');
await rm(PRONTO, { recursive: true, force: true });
await cp(path.join(AQUI, 'publico'), PRONTO, { recursive: true });
// O Firebase vai junto, no mesmo arquivo: a página não busca código de outro lugar.
await build({
  entryPoints: [path.join(AQUI, 'painel.ts')], outfile: path.join(PRONTO, 'painel.js'),
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none', logLevel: 'warning',
});
console.log('Painel montado em painel/pronto');
