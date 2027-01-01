/**
 * Páginas de perfil e de post do site (fitmeleon.com/@nome e fitmeleon.com/p/id). Uso: node site/links/servidor.ts
 * Sem dependências e sem senha: lê o banco como qualquer visitante sem conta, e as regras dele dizem o que aparece.
 * As fotos passam por aqui, para o navegador de quem visita não falar com outra empresa.
 */
import { readFile } from 'node:fs/promises';
import { createServer, type ServerResponse } from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { campos, encher, fotoDoPerfil, fotoDoPost, pedido, perfil, post, type Dados } from './paginas.ts';

const RAIZ = path.join(import.meta.dirname, '../..');
const PROJETO = JSON.parse(await readFile(path.join(RAIZ, '.firebaserc'), 'utf8')).projects.default as string;
const MOLDE = await readFile(path.join(RAIZ, 'site/pronto-links/compartilhado.html'), 'utf8');
const BANCO = `${process.env.BANCO ?? 'https://firestore.googleapis.com'}/v1/projects/${process.env.PROJETO ?? PROJETO}/databases/(default)/documents`;
const PORTA = Number(process.env.PORTA ?? 8096);

const ESPERA_MS = 6000;
/** Cada leitura no banco custa: um link muito visitado lê uma vez por minuto, e uma enxurrada de links inventados para no limite. */
const GUARDA_MS = 60_000;
const MAIS = 2000;
const POR_MINUTO = 600;
const FOTO_MAX = 15 * 1024 * 1024;

const guardado = new Map<string, { ate: number; dados: Promise<Dados | null> }>();
let janela = { ate: 0, lidos: 0 };

function ler(onde: string): Promise<Dados | null> {
  const agora = Date.now();
  const antes = guardado.get(onde);
  if (antes && antes.ate > agora) return antes.dados;
  if (janela.ate < agora) janela = { ate: agora + 60_000, lidos: 0 };
  if (++janela.lidos > POR_MINUTO) return Promise.reject(new Error('muitas leituras'));
  const dados = fetch(`${BANCO}/${onde}`, { signal: AbortSignal.timeout(ESPERA_MS) }).then(async (r) => {
    if (r.ok) return campos((await r.json()).fields);
    await r.body?.cancel();
    // Não existe ou a regra não deixa quem não tem conta ver: para a página é a mesma coisa.
    if (r.status === 403 || r.status === 404) return null;
    throw new Error(`o banco respondeu ${r.status}`);
  });
  guardado.delete(onde);
  guardado.set(onde, { ate: agora + GUARDA_MS, dados });
  if (guardado.size > MAIS) guardado.delete(guardado.keys().next().value!);
  // Uma falha não fica guardada.
  dados.catch(() => guardado.delete(onde));
  return dados;
}

async function mandarFoto(endereco: string | null, res: ServerResponse) {
  const r = endereco ? await fetch(endereco, { signal: AbortSignal.timeout(ESPERA_MS * 3), redirect: 'error' }) : null;
  const tipo = r?.headers.get('content-type') ?? '';
  if (!r?.ok || !r.body || !/^image\/(jpeg|png|webp|heic|heif|gif)$/.test(tipo) || Number(r.headers.get('content-length') ?? Infinity) > FOTO_MAX) {
    await r?.body?.cancel();
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': r.headers.get('content-length')!, 'Cache-Control': 'public, max-age=300' });
  await pipeline(Readable.fromWeb(r.body as Parameters<typeof Readable.fromWeb>[0]), res);
}

const servidor = createServer(async (req, res) => {
  try {
    const p = req.method === 'GET' || req.method === 'HEAD' ? pedido(new URL(req.url ?? '/', 'http://site').pathname) : null;
    if (!p) return void res.writeHead(404).end();
    const dados = await ler(p.tipo === 'perfil' ? `cards/${p.id}` : `posts/${p.id}`).catch((e) => {
      console.error(`Sem resposta do banco: ${e.message}`);
      return null;
    });
    if (p.foto) return await mandarFoto(p.tipo === 'perfil' ? fotoDoPerfil(dados) : fotoDoPost(dados?.visibility === 'public' ? dados : null), res);
    const html = encher(MOLDE, p.tipo === 'perfil' ? perfil(p.id, dados) : post(p.id, dados));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' }).end(req.method === 'HEAD' ? undefined : html);
  } catch (e) {
    console.error(`Página não saiu: ${(e as Error).message}`);
    if (res.headersSent) res.destroy();
    else res.writeHead(502).end();
  }
});
servidor.listen(PORTA, () => console.log(`Páginas dos links na porta ${PORTA}`));
for (const sinal of ['SIGTERM', 'SIGINT'] as const) process.on(sinal, () => servidor.close(() => process.exit(0)).closeAllConnections());
