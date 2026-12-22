"""Ouve uma música por você: andamento, tempo forte, tom, partes, refrões e bons trechos para remix.

    python analisar.py musica.mp3            # grava analise.json e analise.png
    python analisar.py musica.mp3 --bpm 92   # quando o andamento sair dobrado ou pela metade
    python analisar.py musica.mp3 --forte 2  # quando o compasso 1 estiver deslocado (0 a 3 batidas)

Rode de novo depois de separar.py: com a voz isolada, os trechos sugeridos melhoram.
"""
import json, os, subprocess, sys, warnings
import numpy as np
warnings.filterwarnings('ignore')
import librosa
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
SR = 22050; HOP = 256
NOTAS = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si']
# estilo: (andamento, o que é)
ESTILOS = {'house': (126, 'bumbo em todo tempo, limpo e dançante'), 'funk': (130, 'tamborzão de baile, bem brasileiro'), 'funk 150': (150, 'funk carioca corrido, sem folga'), 'big room': (128, 'subida longa e queda forte'), 'trap': (140, 'baixo 808 e chimbal corrido, sensação de 70'), 'drum and bass': (174, 'bateria acelerada, sensação de 87'), 'hip hop': (95, 'batida pesada e cabeça balançando'), 'reggaeton': (96, 'suingue latino'), 'samba-reggae': (100, 'percussão de rua'), 'rock eletrônico': (150, 'riff na frente e bateria reta')}

def ler(arq, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    if r.returncode: sys.exit('não consegui ler ' + arq + ': ' + r.stderr.decode()[:300])
    return np.frombuffer(r.stdout, np.float32).copy()

def grade(y, bpm=None, forte=None):
    """Batidas, com a grade fixa quando a música foi gravada com metrônomo."""
    o = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, aggregate=np.median)
    kw = dict(start_bpm=bpm, tightness=400) if bpm else dict(start_bpm=120)
    _, b = librosa.beat.beat_track(onset_envelope=o, sr=SR, hop_length=HOP, trim=False, units='time', **kw)
    # envelope fino (2,9 ms) dos ataques, só com energia subindo; ATRASO corrige a janela
    H = 64; E = np.log1p(200 * librosa.feature.melspectrogram(y=y, sr=SR, n_fft=1024, hop_length=H, n_mels=40)); fino = np.maximum(0, E[:, 3:] - E[:, :-3]).mean(0); fino = np.r_[0, 0, 0, fino]; fino = np.minimum(fino, np.percentile(fino, 99.5)); ATRASO = .0045
    t = np.arange(len(fino)) * H / SR + ATRASO; nota = lambda per, f0: float(np.interp(np.arange(f0 % per, dur, per), t, fino).mean()); dur = len(y) / SR
    med = float(np.median(np.diff(b))); med = 60 / bpm if bpm else med
    _, per, fase = max((nota(q, f0), q, f0) for q in np.linspace(med * .97, med * 1.03, int(min(400, 60 + dur * 3))) for f0 in np.arange(0, q, .012))
    for passo in (.0006, .00008): _, per, fase = max((nota(q, f0), q, f0) for q in per * (1 + np.linspace(-passo, passo, 25)) for f0 in fase + np.linspace(-.014, .014, 15))
    # andamento humano: cada batida vai para o ataque mais perto; se a grade reta acerta quase tanto quanto isso, ela é a certa
    g = np.arange(fase % per, dur, per); v = np.arange(-.05, .051, .003)
    solta = np.array([x + v[int(np.argmax(np.interp(x + v, t, fino) * (1 - np.abs(v) * 6)))] for x in b]); valor = lambda q: np.interp(q, t, fino).mean()
    fixa = valor(g) > .72 * valor(solta); bat = g if fixa else solta; os.environ.get('VER') and print('grade reta / solta:', round(valor(g) / valor(solta), 2))
    # tempo forte: grave mais forte e troca de acorde
    low = librosa.feature.melspectrogram(y=y, sr=SR, hop_length=HOP, n_mels=8, fmax=160).sum(0); low = np.maximum(0, np.diff(np.log1p(low), prepend=0))
    ch = librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=HOP); f = np.clip((bat * SR / HOP).astype(int), 0, ch.shape[1] - 1)
    cb = librosa.util.sync(ch, f)[:, 1:]; nov = np.r_[0, 1 - (cb[:, 1:] * cb[:, :-1]).sum(0) / (np.linalg.norm(cb[:, 1:], axis=0) * np.linalg.norm(cb[:, :-1], axis=0) + 1e-9)][:len(bat)]
    lb = np.array([low[max(0, i - 3):i + 5].max() for i in f]); n = min(len(nov), len(lb)); z = lambda v: (v - v.mean()) / (v.std() + 1e-9); s = z(lb[:n]) * .5 + z(nov[:n])
    pontos = [float(s[k::4].mean()) for k in range(4)]; k = int(np.argmax(pontos)) if forte is None else forte
    conf = sorted(pontos)[-1] - sorted(pontos)[-2]
    return bat[k:], bool(fixa), 60 / np.median(np.diff(bat)), k, conf, ch

def tom(ch):
    c = ch.mean(1); M = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]); m = np.array([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
    r = sorted(((np.corrcoef(np.roll(p, k), c)[0, 1], k, nome) for k in range(12) for p, nome in ((M, 'maior'), (m, 'menor'))), reverse=True); return NOTAS[r[0][1]] + ' ' + r[0][2], int(r[0][1]), r[0][2], f'{NOTAS[r[1][1]]} {r[1][2]}'

def estilos(bpm):
    out = []
    for n, (alvo, d) in ESTILOS.items():
        r = min(((alvo / (bpm * k), k) for k in (.5, 1, 2)), key=lambda x: abs(np.log(x[0]))); out.append(dict(estilo=n, bpm=alvo, mudanca=round((r[0] - 1) * 100, 1), sensacao={.5: 'voz em ritmo dobrado', 1: 'mesmo ritmo', 2: 'voz na metade da batida'}[r[1]], fator=r[1], descricao=d))
    return sorted(out, key=lambda e: abs(e['mudanca']))

def main():
    a = sys.argv; arq = a[1]; op = lambda n, f: f(a[a.index(n) + 1]) if n in a else None
    y = ler(arq); dur = len(y) / SR; bat, fixa, bpm, k, conf, ch = grade(y, op('--bpm', float), op('--forte', int)); nome_tom, tk, modo, alt = tom(ch)
    nb = len(bat) // 4; ini = bat[:nb * 4:4]; fim = np.r_[ini[1:], min(dur, ini[-1] + 240 / bpm)]
    S = librosa.feature.melspectrogram(y=y, sr=SR, n_mels=128, hop_length=HOP); D = librosa.power_to_db(S, ref=np.max); mf = librosa.feature.mfcc(S=D, n_mfcc=13)
    fr = lambda t: int(t * SR / HOP); col = lambda X: np.stack([X[:, fr(p):max(fr(p) + 1, fr(q))].mean(1) for p, q in zip(ini, fim)], 1)
    rms = np.array([np.sqrt((y[int(p * SR):int(q * SR)] ** 2).mean() + 1e-12) for p, q in zip(ini, fim)]); e = 20 * np.log10(rms); e -= e.max()
    C, M = col(ch), col(mf); nrm = lambda X: (X - X.mean(1, keepdims=True)) / (X.std(1, keepdims=True) + 1e-9); X = np.vstack([nrm(C), nrm(M) * .8, nrm(e[None]) * 2])
    ns = int(np.clip(round(nb / 8), 2, 14)); cortes = [int(c) for c in librosa.segment.agglomerative(X, ns)] if nb > ns else [0]
    cortes = sorted({min(range(0, nb, 2), key=lambda q: abs(q - c)) if nb > 8 else c for c in cortes} | {0}); trechos = list(zip(cortes, cortes[1:] + [nb]))
    med = [X[:, p:q].mean(1) for p, q in trechos]; letra = []; ref = []
    for v in med:
        s = [np.dot(v, r) / (np.linalg.norm(v) * np.linalg.norm(r) + 1e-9) for r in ref]
        if s and max(s) > .72: letra.append('ABCDEFGHIJKLMN'[int(np.argmax(s))])
        else: ref.append(v); letra.append('ABCDEFGHIJKLMN'[len(ref) - 1])
    voz = None
    if os.path.exists('instrumentos/voz.wav'):
        v = ler('instrumentos/voz.wav'); voz = np.array([20 * np.log10(np.sqrt((v[int(p * SR):int(q * SR)] ** 2).mean() + 1e-9)) for p, q in zip(ini, fim)]); voz = voz - voz.max()
    # candidatos: 2 ou 4 compassos fortes e que se repetem na música
    N = X / (np.linalg.norm(X, axis=0) + 1e-9); sim = N.T @ N; cand = []
    for t in (2, 4):
        for i in range(0, nb - t + 1):
            diag = [np.mean([sim[i + d, j + d] for d in range(t)]) for j in range(nb - t + 1) if abs(j - i) >= t]; rep = sum(x > .8 for x in diag)
            n = e[i:i + t].mean() * .12 + min(rep, 8) * .16 + (0 if voz is None else np.clip(voz[i:i + t].mean() + 14, -10, 10) * .06); cand.append((n, i, t, rep))
    esc = []
    for n, i, t, rep in sorted(cand, reverse=True):
        if all(i + t <= j or j + u <= i for _, j, u, _ in esc): esc.append((n, i, t, rep))
        if len(esc) == 6: break
    r = dict(arquivo=os.path.abspath(arq), duracao=round(dur, 2), bpm=round(float(bpm), 2), grade_fixa=fixa, tempo_forte=k, confianca_tempo_forte=round(conf, 2), tom=nome_tom, tonica=tk, modo=modo, tom_alternativo=alt, compassos=nb,
             batidas=[round(float(b), 4) for b in bat], energia=[round(float(x), 1) for x in e], voz=None if voz is None else [round(float(x), 1) for x in voz],
             partes=[dict(letra=l, de=p, ate=q, inicio=round(float(ini[p]), 2), fim=round(float(fim[q - 1]), 2), energia=round(float(e[p:q].mean()), 1)) for l, (p, q) in zip(letra, trechos)],
             trechos=[dict(compasso=i, n=t, inicio=round(float(ini[i]), 2), energia=round(float(e[i:i + t].mean()), 1), repete=rep, voz=None if voz is None else round(float(voz[i:i + t].mean()), 1)) for _, i, t, rep in esc], estilos=estilos(bpm)[:5])
    json.dump(r, open('analise.json', 'w'), ensure_ascii=False, indent=1, default=lambda v: v.item())
    lin = int(np.ceil(dur / 60)); fig, ax = plt.subplots(lin, 1, figsize=(26, 4.2 * lin), squeeze=False); cor = plt.cm.tab10
    for q in range(lin):
        x = ax[q][0]; librosa.display.specshow(D, sr=SR, hop_length=HOP, x_axis='time', y_axis='mel', ax=x, cmap='magma'); x.set_xlim(q * 60, (q + 1) * 60); x.set_xlabel('')
        for i, p in enumerate(ini):
            if q * 60 <= p < (q + 1) * 60: x.axvline(p, color='w', lw=.5, alpha=.5); x.text(p + .05, 9000, str(i), color='w', fontsize=9)
        for l, (p, z) in zip(letra, trechos): x.axvspan(ini[p], fim[z - 1], ymin=0, ymax=.035, color=cor(ord(l) - 65)); (q * 60 <= ini[p] < (q + 1) * 60) and x.text(ini[p] + .1, 60, l, color='w', fontsize=16, weight='bold')
        for z, (_, i, t, _) in enumerate(esc): x.axvspan(ini[i], fim[i + t - 1], ymin=.94, ymax=1, color='cyan', alpha=.55)
    plt.tight_layout(); plt.savefig('analise.png', dpi=60)
    print(f"{dur:.0f} s · {bpm:.2f} BPM ({'grade fixa' if fixa else 'andamento humano, batida a batida'}) · {nome_tom} (ou {alt}) · {nb} compassos")
    if conf < .15: print('ATENÇÃO: não tenho certeza de onde começa o compasso. Confira na imagem se o 0 cai no tempo forte; se não, use --forte 1, 2 ou 3.')
    print('partes:', ' '.join(f"{p['letra']}[{p['de']}-{p['ate'] - 1}]{p['energia']:.0f}dB" for p in r['partes']))
    print('trechos fortes:'); [print(f"  compasso {t['compasso']} (+{t['n']}) aos {t['inicio']} s · energia {t['energia']} dB · repete {t['repete']}x" + ('' if t['voz'] is None else f" · voz {t['voz']} dB")) for t in r['trechos']]
    print('estilos que cabem:'); [print(f"  {s['estilo']} a {s['bpm']} BPM ({s['mudanca']:+} % na velocidade, {s['sensacao']}): {s['descricao']}") for s in r['estilos']]
if __name__ == '__main__': main()
