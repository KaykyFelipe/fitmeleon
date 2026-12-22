"""Estúdio de remix. Junta trechos da música da pessoa com bateria, baixo e efeitos novos, tudo na grade.

    from estudio import *
    sessao(dur=30, bpm=130)                          # andamento do remix
    m = Musica('musica.mp3')                         # usa analise.json e instrumentos/ da pasta atual
    toca(m.corta('voz', 24, 4), compasso=8)          # 4 compassos da voz, do 24 da original para o 8 do remix
    ritmo('funk', 8, 4, nivel=3); grave808([33, 29, 36, 31], 8)
    marca('queda', 8); fechar('trilha.wav')          # grava trilha.wav e mapa.json (o vídeo lê o mapa)

Som é sempre estéreo: vetor (2, amostras) a 48 kHz. Todo efeito recebe e devolve som, então dá para encadear.
Tempo: compasso(8) devolve segundos; compasso(8, 2) é a batida 2 (de 0 a 3) do compasso 8.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import stft, istft, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.io import wavfile
import som
from som import *   # instrumentos e efeitos sintetizados: kick, clap, hat, conga, marimba, bell, bass, pad, whoosh, click...

# ---------- sessão
def sessao(dur, bpm, semente=7):
    iniciar(dur=dur, bpm=bpm, semente=semente)
    for b in ('musica', 'bateria', 'graves', 'efeitos', 'eco'): setattr(S, b, np.zeros((2, S.N + SR * 4)))
    S.bpm = bpm; S.marcas = []; S.bumbos = []; S.cortes = []; S.vozpos = []
def compasso(c, batida=0): return (c * 4 + batida) * S.bt
def st(x): x = np.asarray(x, float); return np.stack([x, x]) if x.ndim == 1 else x
def dura(x): return x.shape[-1] / SR
def poe(x, t, vol=1.0, lado=0.0, em='efeitos', eco=0.0):
    """Põe um som no segundo t, num dos canais: musica, bateria, graves, efeitos."""
    x = st(x); i = int(round(t * SR))
    if i < 0: x = x[:, -i:]; i = 0
    b = getattr(S, em); n = min(x.shape[1], b.shape[1] - i)
    if n <= 0: return
    a = (lado + 1) * np.pi / 4; g = np.array([[np.cos(a)], [np.sin(a)]]) * 1.414 * vol; b[:, i:i + n] += x[:, :n] * g
    if eco: S.eco[:, i:i + n] += x[:, :n] * g * eco
def toca(x, compasso_=None, batida=0, vol=1.0, lado=0.0, em='musica', eco=0.0, **k):
    """Põe um trecho no compasso e na batida do remix."""
    c = k.get('compasso', compasso_); poe(x, compasso(c, batida), vol, lado, em, eco)
def marca(nome, c, batida=0, forca=1.0):
    """Avisa o vídeo de um momento importante (queda, pancada, silêncio). Vai para mapa.json."""
    S.marcas.append(dict(nome=nome, t=round(compasso(c, batida), 4), forca=forca))

# ---------- a música da pessoa
class Musica:
    def __init__(s, arquivo, analise='analise.json', partes='instrumentos'):
        s.a = json.load(open(analise)); s.b = np.array(s.a['batidas']); s.arq = arquivo; s.dir = partes; s.x = {}
    def parte(s, nome):
        """'voz', 'bateria', 'baixo', 'resto', 'tudo', ou soma: 'resto+baixo'."""
        if '+' in nome: p = [s.parte(q) for q in nome.split('+')]; n = min(q.shape[1] for q in p); return sum(q[:, :n] for q in p)
        if nome not in s.x:
            f = s.arq if nome == 'tudo' else f'{s.dir}/{nome}.wav'
            if not os.path.exists(f): sys.exit(f'falta {f}: rode separar.py')
            r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); s.x[nome] = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.astype(float)
        return s.x[nome]
    def corta(s, parte, compasso, n=1, tom=0, batida=0, batidas=None, fator=1, corpo=True):
        """Recorta n compassos (ou `batidas` batidas) da original e encaixa cada batida na grade do remix.
        tom: semitons. fator 2: uma batida da original ocupa duas do remix. corpo: mantém o timbre da voz ao mudar o tom."""
        import pedalboard
        x = s.parte(parte); i = compasso * 4 + batida; k = batidas or n * 4
        if i + k >= len(s.b): p = np.median(np.diff(s.b)); b = np.r_[s.b, s.b[-1] + p * np.arange(1, i + k - len(s.b) + 2)]
        else: b = s.b
        t = b[i:i + k + 1]; folga = .06; a, z = int((t[0] - folga) * SR), int((t[-1] + folga) * SR); y = np.zeros((2, z - a)); p0 = max(0, a); q = x[:, p0:min(z, x.shape[1])]; y[:, p0 - a:p0 - a + q.shape[1]] = q
        alvo = S.bt * fator; f = np.empty(y.shape[1]); bordas = np.r_[0, ((t[1:-1] - t[0] + folga) * SR).astype(int), y.shape[1]]
        for j, (u, v) in enumerate(zip(bordas, bordas[1:])): f[u:v] = (t[j + 1] - t[j]) / alvo
        fixo = np.ptp(f) < .004 * f[0]
        estica = lambda y, f, tom: pedalboard.time_stretch(y.astype(np.float32), SR, f, pitch_shift_in_semitones=float(tom), preserve_formants=corpo, transient_mode='crisp').astype(float)
        if abs(f.mean() - 1) < 2e-4 and fixo and not tom: w = y; g = folga
        else:
            # o esticador arredonda o fator e a diferença se acumula: mede com cliques e corrige
            c = np.zeros((2, y.shape[1])); q = np.linspace(.03, y.shape[1] / SR - .06, 9); [c[:, int(u * SR):int(u * SR) + 96].__iadd__(np.hanning(96)) for u in q]; F = np.cumsum(1 / f) / SR; e = []
            F_ = float(f.mean()) if fixo else f; o = np.abs(estica(c, F_, tom)).max(0)
            for u in q: x0 = F[int(u * SR) + 48]; a_ = max(0, int((x0 - .05) * SR)); e.append(((a_ + int(np.argmax(o[a_:a_ + int(.1 * SR)]))) / SR, x0))
            (r1, r0) = np.polyfit([v for _, v in e], [v for v, _ in e], 1); w = estica(y, F_, tom); n = int(w.shape[1] / r1); w = _le(w, np.arange(n) * r1 + r0 * SR) if abs(r1 - 1) < .02 else w; g = F[int(folga * SR)]
        m0 = int(k * alvo * SR); i0 = int(g * SR); r = np.zeros((2, m0)); w = w[:, i0:i0 + m0]; r[:, :w.shape[1]] = w; c = int(.004 * SR); r[:, :c] *= np.linspace(0, 1, c); r[:, -c:] *= np.linspace(1, 0, c); return r

# ---------- efeitos sobre um trecho (som entra, som sai)
def ganho(x, db): return st(x) * 10 ** (db / 20)
def nivela(x, db=-16):
    """Deixa o trecho num volume médio conhecido, contando só onde há som."""
    x = st(x); r = np.abs(x).max(0); a = x[:, r > r.max() * .02]; return x * 10 ** (db / 20) / (np.sqrt((a ** 2).mean()) + 1e-9)
def filtro(x, de, ate=None, tipo='grave', curva=1.0, ordem=4):
    """tipo 'grave' deixa passar abaixo do corte (abafa); 'agudo' deixa passar acima. O corte desliza de `de` até `ate` (Hz)."""
    x = st(x); ate = ate or de; f, t, Z = stft(x, SR, nperseg=2048, noverlap=1536); p = np.linspace(0, 1, Z.shape[2]) ** curva; c = de * (ate / de) ** p; r = np.maximum(f, 1)[:, None] / c[None]
    if tipo == 'agudo': r = 1 / r
    return istft(Z * (1 / np.sqrt(1 + r ** (2 * ordem))), SR, nperseg=2048, noverlap=1536)[1][:, :x.shape[1]]
def radio(x): return np.tanh(filtro(filtro(x, 3200), 450, tipo='agudo') * 2.2) * .7
def _le(x, pos): n = np.arange(x.shape[1]); return np.stack([np.interp(pos, n, c, right=0) for c in x])
def fita(x, d=.7, forca=1.6):
    """Toca-discos parando: os últimos d segundos perdem velocidade até zerar."""
    x = st(x); n = int(d * SR); i = x.shape[1] - n; v = (1 - np.arange(n) / n) ** forca; y = _le(x[:, i:], np.cumsum(v)); return np.hstack([x[:, :i], y * np.minimum(1, v * 6)])
def fita_liga(x, d=.4): x = st(x); n = int(d * SR); v = (np.arange(n) / n) ** .8; c = np.cumsum(v); return np.hstack([_le(x[:, :n], c), x[:, int(c[-1]):]])[:, :x.shape[1]]
def gagueira(x, fatias=(1, 1, .5, .5, .25, .25, .25, .25)):
    """Repete o começo do trecho em pedaços de tamanho dado em batidas. Somando 4, dura um compasso."""
    x = st(x); o = []; c = int(.003 * SR)
    for f in fatias: p = x[:, :int(f * S.bt * SR)].copy(); p[:, -c:] *= np.linspace(1, 0, c); o.append(p)
    return np.hstack(o)
def ao_contrario(x): return st(x)[:, ::-1]
def picota(x, padrao='x.x.x.xx', passo=.25):
    """Liga e desliga o som no desenho: x toca, ponto cala. Cada casa vale `passo` batida."""
    x = st(x); n = int(passo * S.bt * SR); g = np.concatenate([np.full(n, c == 'x', float) for c in padrao]); g = np.tile(g, x.shape[1] // len(g) + 1)[:x.shape[1]]; return x * uniform_filter1d(g, int(.006 * SR))
def sala(x, d=1.6, quanto=.3, corte=5000):
    x = st(x); t = tt(d); r = np.random.default_rng(3); ir = np.stack([flt(r.normal(size=len(t)), 'band', [250, corte]) * np.exp(-t * 6.9 / d) for _ in (0, 1)]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); w = np.stack([fftconvolve(c, i) for c, i in zip(x, ir)]); return np.hstack([x, np.zeros((2, w.shape[1] - x.shape[1]))]) * (1 - quanto * .4) + w * quanto
def eco(x, batidas=.75, vezes=4, cai=.55, corte=3500):
    x = st(x); n = int(batidas * S.bt * SR); y = np.hstack([x, np.zeros((2, n * vezes))]); r = x
    for i in range(1, vezes + 1): r = filtro(r, corte)[::-1] * cai; y[:, n * i:n * i + r.shape[1]] += r
    return y
def suga(x, d=1.0):
    """Reverberação ao contrário que puxa para dentro do trecho. Ponha d segundos ANTES da entrada dele."""
    c = sala(st(x)[:, :int(.25 * SR)][:, ::-1], d * 1.6, 1.0)[:, :int(d * SR)][:, ::-1]; return c * np.linspace(0, 1, c.shape[1]) ** 1.5 * .8
def largo(x, q=1.5): x = st(x); m0, l = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2 * q; return np.stack([m0 + l, m0 - l])
def sujo(x, q=2.0): return np.tanh(st(x) * q) / np.tanh(q)
def some(x, entra=0.0, sai=0.0):
    x = st(x).copy(); a, z = int(entra * SR), int(sai * SR)
    if a: x[:, :a] *= np.linspace(0, 1, a)
    if z: x[:, -z:] *= np.linspace(1, 0, z)
    return x

# ---------- bateria, baixo e efeitos novos
def caixa(v=1): t = tt(.22); return (np.sin(2 * np.pi * np.cumsum(185 + 90 * np.exp(-t * 60)) / SR) * np.exp(-t * 24) * .7 + flt(noise(.22), 'band', [1400, 9000]) * np.exp(-t * 19) * .75) * v
def prato(d=2.2): t = tt(d); return flt(noise(d), 'high', 3800) * np.exp(-t * 2.6) * .5 * np.minimum(1, t * 800)
def aberto(): t = tt(.22); return flt(noise(.22), 'high', 7000) * np.exp(-t * 11) * .4
def b808(n, d, desliza=None):
    """Baixo 808: grave longo que aparece até em caixinha de celular."""
    t = tt(d); f = np.full(len(t), m(n)); 
    if desliza: k = int(len(t) * .6); f[k:] = m(n) * (m(desliza) / m(n)) ** np.linspace(0, 1, len(t) - k)
    f = f * (1 + 1.2 * np.exp(-t * 45)); y = np.sin(2 * np.pi * np.cumsum(f) / SR); return (np.tanh(y * 2.6) * .55 + y * .5) * np.minimum(1, t * 400) * np.minimum(1, (d - t) * 60) * np.exp(-t * .9)
def tom_funk(f0=150): t = tt(.17); return np.tanh(np.sin(2 * np.pi * np.cumsum(f0 * (1 + .9 * np.exp(-t * 38))) / SR) * 2) * np.exp(-t * 15) * .8
def coracao(): x = flt(np.sin(2 * np.pi * np.cumsum(52 + 45 * np.exp(-tt(.2) * 30)) / SR) * np.exp(-tt(.2) * 16), 'low', 300); y = np.zeros(int(.5 * SR)); y[:len(x)] += x; i = int(.19 * SR); y[i:i + len(x)] += x * .7; return y * 1.4
def bipe(d=.1, f=980): t = tt(d); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t * 400) * np.minimum(1, (d - t) * 200) * .4
def tecla(): t = tt(.05); return (flt(noise(.05), 'band', [1500, 7000]) * np.exp(-t * 160) + np.sin(2 * np.pi * rng.uniform(380, 520) * t) * np.exp(-t * 110) * .5) * rng.uniform(.5, .8)
def supersaw(ns, d, corte=5000): 
    t = tt(d); L, R = [sum(saw(m(n) * (1 + c), d, i * 1.3 + c * 700) for i, n in enumerate(ns) for c in cs) for cs in ((-.009, -.003, .005), (.009, .003, -.005))]; e = np.minimum(1, t * 200) * np.minimum(1, (d - t) * 40); return np.stack([flt(L, 'low', corte), flt(R, 'low', corte)]) * e / len(ns) * .5
def desce(d=1.2): return sweep(d, 6000, 180, .8, .06)
def _bat(x, t, v, lado=0): poe(x, t, v, lado, 'bateria')
def bumbo(t, v=1.0): S.bumbos.append((t, v)); _bat(kick(), t, .95 * v)
DESENHOS = {  # 16 casas por compasso: b bumbo, c caixa, p palma, h chimbal, o aberto, f tom de funk (F grave), g conga aguda, G conga grave
    'house': dict(b='x...x...x...x...', p='....x.......x...', o='..x...x...x...x.', h='x.xxx.xxx.xxx.xx', G='......x.......x.', g='...x.......x..x.'),
    'big room': dict(b='x...x...x...x...', p='....x.......x...', o='..x...x...x...x.'),
    'funk': dict(b='x..x..x.....x...', c='...x..x....x..x.', F='x..x..x...x.x...', f='....x..x.x.x..xx', h='x.x.x.x.x.x.x.x.', p='....x.......x...'),
    'funk 150': dict(b='x..x..x...x..x..', c='...x..x....x..x.', p='....x.......x...', F='x..x..x..x..x.x.', f='..x..x.x..x..xxx', h='x.x.x.x.x.x.x.x.', g='.x..x..x.x..x...'),
    'pista': dict(b='x...x...x...x...', p='....x.......x...', o='..x...x...x...x.', h='x.xxx.xxx.xxx.xx'),
    'trap': dict(b='x......x..x.....', c='........x.......', p='........x.......', h='xxxxxxxxxxxxxxxx', o='..............x.'),
    'hip hop': dict(b='x.....x.x.......', c='....x.......x...', h='x.x.x.x.x.x.x.xx', o='.......x........'),
    'drum and bass': dict(b='x.........x.....', c='....x.......x...', h='x.x.x.x.x.x.x.x.', g='.......x.x......', o='..............x.'),
    'reggaeton': dict(b='x...x...x...x...', c='...x..x....x..x.', h='x.x.x.x.x.x.x.x.', G='..x.......x.....'),
    'samba-reggae': dict(b='x.....x...x.....', F='x..x..x...x.x...', c='..x..x..x..xx.x.', g='x.xx.xx.x.xx.xx.', h='x.x.x.x.x.x.x.x.'),
    'rock eletrônico': dict(b='x..x..x.x..x..x.', c='....x.......x...', p='....x.......x...', h='x.x.x.x.x.x.x.x.', o='..............x.')}
PESO = dict(c=1.05, p=.95, h=.5, o=.75, f=.5, F=.6, g=.45, G=.5); LADO = dict(h=.25, o=-.25, f=.3, g=.4, G=-.4)
def ritmo(estilo, c, n=1, nivel=3, vol=1.0, sem=''):
    """Bateria por n compassos. nivel 1: só bumbo; 2: com caixa e palma; 3: completa. sem='b' tira o bumbo."""
    d = dict(DESENHOS[estilo]); som_ = dict(c=caixa, p=clap, h=hat, o=aberto, f=lambda: tom_funk(240), F=lambda: tom_funk(120), g=lambda: conga(64), G=lambda: conga(57)); q = S.bt / 4
    for k in range(n):
        for l, s in d.items():
            if l in sem or (nivel < 2 and l != 'b') or (nivel < 3 and l not in 'bcp'): continue
            for i, x in enumerate(s):
                if x != 'x': continue
                t = compasso(c + k) + i * q
                if l == 'b': bumbo(t, vol * (1 if i % 4 == 0 else .85))
                else: _bat(som_[l](), t, PESO[l] * vol * (1 if i % 4 == 0 or l not in 'hfg' else .72), LADO.get(l, 0))
def grave808(notas, c, desenho='x..x..x...x.....', vol=.5, cada=1):
    """Baixo 808 seguindo as notas do baixo (MIDI, uma por compasso)."""
    q = S.bt / 4
    for k, n in enumerate(notas):
        if n is None: continue
        i = [j for j, x in enumerate(desenho) if x == 'x']
        for a, z in zip(i, i[1:] + [16]): poe(b808(n, min((z - a) * q * .96, 1.2)), compasso(c + k * cada) + a * q, vol, 0, 'graves')
def rufo(c, n=1, vol=.5):
    """Caixa que acelera e cresce por n compassos, até a queda."""
    t, fim = compasso(c), compasso(c + n); T = fim - t; x = 0.0
    while x < T - 1e-6: p = x / T; _bat(caixa(), t + x, vol * (.25 + .75 * p ** 1.3)); x += S.bt * (1 if p < .5 else .5 if p < .75 else .25)
def corte(c, batida=3, dura_=1, resto=()):
    """Silêncio de verdade: cala tudo a partir da batida, menos o que for posto em 'efeitos'. É o que faz a queda bater."""
    S.cortes.append((compasso(c, batida), compasso(c, batida) + dura_ * S.bt))
def queda(c, vol=1.0, nome='queda'):
    """Entrada forte: pancada grave, prato e marca para o vídeo."""
    t = compasso(c); poe(impact(), t, .8 * vol, em='efeitos'); poe(largo(np.stack([prato(), prato()])), t, .5 * vol); poe(b808(28, .9), t, .5 * vol); marca(nome, c)
def subida(c, n=2, vol=.5):
    """Ruído que cresce por n compassos e acaba na queda."""
    d = compasso(n); poe(riser(d), compasso(c), vol, eco=.2)

# ---------- fechamento
# Quanto cada faixa pesa em relação ao total (dB), medido em remixes de propaganda bem mixados. É o alvo do equilíbrio.
FAIXAS = [(30, 60), (60, 150), (150, 600), (600, 3000), (3000, 14000)]; PERFIS = {'clube': (-4.0, -6.7, -7.0, -7.3, -12.5), 'leve': (-8.5, -6.2, -5.8, -5.0, -12.5)}
def equilibrio(x):
    p = np.mean([np.abs(np.fft.rfft(x[:, i:i + 8192] * np.hanning(8192))) ** 2 for i in range(0, x.shape[1] - 8192, 8192)], axis=(0, 1)); f = np.fft.rfftfreq(8192, 1 / SR); return [10 * np.log10(p[(f >= a) & (f < z)].sum() / p.sum() + 1e-9) for a, z in FAIXAS]
def equilibra(x, perfil='clube', max_=5.0):
    """Puxa cada faixa para perto do perfil, no máximo max_ dB, só pelo que toca nos trechos fortes."""
    e = _env(x, 4); forte = x[:, e > .5 * np.percentile(e, 95)]; a = equilibrio(forte); d = np.array(PERFIS[perfil]) - a; d = np.clip((d - d[2:4].mean() * .5) * .85, -max_, max_); f, _, Z = stft(x, SR, nperseg=2048, noverlap=1536)
    c = np.log2([np.sqrt(a_ * z) for a_, z in FAIXAS]); g = np.interp(np.log2(np.maximum(f, 20)), c, d); return istft(Z * 10 ** (g / 20)[:, None], SR, nperseg=2048, noverlap=1536)[1][:, :x.shape[1]], d
def _env(x, corte_=30):
    k = int(SR / corte_); return np.sqrt(np.maximum(uniform_filter1d((x ** 2).mean(0) if x.ndim > 1 else x ** 2, k), 0))
def limita(x, teto=.891, d=.004, solta=.08):
    """Limitador com antecipação: segura os picos sem estalar."""
    n = int(d * SR); p = maximum_filter1d(np.abs(x).max(0), 2 * n + 1); g = np.minimum(1, teto / np.maximum(p, 1e-9)); w = int(solta * SR); h_ = -maximum_filter1d(-g, w); return x * np.minimum(uniform_filter1d(h_, n), g)
def cola(x, limiar=-16, razao=2.2, ataque=.012, solta=.16):
    e = 20 * np.log10(np.maximum(uniform_filter1d(np.abs(x).max(0), int(ataque * SR)), 1e-5)); e = uniform_filter1d(e, int(solta * SR)); return x * 10 ** (-np.maximum(0, e - limiar) * (1 - 1 / razao) / 20)
def volume(x):
    """LUFS integrado, medido pelo ffmpeg."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=x.T.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(r.split('I:')[-1].split('LUFS')[0])
def fechar(saida='trilha.wav', alvo=-13.0, bombeia=.62, vol=None, fade=.3, mapa='mapa.json', perfil='clube'):
    """Mistura, segura os picos, acerta o volume e grava. vol: dict com ganho por canal, ex. dict(musica=.8).
    bombeia: quanto a música abaixa a cada bumbo (0 a 1). perfil: 'clube', 'leve' ou None (sem correção de equilíbrio)."""
    v = dict(musica=1.0, bateria=.85, graves=.8, efeitos=.75, eco=1.0); v.update(vol or {}); N = S.musica.shape[1]
    for a, b in (('mus', 'musica'), ('bassb', 'graves'), ('drums', 'bateria'), ('fx', 'efeitos'), ('wet', 'eco')): getattr(S, b)[:] += getattr(S, a).b * .8  # o que veio das funções de som.py
    S.bumbos += S.kicks; duck = np.ones(N)
    for t, f in S.bumbos:
        i = int(t * SR); n = min(int(.24 * SR), N - i)
        if n > 0: duck[i:i + n] = np.minimum(duck[i:i + n], 1 - bombeia * f * np.exp(-np.arange(n) / SR * 16))
    gate = np.ones(N)
    for a, z in S.cortes: gate[int(a * SR):int(z * SR)] = 0
    gate = uniform_filter1d(gate, int(.012 * SR)); rev = sala(S.eco, 1.8, 1.0)[:, :N] - S.eco * .6 if np.abs(S.eco).max() > 0 else S.eco
    # o grave da música sai da frente do baixo novo só onde ele toca
    tem = uniform_filter1d((_env(S.graves) > .01).astype(float), int(.05 * SR)); mus = S.musica; alto = np.stack([flt(c, 'high', 130) for c in mus]); mus = mus * (1 - tem) + alto * tem
    mix = ((mus * v['musica'] + S.graves * v['graves']) * duck + S.bateria * v['bateria']) * gate + (S.efeitos * v['efeitos'] + rev * .35 * v['eco'])
    mix = np.stack([flt(c, 'high', 30) for c in mix])[:, :S.N]; aj = None
    if perfil: mix, aj = equilibra(mix, perfil)
    g = np.sqrt((mix ** 2).mean()) + 1e-9; mix = cola(mix * (.14 / g)); f = int(fade * SR); mix[:, -f:] *= np.linspace(1, 0, f) ** 1.4
    for _ in range(4): mix = limita(np.tanh(mix * 10 ** ((alvo - volume(mix)) / 20) * .92) / .92)
    mix = mix[:, :S.N]; wavfile.write(saida, SR, (np.clip(mix, -1, 1).T * 32767).astype(np.int16)); fz = lambda a, b: np.stack([flt(c, 'band', [a, b]) for c in mix]); q = lambda x: round(float(10 * np.log10((x ** 2).mean() + 1e-12)), 1)
    # mapa para o vídeo: energia por faixa em cada quadro de 1/60 s, batidas e marcas
    fps = 60; nq = int(S.dur * fps); k = SR // fps; quad = lambda x: np.array([np.sqrt((x[:, i * k:(i + 1) * k] ** 2).mean()) for i in range(nq)]); nor = lambda e: np.round(np.clip(e / (np.percentile(e, 97) + 1e-9), 0, 1.2), 3).tolist(); faixas = dict(grave=(30, 140), medio=(300, 2500), agudo=(4000, 14000)); E = {n: quad(fz(*f)) for n, f in faixas.items()}
    json.dump(dict(bpm=S.bpm, duracao=S.dur, fps=fps, marcas=sorted(S.marcas, key=lambda m_: m_['t']), bumbos=sorted({round(t, 4) for t, _ in S.bumbos if t < S.dur}), silencios=[[round(a, 4), round(z, 4)] for a, z in S.cortes], energia={n: nor(e) for n, e in E.items()}), open(mapa, 'w'))
    pico = 20 * np.log10(np.abs(mix).max()); print(f"{saida}: {S.dur} s · {S.bpm} BPM · {volume(mix):.1f} LUFS · pico {pico:.1f} dB | graves {q(fz(30, 150))} · médios-graves {q(fz(150, 600))} · médios {q(fz(600, 3000))} · agudos {q(fz(3000, 14000))} dB")
    print('equilíbrio por faixa (alvo):', ' · '.join(f'{a}-{z} Hz {v:.0f} ({t:.0f})' for (a, z), v, t in zip(FAIXAS, equilibrio(mix), PERFIS[perfil or 'clube'])) + ('' if aj is None else '  | correção dB: ' + ' '.join(f'{v:+.1f}' for v in aj)))
    print('volume por compasso:', ' '.join(f"{i}:{q(mix[:, int(compasso(i) * SR):int(compasso(i + 1) * SR)]):.0f}" for i in range(int(S.dur / compasso(1) + .01)))); print('marcas:', ' · '.join(f"{m_['nome']} {m_['t']:.2f}s" for m_ in sorted(S.marcas, key=lambda m_: m_['t'])) or 'nenhuma')
    ks = sorted(t for t, _ in S.bumbos); dup = sorted({round(b, 2) for a, b in zip(ks, ks[1:]) if b - a < .02}); dup and print('ATENÇÃO: bumbo dobrado em', dup[:8], '(dois ritmos no mesmo compasso?)')
