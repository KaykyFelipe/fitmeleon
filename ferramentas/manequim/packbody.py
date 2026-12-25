"""Corpo em pé: forma, luz e sombra, mancha de cada músculo, giro e o mapa de toque."""
import os,sys,json,numpy as np
from PIL import Image,ImageFilter
OUT,TS=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True); L0=.70
from pack import CONTRASTE
M=['chest','shoulders','triceps','biceps','forearms','traps','back','lowerBack','abs','glutes','quads','hamstrings','adductors','calves']
def tom(i):
    B=np.asarray(i.convert('RGBA'),float)/255; Y=B[...,:3]@[.3,.59,.11]; Z=np.clip((Y-.2)/.8,0,1); B=np.concatenate([np.clip(B[...,:3]*((Y-CONTRASTE*np.sin(2*np.pi*Z)*np.where(Z<.5,1,.25))/np.maximum(Y,1e-3))[...,None],0,1),B[...,3:]],-1); return Image.fromarray((B*255).round().astype(np.uint8),'RGBA')
f=[tom(Image.open(f'out/_body/b{i:02}.png')) for i in range(13)]
a=np.max([np.asarray(x)[...,3] for x in f],0); ys,xs=np.where(a>8); W,H=f[0].size
half=max(W/2-xs.min(),xs.max()+1-W/2)+4; x0,x1=int(W/2-half),int(W/2+half); y0,y1=max(0,ys.min()-6),min(H,ys.max()+7); box=(x0,y0,x1,y1); w,h=x1-x0,y1-y0; print('quadro',box,round(w/h,4))
def rgba(l,al): o=np.zeros((*al.shape,4)); o[...,:3]=l[...,None] if l.ndim==2 else l; o[...,3]=al; return Image.fromarray((o*255).round().clip(0,255).astype(np.uint8),'RGBA')
def save(i,n,q=82,aq=90): i.save(f'{OUT}/{n}.webp','WEBP',quality=q,alpha_quality=aq,method=6)
# de cada lado, os músculos que têm nome e toque; os outros só ganham a cor na beirada que aparece
NOMES=dict(front=['chest','shoulders','triceps','biceps','forearms','abs','quads','adductors','calves'],back=['shoulders','triceps','forearms','traps','back','lowerBack','glutes','quads','hamstrings','adductors','calves']); ARTE={}
touch={'ratio':round(w/h,4)}
for side,k in(('front',0),('back',12)):
    B=np.asarray(f[k].crop(box),float)/255; al=B[...,3]; L=np.where(al>0,B[...,:3]@[.3,.59,.11],0)
    s=np.clip(L/L0,0,1); hi=np.clip((L-L0)/(1-L0),0,1); save(rgba((L>=L0).astype(float),np.where(L<L0,1-s,hi)*al),f'{side}-relief'); save(rgba(np.ones_like(al),al),f'{side}-shape',60)
    masks={}
    for m in M:
        q=np.asarray(Image.open(f'out/_body/{side}-{m}.png').convert('RGB').crop(box),float)[...,0]/255
        if (q>.5).sum()>500: q=q*al; masks[m]=q; save(rgba(np.ones_like(q),q),f'{side}-{m}',60,80)
    ARTE[side]=list(masks); masks={m:masks[m] for m in NOMES[side]}
    # mapa de toque: a cada quadradinho, o músculo mais perto, com uma folga
    C,R=36,round(36*h/w); gx=(np.arange(C)+.5)*w/C; gy=(np.arange(R)+.5)*h/R; best=np.full((R,C),1e9); who=np.full((R,C),'.',dtype=object); L_='abcdefghijklmn'; anchors={}
    for i,(m,q) in enumerate(masks.items()):
        yy,xx=np.where(q>.5); pts=np.stack([xx,yy],1)[::16]
        d=np.sqrt(((gx[None,:,None]-pts[:,0])**2)+((gy[:,None,None]-pts[:,1])**2)).min(-1); hit=d<best; best=np.where(hit,d,best); who[hit]=L_[i]
        an=[]
        for left in(True,False):
            sel=(xx<w/2) if left else (xx>=w/2); X,Y=xx[sel],yy[sel]
            # ponto de dentro do músculo mais longe da borda
            sub=np.zeros_like(q); sub[Y,X]=1; di=sub.copy(); cur=sub.copy(); n=0
            while cur.sum()>0 and n<90: cur=np.minimum.reduce([cur,np.roll(cur,1,0),np.roll(cur,-1,0),np.roll(cur,1,1),np.roll(cur,-1,1)]); di+=cur; n+=1
            c=di>=di.max()-1; cy,cx=np.where(c); j=len(cx)//2; an.append([round(float(cx[j])/w,3),round(float(cy[j])/h,3)])
        anchors[m]=an
    who[best>20]='.'
    for i,m in enumerate(masks):  # o ponto precisa cair em uma casa do próprio músculo
        for a in anchors[m]:
            if who[int(a[1]*R),int(a[0]*C)]!=L_[i]:
                ys,xs=np.nonzero(who==L_[i]); j=np.argmin((((xs+.5)/C-a[0])*w)**2+(((ys+.5)/R-a[1])*h)**2); a[0],a[1]=round((xs[j]+.5)/C,3),round((ys[j]+.5)/R,3)
    touch[side]={'letters':{L_[i]:m for i,m in enumerate(masks)},'rows':[''.join(r) for r in who],'anchors':anchors}
    print(side,list(masks))
S=Image.new('RGBA',(5*int(w*.56),3*int(h*.56))); tw,th=int(w*.56),int(h*.56)
for i,x in enumerate(f): S.paste(x.crop(box).resize((tw,th),Image.LANCZOS),((i%5)*tw,(i//5)*th))
save(S,'turn',74,85); json.dump(touch,open('touch.json','w'))
def ts(v,ind=0): return json.dumps(v,ensure_ascii=False)
o='// Gerado junto com as imagens de assets/body. Não mude à mão.\nimport type { Muscle, Side } from \'./muscles.ts\';\n\n/** Cada letra é um músculo; o ponto, nenhum. `anchors`: onde a linha do nome encosta, à esquerda e à direita. */\nexport type TouchMap = { letters: Partial<Record<string, Muscle>>; rows: string[]; anchors: Partial<Record<Muscle, [[number, number], [number, number]]>> };\n\nexport const BODY_TOUCH: { ratio: number } & Record<Side, TouchMap> = {\n  ratio: %s,\n'%touch['ratio']
for side in('front','back'):
    t=touch[side]; o+=f"  {side}: {{\n    letters: {{ "+', '.join(f"{k}: '{v}'" for k,v in t['letters'].items())+" },\n    rows: [\n"+''.join(f"      '{r}',\n" for r in t['rows'])+"    ],\n    anchors: {\n"+''.join(f"      {m}: [[{a[0][0]}, {a[0][1]}], [{a[1][0]}, {a[1][1]}]],\n" for m,a in t['anchors'].items())+"    },\n  },\n"
open(f'{TS}/body-map-data.ts','w').write(o+'};\n')
o="import type { Muscle, Side } from './muscles';\n\n// Gerado junto com as imagens de assets/body. Não mude à mão.\ntype Art = { shape: number; relief: number; muscles: Partial<Record<Muscle, number>> };\n\n/** O manequim em pé: a forma, a luz com a sombra e a mancha de cada músculo. */\nexport const BODY_ART: Record<Side, Art> = {\n"
for side in('front','back'):
    o+=f"  {side}: {{\n    shape: require('@/assets/body/{side}-shape.webp'),\n    relief: require('@/assets/body/{side}-relief.webp'),\n    muscles: {{\n"+''.join(f"      {m}: require('@/assets/body/{side}-{m}.webp'),\n" for m in ARTE[side])+"    },\n  },\n"
o+="};\n\n/** O manequim virando de frente para costas, em 13 quadros, cinco por linha. */\nexport const BODY_TURN = { source: require('@/assets/body/turn.webp') as number, frames: 13, columns: 5, rows: 3 };\n"
open(f'{TS}/body-art.ts','w').write(o)
print(sum(os.path.getsize(f'{OUT}/{x}') for x in os.listdir(OUT))//1024,'KB')
