"""Junta os quadros dos esportes em folhas e escreve src/workouts/sport-art.ts: pack_esporte.py <pasta do app> [esporte1,esporte2].
Sem a lista, refaz todos. O índice sempre sai com os 17."""
import sys,os,json,numpy as np
from PIL import Image
from pack import layers,tidy,meia,liso,folha
APP=sys.argv[1]; OUT=f'{APP}/assets/sports'; os.makedirs(OUT,exist_ok=True)
NOMES='futebol volei basquete handebol tenis tenis-de-mesa badminton muay-thai boxe judo carate natacao surfe remo ioga skate danca'.split()
FAZER=sys.argv[2].split(',') if len(sys.argv)>2 else NOMES; ST=400; CORPO=(50,60); MANCHA=(1,40); tot=0
def grava(nome,im,q,a):
    global tot; f=f'{OUT}/{nome}.webp'; im.save(f,'WEBP',quality=q,alpha_quality=a,method=6); tot+=os.path.getsize(f)
def caixa(ims):
    """Onde há desenho, em partes do lado do quadro: a tela centraliza por aqui, e não pelo quadro."""
    b=[i.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox() for i in ims]; s=ims[0].width; x0,y0,x1,y1=min(q[0] for q in b),min(q[1] for q in b),max(q[2] for q in b),max(q[3] for q in b); return [round(v/s,3) for v in(x0,y0,x1-x0,y1-y0)]
def le(n,q):
    b0,m=[Image.open(f'out/esp-{n}/{x}{q}.png').convert('RGBA') for x in 'bm']; b0=tidy(b0); b,l=layers(b0,m); return b,l,b0
# Mais quadros pedem mais folhas abertas ao mesmo tempo: o quadro encolhe um pouco, para caber na memória do celular.
LADO={48:460,64:460,80:440,96:400}
for n in FAZER:
    fr=[]; bs=[]; Q=json.load(open(f'out/esp-{n}/ritmo.json'))['Q']; T=LADO[Q]; F=Q//16
    for i in range(Q):
        b,l,b0=le(n,f'{i:02}'); bs.append(b0); b,l,b0=[x.resize((T,T),Image.LANCZOS) for x in(b,l,b0)]; fr.append((liso(b),meia(l,b0)))
    for p in range(F): e=n+(f'-{p+1}' if p else ''); grava(e,folha([x[0] for x in fr[p::F]],T),*CORPO); grava(e+'-lit',folha([x[1] for x in fr[p::F]],T*2//3),*MANCHA)
    grava(n+'-first',fr[0][0],62,70); grava(n+'-first-lit',fr[0][1],*MANCHA)
    b,l,b0=le(n,'99'); grava(n+'-still',b.resize((ST,ST),Image.LANCZOS),80,70); grava(n+'-still-lit',l.resize((ST,ST),Image.LANCZOS),1,60)
    json.dump(dict(box=caixa(bs),still=caixa([b0])),open(f'out/esp-{n}/caixa.json','w')); print(n,round(tot/1024),'KB',flush=True)
if all(os.path.exists(f'out/esp-{n}/caixa.json') for n in NOMES):
    L=["import type { Pair } from './move-art';","import type { SportId } from './more-sports';","","// Gerado junto com as imagens de assets/sports, por ferramentas/manequim/pack_esporte.py. Não mude à mão.","",
    "/** Onde há desenho dentro do quadro, em partes do lado dele. */","export type Box = [x: number, y: number, width: number, height: number];","",
    "/**"," * O gesto de um esporte: de 48 a 96 quadros, 16 em cada folha, que dão `turns` voltas em uma volta do relógio. Eles ficam mais juntos onde o corpo anda"," * rápido, e `pace` diz qual mostrar a cada 1/60 de segundo de uma volta: um caractere por passo, de '0' em diante."," * `box`: o espaço do movimento inteiro; `stillBox`: o da imagem parada."," */",
    "export type SportArt = { sheets: Pair[]; first: Pair; still: Pair; loop: number; turns: number; pace: string; box: Box; stillBox: Box };","","export const SPORT_ART: Record<SportId, () => SportArt> = {"]
    for n in NOMES:
        r=json.load(open(f'out/esp-{n}/ritmo.json')); c=json.load(open(f'out/esp-{n}/caixa.json')); k=n if '-' not in n else f"'{n}'"; p=lambda s:f"[require('@/assets/sports/{n}{s}.webp'), require('@/assets/sports/{n}{s}-lit.webp')]"
        t=''.join(chr(48+q) if q<79 else f'\\u{48+q:04x}' for q in r['ritmo']).replace('\\','\\\\').replace('\\\\u00','\\u00').replace("'","\\'")
        L+=[f"  {k}: () => ({{",f"    sheets: [",*[f"      {p(f'-{i+1}' if i else '')}," for i in range(r['Q']//16)],"    ],",f"    first: {p('-first')},",f"    still: {p('-still')},",f"    loop: {r['Q']},",f"    turns: {round(14/r['D'])},",f"    box: {c['box']},",f"    stillBox: {c['still']},",f"    pace: '{t}',","  }),"]
    open(f'{APP}/src/workouts/sport-art.ts','w').write('\n'.join(L+['};','']))
    print('índice escrito')
