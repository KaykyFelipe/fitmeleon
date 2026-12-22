// Renderiza em partes de 1 s, em paralelo, na pasta partes/.
//   node render.js                    vídeo inteiro
//   node render.js --de 34 --ate 40   só as partes desse trecho (depois rode fechar.sh)
//   node render.js --rascunho         metade do tamanho, 30 qps e sem desfoque, em rascunho/
// No video.config.js: desfoque: 8 (fotos por quadro, no máximo; 0 desliga), obturador: 180 (graus), grao: 2 (0 desliga).
const { servidor, abrir } = require('./navegador'); const { Obturador } = require('./quadros'); const { spawn, fork } = require('child_process'); const fs = require('fs'), os = require('os');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? undefined : process.argv[i + 1]; }; const RASC = process.argv.includes('--rascunho'), PARTE = 1;
const dir = RASC ? 'rascunho' : 'partes';
async function operario() {
  const { p, cfg, erros } = await abrir(process.env.URL_VIDEO), c = await p.context().newCDPSession(p), fps = RASC ? 30 : cfg.fps, max = RASC ? 0 : cfg.desfoque ?? 0, ob = (cfg.obturador ?? 180) / 360 / fps, borra = max > 1 || (cfg.grao && !RASC), som = new Obturador(RASC ? 0 : cfg.grao ?? 0);
  const foto = async (t) => { await p.evaluate((t) => seek(t), t); const { data } = await c.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, ...(RASC && { clip: { x: 0, y: 0, width: cfg.largura, height: cfg.altura, scale: 0.5 } }) }); return Buffer.from(data, 'base64'); };
  process.on('message', async (ini) => {
    if (ini === null) return process.exit(0);
    const q = Math.round(Math.min(PARTE, cfg.duracao - ini) * fps), arq = `${dir}/p${String(ini).padStart(4, '0')}.mp4`, ent = borra ? ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${cfg.largura}x${cfg.altura}`, '-framerate', String(fps)] : ['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png']; let fotos = 0;
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', ...ent, '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-threads', '2', '-preset', RASC ? 'veryfast' : 'medium', '-crf', RASC ? '24' : '17', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', arq], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < q; i++) {
      const t = ini + i / fps + 1e-4; let b;
      if (borra) { const n = await p.evaluate(([t, o, m]) => amostras(t, o, m), [t, ob, max]); for (let k = 0; k < n; k++) som.soma(await foto(t + (ob * k) / n)); fotos += n; b = Buffer.from(som.fecha(Math.round((ini + i / fps) * fps))); } else { b = await foto(t); fotos++; }
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); const cod = await new Promise((r) => ff.on('close', r)); process.send({ arq, fotos, erro: cod ? 'ffmpeg falhou' : erros.join('\n- ') });
  });
  process.send({ cfg });
}
async function chefe() {
  const s = await servidor(), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true }); let cfg, fila, total, feitas = 0, falhou = false, fotos = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, () => new Promise((fim) => {
    const f = fork(__filename, process.argv.slice(2), { env: { ...process.env, OPERARIO: '1', URL_VIDEO: s.url } }); f.on('exit', (c) => { if (c) falhou = true; fim(); });
    f.on('message', (m) => {
      if (m.cfg && !cfg) { cfg = m.cfg; const de = Math.floor(+(arg('de') ?? 0)), ate = Math.min(cfg.duracao, +(arg('ate') ?? cfg.duracao)); fila = []; for (let t = de; t < ate; t += PARTE) fila.push(t); total = fila.length; if (de === 0 && ate === cfg.duracao) for (const x of fs.readdirSync(dir)) if (/^p\d+\.mp4$/.test(x)) fs.unlinkSync(`${dir}/${x}`); }
      if (m.arq) { feitas++; fotos += m.fotos; if (m.erro) { falhou = true; console.error('ERROS:\n- ' + m.erro); } if (feitas % 5 === 0 || feitas === total) console.log(`${feitas}/${total} s · ${Math.round((Date.now() - t0) / 1000)}s · ${fotos} fotos`); }
      f.send(fila.length && !falhou ? fila.shift() : null);
    });
  })));
  s.fechar(); if (!cfg) process.exit(1); const k = RASC ? 2 : 1; fs.writeFileSync(`${dir}/info.json`, JSON.stringify({ duracao: cfg.duracao, fps: RASC ? 30 : cfg.fps, largura: cfg.largura / k, altura: cfg.altura / k })); console.log(falhou || feitas < total ? 'TERMINOU COM ERROS' : 'pronto'); process.exit(falhou || feitas < total ? 1 : 0);
}
process.env.OPERARIO ? operario() : chefe();
