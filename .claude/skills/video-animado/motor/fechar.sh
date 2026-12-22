#!/usr/bin/env bash
# Junta as partes com a trilha, ajusta o volume e confere o arquivo final.
#   bash fechar.sh nome-do-video [partes|rascunho]
set -euo pipefail
cd "$(dirname "$0")"; NOME="${1:?uso: bash fechar.sh nome-do-video [partes|rascunho]}"; DIR="${2:-partes}"; SAIDA="$NOME.mp4"
ler() { python3 -c "import json;print(json.load(open('$DIR/info.json'))['$1'])"; }
DUR=$(ler duracao); FPS=$(ler fps); L=$(ler largura); A=$(ler altura)
# pwd -W dá o caminho do Windows (D:/...), que o ffmpeg entende; nos outros sistemas vale o pwd comum
RAIZ=$(pwd -W 2>/dev/null || pwd); LISTA=$(mktemp); for f in "$DIR"/p*.mp4; do echo "file '$RAIZ/$f'"; done > "$LISTA"
if [ -f trilha.wav ]; then
  I=$(ffmpeg -hide_banner -nostats -i trilha.wav -af ebur128=framelog=quiet -f null - 2>&1 | awk '/ I:/{print $2}'); G=$(python3 -c "print(round(-14-($I),2))")
  ffmpeg -y -v error -f concat -safe 0 -i "$LISTA" -i trilha.wav -map 0:v -map 1:a -c:v copy -af "volume=${G}dB,alimiter=limit=0.84:level=false" -c:a aac -b:a 256k -ar 48000 -t "$DUR" -movflags +faststart "$SAIDA"
else echo "AVISO: sem trilha.wav, o vídeo sai mudo"; ffmpeg -y -v error -f concat -safe 0 -i "$LISTA" -c copy -movflags +faststart "$SAIDA"; fi
rm -f "$LISTA"; OK=1; ver() { if [ "$2" = 1 ]; then echo "ok     $1"; else echo "FALHA  $1"; OK=0; fi; }
Q=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$SAIDA"); T=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$SAIDA")
ver "quadros: $Q (esperado $(python3 -c "print(round($DUR*$FPS))"))" "$(python3 -c "print(int($Q==round($DUR*$FPS)))")"
ver "tamanho: $T (esperado $(python3 -c "print(f'{int($L)},{int($A)}')"))" "$(python3 -c "print(int('$T'==f'{int($L)},{int($A)}'))")"
if [ -f trilha.wav ]; then R=$(ffmpeg -hide_banner -nostats -i "$SAIDA" -af ebur128=peak=true:framelog=quiet -f null - 2>&1); V=$(echo "$R" | awk '/ I:/{print $2}'); P=$(echo "$R" | awk '/Peak:/{print $2}')
  ver "volume: $V LUFS (alvo -14, tolerância 1)" "$(python3 -c "print(int(abs($V+14)<=1))")"; ver "pico: $P dBFS (máximo -1)" "$(python3 -c "print(int($P<=-1))")"; fi
PARADO=$(ffmpeg -hide_banner -nostats -i "$SAIDA" -vf "blackdetect=d=0.6:pix_th=0.02,freezedetect=n=0.0003:d=1.0" -an -f null - 2>&1 | grep -oE "black_start:[0-9.]+ black_end:[0-9.]+|freeze_start: [0-9.]+|freeze_duration: [0-9.]+" || true)
[ -z "$PARADO" ] && echo "ok     nenhum trecho preto ou congelado" || { echo "OLHAR  trechos pretos ou parados (podem ser de propósito):"; echo "$PARADO" | sed 's/^/       /'; }
N=$(python3 -c "import math;print(math.ceil($DUR/ max(1,math.ceil($DUR/60))))"); F=$(python3 -c "print(1/max(1,-(-$DUR//60)))")
ffmpeg -y -v error -i "$SAIDA" -vf "fps=$F,scale=150:-1,tile=12x$(( (N + 11) / 12 )):padding=3:color=0x666666" -frames:v 1 "$NOME-folha.png"
echo "$SAIDA ($(du -h "$SAIDA" | cut -f1)) e $NOME-folha.png"; [ $OK = 1 ]
