#!/usr/bin/env bash
# Instala as ferramentas de som em .venv, na pasta deste arquivo.
#   bash preparar.sh            trilha original e efeitos (rápido)
#   bash preparar.sh --remix    também análise, separação e busca de palavra cantada (cerca de 2 GB: PyTorch, Demucs e Whisper)
set -euo pipefail
cd "$(dirname "$0")"; command -v ffmpeg >/dev/null || { echo "falta instalar: ffmpeg"; exit 1; }
[ -x .venv/bin/python ] || python3 -m venv --system-site-packages .venv
# No Windows o Python do venv fica em Scripts/. Este atalho deixa .venv/bin/python valer em qualquer sistema, sempre em UTF-8.
if [ -f .venv/Scripts/python.exe ] && [ ! -f .venv/bin/python ]; then
  mkdir -p .venv/bin
  printf '%s\n' '#!/usr/bin/env bash' 'export PYTHONUTF8=1' 'exec "$(dirname "$0")/../Scripts/python.exe" "$@"' > .venv/bin/python
  chmod +x .venv/bin/python
fi
PIP=".venv/bin/python -m pip install -q --disable-pip-version-check"; $PIP numpy scipy matplotlib
if [ "${1:-}" = "--remix" ]; then $PIP librosa pedalboard; $PIP torch --index-url https://download.pytorch.org/whl/cpu; $PIP "demucs>=4.1"
  # palavras.py: só pacotes prontos (compilar o av leva muitos minutos) e tokenizers antes da 1.0, que mudou as funções
  $PIP --only-binary=:all: faster-whisper "tokenizers<0.23"; fi
echo "som pronto em $PWD/.venv"
