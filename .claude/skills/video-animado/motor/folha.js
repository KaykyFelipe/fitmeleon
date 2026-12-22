// Folha de contato, para ver o vídeo sem renderizar.
//   node folha.js saida.png 0.5 1 1.5 ...        instantes escolhidos
//   node folha.js saida.png 8..14:6              de 8 s a 14 s, 6 quadros por segundo
// Variáveis: LARG (largura de cada quadro, 240), COLS (colunas, 8)
const { servidor, abrir } = require('./navegador'); const { execFileSync } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [saida, ...args] = process.argv.slice(2); const LARG = +(process.env.LARG || 240), COLS = +(process.env.COLS || 8);
  const ts = args.flatMap((a) => { const m = a.match(/^([\d.]+)\.\.([\d.]+)(?::([\d.]+))?$/); if (!m) return [+a]; const f = +(m[3] || 2), n = Math.round((m[2] - m[1]) * f); return Array.from({ length: n }, (_, i) => +m[1] + i / f); });
  if (!saida || !ts.length || ts.some(Number.isNaN)) { console.error('uso: node folha.js saida.png 0.5 1 1.5 | 8..14:6'); process.exit(1); }
  const s = await servidor(), { p, erros, fechar } = await abrir(s.url); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'folha-')); const t0 = Date.now(); let i = 0;
  for (const t of ts) { await p.evaluate((t) => seek(t), t); await p.screenshot({ path: `${dir}/${String(i++).padStart(4, '0')}.png` }); }
  await fechar(); s.fechar(); const c = Math.min(COLS, ts.length);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${dir}/%04d.png`, '-vf', `scale=${LARG}:-1,tile=${c}x${Math.ceil(ts.length / c)}:padding=4:color=0x666666`, '-frames:v', '1', saida]); fs.rmSync(dir, { recursive: true });
  console.log(`${ts.length} quadros em ${saida}, ${Math.round((Date.now() - t0) / ts.length)} ms por quadro`); if (erros.length) { console.error('ERROS:\n- ' + erros.join('\n- ')); process.exit(1); }
})();
