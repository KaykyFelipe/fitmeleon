"""Sons da festa da Sequência, compostos em código para o Fitmeleon. Nada é gravado nem copiado de outro app.

Rode na raiz do projeto, com Python 3, numpy e ffmpeg:  python3 ferramentas/sons/gerar.py
Os tempos, em ms, são os de SHOW em src/theme/motion.ts. Se a animação mudar, mude aqui e gere de novo.
"""
import os
import subprocess

import numpy as np

SR = 44100
OUT = 'assets/sounds'
rng = np.random.default_rng(7)
SHOW = dict(bait=900, lick=120, gulp=1140, crack=1500, blaze=2140, full=2320, settle=3180, short=2700, roll=3140, rolled=3880, ember=4220, touch=4680, leap=4820, land=5600)
NOTE = {n: 440 * 2 ** ((m - 69) / 12) for n, m in dict(C3=48, G3=55, C4=60, E4=64, G4=67, C5=72, D5=74, E5=76, G5=79, A5=81, C6=84, D6=86, E6=88, G6=91, C7=96, E7=100).items()}


def times(ms):
    return np.arange(int(SR * ms / 1000)) / SR


def mallet(f, ms=700, bright=1.0):
    """Madeira com sino: ataque curto e um brilho que some antes da nota."""
    t = times(ms)
    wave = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + 0.32 * bright * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 17)
    wave += 0.14 * bright * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 34)
    return wave * np.minimum(1, t / 0.002)


def bell(f, ms=1500):
    t = times(ms)
    parts = [(1, 1, 3.2), (2.0, 0.45, 4.5), (2.76, 0.25, 7), (5.4, 0.1, 13)]
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in parts) * np.minimum(1, t / 0.002)


def sweep(a, b, ms, curve=1.0):
    t = times(ms)
    k = np.linspace(0, 1, len(t)) ** curve
    return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** k) / SR) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.6


def air(a, b, ms, wide=0.9):
    """Sopro: chiado numa faixa que anda de `a` a `b` Hz."""
    n = len(times(ms))
    size, hop = 1024, 256
    out, weight = np.zeros(n + size), np.zeros(n + size)
    window = np.hanning(size)
    noise = rng.standard_normal(n + size)
    freqs = np.fft.rfftfreq(size, 1 / SR)
    for i in range(0, n, hop):
        middle = a * (b / a) ** (i / n)
        band = np.exp(-(np.log2(np.maximum(freqs, 1) / middle) / wide) ** 2)
        out[i:i + size] += np.fft.irfft(np.fft.rfft(noise[i:i + size] * window) * band) * window
        weight[i:i + size] += window ** 2
    out = out[:n] / np.maximum(weight[:n], 0.1)
    return out / np.abs(out).max()


def thump(ms=420, top=150, low=46):
    t = times(ms)
    return np.sin(2 * np.pi * (low * t + (top - low) / 24 * (1 - np.exp(-24 * t)))) * np.exp(-t * 9) * np.minimum(1, t / 0.002)


def snap(ms=26):
    t = times(ms)
    return rng.standard_normal(len(t)) * np.exp(-t * 260)


class Track:
    def __init__(self, ms):
        self.x = np.zeros((int(SR * ms / 1000), 2))

    def add(self, at, sound, gain, pan=0.0):
        i = int(SR * at / 1000)
        sound = sound[: max(0, len(self.x) - i)]
        self.x[i:i + len(sound), 0] += sound * gain * np.cos((pan + 1) * np.pi / 4) * 1.41
        self.x[i:i + len(sound), 1] += sound * gain * np.sin((pan + 1) * np.pi / 4) * 1.41

    def save(self, name, room=0.16, peak=0.8):
        n = int(SR * 0.7)
        t = np.arange(n) / SR
        wet = np.zeros_like(self.x)
        size = 1 << int(np.ceil(np.log2(len(self.x) + n)))
        for c in (0, 1):
            tail = rng.standard_normal(n) * np.exp(-t * 8) * np.minimum(1, t / 0.012)
            tail /= np.sqrt((tail ** 2).sum())
            wet[:, c] = np.fft.irfft(np.fft.rfft(self.x[:, c], size) * np.fft.rfft(tail, size), size)[: len(self.x)]
        x = np.tanh((self.x + room * wet) * 1.1)
        x *= peak / np.abs(x).max()
        end = int(SR * 0.12)
        x[-end:] *= np.linspace(1, 0, end)[:, None]
        os.makedirs(OUT, exist_ok=True)
        path = f'{OUT}/{name}.m4a'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path],
                       input=x.astype('<f4').tobytes(), check=True)
        print(path, f'{len(x) / SR:.2f} s', f'{os.path.getsize(path) / 1024:.0f} KB')


def lands(track, at):
    """A chama assenta: um baque macio e um acorde quente."""
    track.add(at, thump(top=120), 0.55)
    for n, g in (('C4', 0.2), ('G4', 0.17), ('E5', 0.13)):
        track.add(at, mallet(NOTE[n], 900, 0.5), g)


def rolls(track, base):
    """O número rola, freando, e para."""
    s = SHOW
    run = ('C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6')
    span = s['rolled'] - s['roll']
    for i, n in enumerate(run):
        k = i / len(run)
        track.add(s['roll'] - base + 90 + (span - 90) * k ** 1.25, mallet(NOTE[n], 240), 0.13 + k * 0.05, -0.25 + 0.5 * k)
    track.add(s['rolled'] - base, mallet(NOTE['G6'], 800), 0.26)
    track.add(s['rolled'] - base, mallet(NOTE['C6'], 800), 0.2)


def party():
    """Do começo até o número parar."""
    s = SHOW
    track = Track(4700)
    # a faísca chega voando: notinhas soltas, de um lado para o outro
    for i, n in enumerate(('E6', 'G6', 'D6', 'E6', 'C7', 'G6')):
        track.add(90 + i * 125, mallet(NOTE[n], 260), 0.13 + i * 0.012, 0.7 - i * 0.2)
    track.add(60, air(5200, 2600, 820), 0.035, 0.3)
    # a língua estala e ele engole
    track.add(s['bait'] - 10, sweep(320, 1500, 125), 0.3)
    track.add(s['bait'] + s['lick'], snap(), 0.22)
    track.add(s['gulp'], sweep(560, 130, 190), 0.5)
    track.add(s['gulp'] + 170, sweep(210, 330, 90), 0.22)
    # a pele racha, cada vez mais depressa, e a luz sobe
    for i, late in enumerate((0, 90, 190, 260, 350, 420, 470, 515, 555, 590)):
        track.add(s['crack'] + late, snap(18 + i), 0.24 + i * 0.022, (-1) ** i * 0.35)
        track.add(s['crack'] + late, mallet(1150 + i * 130, 90), 0.09, (-1) ** i * 0.35)
    rise = air(420, 5200, 640)
    track.add(s['crack'], rise * np.linspace(0, 1, len(rise)) ** 2, 0.36)
    up = sweep(170, 720, 640)
    track.add(s['crack'], up * np.linspace(0, 1, len(up)) ** 1.5, 0.13)
    # estoura
    track.add(s['blaze'], thump(700, 210, 42), 1.0)
    boom = air(3800, 260, 1000, 1.5)
    track.add(s['blaze'], boom * np.exp(-times(1000) * 3.4), 0.6)
    for n, pan in (('C4', 0), ('G4', -0.4), ('C5', 0.4), ('E5', 0)):
        track.add(s['blaze'] + 15, bell(NOTE[n], 1200), 0.13, pan)
    # o fogo se junta e assenta
    pull = air(500, 2600, s['settle'] - s['full'] - 60)
    track.add(s['full'] + 60, pull * np.linspace(0, 1, len(pull)) ** 2, 0.18)
    lands(track, s['settle'])
    rolls(track, 0)
    track.save('sequencia-festa')


def flame():
    """A versão curta: a chama nasce já no lugar."""
    base = SHOW['short']
    track = Track(2100)
    light = air(700, 3000, SHOW['settle'] - base)
    track.add(0, light * np.linspace(0.1, 1, len(light)), 0.32)
    for i, n in enumerate(('G4', 'C5', 'E5')):
        track.add(120 + i * 110, mallet(NOTE[n], 300), 0.16)
    lands(track, SHOW['settle'] - base)
    rolls(track, base)
    track.save('sequencia-chama', peak=0.62)


def day():
    """A brasa cai na barra, a ficha salta girando e bate: é aqui que mora a conquista."""
    s = SHOW
    touch, leap, hit = (s[k] - s['ember'] for k in ('touch', 'leap', 'land'))
    track = Track(hit + 2000)
    # a brasa voa e cai
    track.add(0, sweep(1900, 800, touch, 0.8), 0.08)
    # o buraco chia de quente
    hiss = air(5200, 7600, leap - touch + 120)
    track.add(touch, hiss * np.linspace(1, 0.2, len(hiss)), 0.16)
    track.add(touch, mallet(NOTE['C5'], 260), 0.22)
    # a ficha salta: um puxão para cima e o vento de cada meia volta, freando no alto
    track.add(leap, sweep(260, 1250, 260, 0.7), 0.3)
    track.add(leap, thump(200, 170, 90), 0.3)
    for i in range(6):
        k = 1 - (1 - (i + 0.5) / 6) ** (1 / 2.4)
        puff = air(1500 + i * 420, 2600 + i * 420, 70)
        track.add(leap + 550 * k, puff * np.hanning(len(puff)), 0.2 - i * 0.014, (-1) ** i * 0.3)
        track.add(leap + 550 * k, mallet(NOTE[('G5', 'A5', 'C6', 'D6', 'E6', 'G6')[i]], 180), 0.1)
    # e despenca
    track.add(hit - 190, sweep(1500, 420, 185), 0.14)
    # o baque, a faísca e três notas que sobem até a que fica, com o acorde aberto por baixo
    track.add(hit, thump(420, 230, 58), 0.95)
    track.add(hit, snap(40), 0.3)
    track.add(hit, air(5200, 1500, 260) * np.exp(-times(260) * 14), 0.2)
    for late, n, g in ((0, 'G5', 0.38), (90, 'C6', 0.4), (180, 'E6', 0.42), (320, 'G6', 0.48)):
        track.add(hit + late, mallet(NOTE[n], 900), g)
        track.add(hit + late, bell(NOTE[n], 1400), g * 0.28)
    for n, pan in (('C4', 0), ('G4', -0.5), ('E5', 0.5), ('C5', 0)):
        track.add(hit + 320, bell(NOTE[n], 1500), 0.14, pan)
    for i, n in enumerate(('C7', 'E7', 'G6', 'C7', 'E7')):
        track.add(hit + 430 + i * 72, mallet(NOTE[n], 380), 0.09 - i * 0.012, (-1) ** i * 0.7)
    track.save('sequencia-dia', room=0.2, peak=0.7)


party()
flame()
day()
