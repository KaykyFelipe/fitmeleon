// Servidor local e navegador, usados por folha.js e render.js.
const http = require('http'), fs = require('fs'), path = require('path');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RAIZ = __dirname;
function servidor() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(RAIZ + path.sep)) { r.writeHead(403); return r.end(); }
      fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); });
    }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, fechar: () => s.close() }));
  });
}
function playwright() {
  try { return require('playwright'); } catch { console.error('Falta o Playwright. Rode: npm i playwright && npx playwright install chromium'); process.exit(1); }
}
/** Abre a página pronta. Devolve { p, cfg, fechar }. Erro de cena, fonte ou imagem derruba a execução. */
async function abrir(url) {
  const b = await playwright().chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1920 } }); const erros = [];
  p.on('pageerror', (e) => erros.push(e.stack || e.message));
  await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 60000 }).catch(() => erros.push('a página não ficou pronta em 60 s'));
  erros.push(...(await p.evaluate(() => window.erros ?? [])));
  if (erros.length) { console.error('ERROS:\n- ' + erros.join('\n- ')); await b.close(); process.exit(1); }
  const cfg = await p.evaluate(() => window.CONFIG); await p.setViewportSize({ width: cfg.largura, height: cfg.altura });
  return { p, cfg, erros, fechar: () => b.close() };
}
module.exports = { servidor, abrir };
