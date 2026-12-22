"""Confere o som sem ouvir: volume, pico, estalos, buracos, equilíbrio; e, com o vídeo, se os cortes caem no som.

    python conferir.py trilha.wav                # grava trilha-conferida.png
    python conferir.py trilha.wav video.mp4      # também mede a distância entre cada impacto visual e o som mais próximo
"""
import json, os, subprocess, sys
import numpy as np
import estudio as E
from estudio import SR, flt, equilibrio, volume
def ler(f): r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.astype(float)
def ataques(x):
    m = x.mean(0); k = SR // 200; e = sum(np.log1p(300 * np.sqrt((flt(m, 'band', b)[:len(m) // k * k].reshape(-1, k) ** 2).mean(1))) for b in ([35, 140], [300, 2500], [4000, 14000])); d = np.maximum(0, e[3:] - e[:-3]); lim = np.percentile(d, 90)
    return np.array([(i + 2) / 200 for i in range(2, len(d) - 2) if d[i] > lim and d[i] == d[max(0, i - 8):i + 9].max()])
def cortes(v):
    """Instantes em que a imagem muda de repente (e não apenas se mexe)."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-an', '-vf', 'fps=30,scale=54:96,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout; q = np.frombuffer(r, np.uint8).reshape(-1, 96 * 54).astype(float); d = np.abs(np.diff(q, axis=0)).mean(1)
    base = np.array([np.median(d[max(0, i - 12):i + 13]) for i in range(len(d))]); return [((i + 1) / 30, d[i]) for i in range(1, len(d) - 1) if d[i] > 9 and d[i] > 3 * base[i] + 3 and d[i] == d[max(0, i - 6):i + 7].max()]
def main():
    arq = sys.argv[1]; x = ler(arq); dur = x.shape[1] / SR; pico = 20 * np.log10(np.abs(x).max() + 1e-9); v = volume(x); ok = lambda c, t: print(('ok     ' if c else 'OLHAR  ') + t)
    ok(abs(v + 13.5) < 1.6, f'volume {v:.1f} LUFS'); ok(pico < -.5, f'pico {pico:.1f} dBFS'); ch = (np.abs(x) > .985).sum(); ok(ch < 20, f'{ch} amostras no teto')
    eq = equilibrio(x); d = [a - b for a, b in zip(eq, E.PERFIS['clube'])]; ok(max(map(abs, d)) < 6, 'equilíbrio, diferença do perfil clube: ' + ' '.join(f'{a}-{z}Hz {k:+.0f}' for (a, z), k in zip(E.FAIXAS, d)))
    c = np.corrcoef(x)[0, 1]; ok(c > .2, f'em caixa mono continua inteiro (correlação {c:.2f})')
    est = [i / SR for i in np.where(np.abs(np.diff(x.mean(0), 2)) > .9)[0]]; ok(len(est) < 3, f'{len(est)} estalos' + (f' em {est[:5]}' if est else ''))
    k = SR // 10; r = np.sqrt((x[:, :x.shape[1] // k * k].reshape(2, -1, k) ** 2).mean((0, 2))); mudo = [round(float(i) / 10, 1) for i in np.where(r < 1e-3)[0]]; prev = json.load(open('mapa.json')).get('silencios', []) if os.path.exists('mapa.json') else []; fora = [t for t in mudo if t < dur - .5 and not any(a - .2 <= t <= z + .2 for a, z in prev)]; ok(not fora, 'nenhum buraco fora do planejado' if not fora else f'silêncio não planejado em {fora[:8]}')
    at = ataques(x); cs = cortes(sys.argv[2]) if len(sys.argv) > 2 else []
    if cs:
        e = [min(at - t, key=abs) * 1000 for t, _ in cs]; bons = sum(abs(q) <= 50 for q in e); ok(bons >= .8 * len(e), f'{bons} de {len(e)} cortes da imagem a até 50 ms de um ataque do som'); print('       fora do tempo:', ' '.join(f'{t:.2f}s ({q:+.0f} ms)' for (t, _), q in zip(cs, e) if abs(q) > 50) or 'nenhum')
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(2, 1, figsize=(24, 9), gridspec_kw=dict(height_ratios=[3, 1]), sharex=True); ax[0].specgram(x.mean(0), NFFT=2048, Fs=SR, noverlap=1536, cmap='magma', vmin=-130, vmax=-35); ax[0].set_yscale('symlog', linthresh=200); ax[0].set_ylim(30, 16000); n = x.shape[1] // 480 * 480; ax[1].fill_between(np.arange(n // 480) / 100, np.abs(x.mean(0)[:n]).reshape(-1, 480).max(1), color='#3ecb74')
    if os.path.exists('mapa.json'): [(a.axvline(m['t'], color='cyan', lw=1), ax[1].text(m['t'], .95, m['nome'], fontsize=10)) for m in json.load(open('mapa.json'))['marcas'] for a in ax[:1]]
    [ax[1].axvline(t, color='r', lw=1) for t, _ in cs]; ax[1].set_xlim(0, dur); ax[1].set_xticks(range(int(dur) + 1)); plt.tight_layout(); s = os.path.splitext(arq)[0] + '-conferida.png'; plt.savefig(s, dpi=55); print('imagem em', s, '(azul: marcas; vermelho: cortes da imagem)')
if __name__ == '__main__': main()
