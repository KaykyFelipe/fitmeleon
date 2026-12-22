"""Separa a música em voz, bateria, baixo e resto (guitarra, teclado, metais) com o Demucs, aqui na máquina.

    python separar.py musica.mp3                 # instrumentos/voz.wav, bateria.wav, baixo.wav, resto.wav
    python separar.py musica.mp3 --de 40 --ate 95   # só um trecho (o resto fica em silêncio, os tempos não mudam)

Leva cerca de 1,2 vez a duração da música com 4 núcleos: rode em segundo plano.
"""
import os, subprocess, sys
import numpy as np, torch
from scipy.io import wavfile
SR = 44100; NOMES = {'vocals': 'voz', 'drums': 'bateria', 'bass': 'baixo', 'other': 'resto'}
def main():
    a = sys.argv; arq = a[1]; op = lambda n, d: float(a[a.index(n) + 1]) if n in a else d
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    if r.returncode: sys.exit('não consegui ler ' + arq)
    x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).T.copy(); de, ate = int(op('--de', 0) * SR), int(min(op('--ate', 1e9) * SR, x.shape[1]))
    try:
        from demucs.api import Separator
        s = Separator(model='htdemucs', progress=True)
    except Exception as e: sys.exit(f'Não consegui abrir o Demucs ({e}). Precisa da internet na primeira vez, para baixar o modelo (81 MB, de huggingface.co ou dl.fbaipublicfiles.com). Sem ele, use só a música inteira: Musica(arq) funciona com a parte "tudo".')
    _, partes = s.separate_tensor(torch.from_numpy(x[:, de:ate]), SR); os.makedirs('instrumentos', exist_ok=True); soma = 0
    for k, v in partes.items():
        y = np.zeros_like(x); y[:, de:ate] = v.numpy()[:, :ate - de]; soma = soma + y; wavfile.write(f'instrumentos/{NOMES[k]}.wav', SR, y.T.astype(np.float32))
        print(f"{NOMES[k]}: {10 * np.log10((y[:, de:ate] ** 2).mean() + 1e-12):.1f} dB")
    err = 10 * np.log10(((soma - x)[:, de:ate] ** 2).mean() / ((x[:, de:ate] ** 2).mean() + 1e-12) + 1e-12); print(f'soma das partes contra a original: {err:.0f} dB de diferença (quanto menor, melhor; até -20 está bom)')
if __name__ == '__main__': main()
