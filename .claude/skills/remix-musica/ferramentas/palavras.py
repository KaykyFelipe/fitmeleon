"""Acha o instante em que uma palavra é cantada, para o texto da tela acender junto com a voz.
  python palavras.py physical                   procura a palavra (ou o começo dela) na voz separada
  python palavras.py corpo suor --idioma pt     mais de uma, em português
  python palavras.py physical --compassos 36-55 só nesse trecho (mais rápido)
Uma música de 4 minutos leva pouco mais de 1 minuto. Precisa de analise.json e instrumentos/voz.wav. Grava palavras.json com os tempos do que você pediu e o começo de cada frase cantada.
Não grava nem mostra a letra da música: ela é obra protegida, e para sincronizar bastam os tempos."""
import argparse, json, os, subprocess, sys, unicodedata
import numpy as np
SR = 16000
simples = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if c.isalnum())
def trecho(arq, de, ate):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(de), '-t', str(ate - de), '-i', arq, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32)
def janelas(b, voz, de, ate, tam=12, limite=-34):
    """Janelas de 12 compassos que se sobrepõem pela metade: cada palavra é ouvida duas vezes, em contextos diferentes. Pula onde não há voz."""
    n = min(ate, (len(b) - 1) // 4); canta = []
    for i in range(de, n): x = trecho(voz, b[i * 4], b[i * 4 + 4]); canta.append(len(x) and 10 * np.log10((x ** 2).mean() + 1e-9) >= limite)
    out = [(i, min(i + tam, n)) for i in range(de, max(de + 1, n - tam // 2), tam // 2)]; return [(i, j) for i, j in out if any(canta[i - de:j - de])]
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('palavras', nargs='+'); p.add_argument('--idioma', default='en'); p.add_argument('--compassos', help='36-55'); p.add_argument('--modelo', default='small'); p.add_argument('--voz', default='instrumentos/voz.wav'); a = p.parse_args()
    for f, q in ((a.voz, 'rode separar.py'), ('analise.json', 'rode analisar.py')):
        if not os.path.exists(f): sys.exit(f'falta {f}: {q}')
    try: from faster_whisper import WhisperModel
    except ImportError: sys.exit('falta o reconhecimento de voz: rode bash preparar.sh --remix')
    b = json.load(open('analise.json'))['batidas']; q = float(np.median(np.diff(b))); de, ate = (int(v) for v in a.compassos.split('-')) if a.compassos else (0, len(b) // 4)
    m = WhisperModel(a.modelo + ('.en' if a.idioma == 'en' and '.' not in a.modelo and 'large' not in a.modelo else ''), device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4); alvo = [simples(w) for w in a.palavras]; bruto, frases = [], []
    def onde(t): i = max(0, int(np.searchsorted(b, t, side='right')) - 1); return i // 4, round(i % 4 + (t - b[i]) / q, 2)
    for d, z in janelas(b, a.voz, de, ate):
        ini, fim = b[d * 4], b[min(z * 4, len(b) - 1)]
        for s in m.transcribe(trecho(a.voz, ini, fim), language=a.idioma, word_timestamps=True, beam_size=5, condition_on_previous_text=False, hotwords=' '.join(a.palavras))[0]:
            if s.words: frases.append(s.words[0].start + ini)
            for w in s.words or []:
                k = simples(w.word); i = next((i for i, x in enumerate(alvo) if x and k.startswith(x)), None)
                if i is not None and w.end - w.start > .06: bruto.append((w.start + ini, i, (w.end - w.start) / q, w.probability))
    achou = []
    for t, i, dura, c in sorted(bruto):   # a mesma palavra ouvida em duas janelas conta uma vez; fica o tempo da mais certa
        v = achou[-1] if achou and achou[-1]['palavra'] == a.palavras[i] and abs(achou[-1]['t'] - t) < q else None
        if v is None: v = dict(palavra=a.palavras[i], certeza=-1, vezes=0); achou.append(v)
        v['vezes'] += 1
        if c > v['certeza']: k, bt = onde(t); v.update(compasso=k, batida=bt, t=round(t, 3), dura=round(dura, 2), certeza=round(c, 2))
    fr = []; [fr.append(t) for t in sorted(frases) if not fr or t - fr[-1] > q]; frases = [dict(zip(('compasso', 'batida'), onde(t)), t=round(t, 3)) for t in fr]
    json.dump(dict(palavras=achou, frases=frases), open('palavras.json', 'w'), ensure_ascii=False, indent=1)
    for x in achou: print(f"{x['palavra']}: compasso {x['compasso']}, batida {x['batida']} · {x['t']:.2f} s · dura {x['dura']} batidas · certeza {x['certeza']:.0%}{'' if x['vezes'] > 1 else ', ouvida uma vez só: confira'}")
    print(f"{len(achou)} vezes, {len(frases)} frases cantadas em palavras.json" if achou else 'não achei: tente só o começo da palavra, --idioma, ou --compassos num trecho em que ela aparece')
    if achou: print('no remix: toca(m.corta("voz", C, n), X) põe a palavra em compasso X + (compasso - C), na mesma batida')
