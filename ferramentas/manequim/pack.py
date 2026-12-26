"""Junta os quadros: folha do corpo, folha do que acende e as duas imagens paradas."""
import sys,os,json,numpy as np
from PIL import Image,ImageChops,ImageFilter
from scipy.ndimage import uniform_filter
import quadros as mp
if __name__=='__main__': OUT=sys.argv[1]; ids=sys.argv[2].split(',') if len(sys.argv)>2 else sorted(d for d in os.listdir('out') if d[0]!='_' and os.path.exists(f'out/{d}/ok'))
SQ=json.load(open('still.json')) if os.path.exists('still.json') else {}
CONTRASTE=.055 # nas partes claras: o corpo. O equipamento, escuro, não muda
def layers(b,m,L0=.70):
    """O corpo com o músculo vazado (só a luz e a sombra dele) e, por baixo, a mancha lisa que recebe a cor."""
    B=np.asarray(b.convert('RGBA'),float)/255; Y=B[...,:3]@[.3,.59,.11]; Z=np.clip((Y-.2)/.8,0,1); B=np.concatenate([np.clip(B[...,:3]*((Y-CONTRASTE*np.sin(2*np.pi*Z)*np.where(Z<.5,1,.25))/np.maximum(Y,1e-3))[...,None],0,1),B[...,3:]],-1); m=np.asarray(m.convert('RGB'),float)/255
    k=np.clip(m[...,0]+.45*m[...,1]*(1-m[...,0]),0,1); L=B[...,:3]@[.3,.59,.11]
    s=np.clip(L/L0,0,1)**1.3; h=np.clip((L-L0)/(1-L0),0,1)*.42; ar=np.where(L<L0,1-s,h)[...,None]; gr=(L>=L0).astype(float)[...,None]; K=k[...,None]
    A=(1-K)+K*ar; C=((1-K)*B[...,:3]+K*ar*gr)/np.maximum(A,1e-4); top=np.concatenate([C,A*B[...,3:]],-1)
    un=np.zeros((*k.shape,4)); un[...,:3]=1; un[...,3]=(k>.02)*B[...,3]
    return [Image.fromarray((x*255).round().clip(0,255).astype(np.uint8),'RGBA') for x in(top,un)]
def borda(rgb,a):
    """Na beira do desenho, o limpador de ruído mistura o fundo preto e deixa pontos escuros. Ali vale a cor do corpo que está ao lado."""
    op=(a>=250).astype(np.float32); f=lambda x:uniform_filter(x,3,mode='constant')
    w=f(op); viz=np.stack([f(rgb[...,c].astype(np.float32)*op) for c in range(3)],-1)/np.maximum(w,1e-3)[...,None]; k=((a>0)&(a<250)&(w>.12))[...,None]; return np.where(k,viz.round().clip(0,255),rgb).astype(np.uint8)
def tidy(i):
    a=np.array(i); a[...,:3]=borda(a[...,:3],a[...,3]); a[a[...,3]<3]=0; return Image.fromarray(a,'RGBA')
def meia(l,b):
    """A mancha vai na metade do tamanho: ela só leva cor, e cresce um pouco por baixo do corpo, que esconde a sobra."""
    a=l.getchannel('A').point(lambda v:255 if v>5 else 0).filter(ImageFilter.MaxFilter(5)); a=ImageChops.multiply(a,b.getchannel('A')); s=(l.width*2//3,l.height*2//3); q=Image.new('RGBA',s,(255,255,255,0)); q.putalpha(a.resize(s,Image.LANCZOS)); return q
def liso(i,lim=110,n=7):
    """Onde quase não há tinta, a cor não aparece: vale a dos vizinhos. A imagem fica igual e o arquivo, 8% menor."""
    a=np.asarray(i,np.float32); al=a[...,3]; w=uniform_filter(al,n)+1e-3; C=np.stack([uniform_filter(a[...,c]*al,n)/w for c in range(3)],-1); k=np.clip((lim-al)/lim,0,1)[...,None]*(al>0)[...,None]
    return Image.fromarray(np.concatenate([a[...,:3]*(1-k)+C*k,al[...,None]],-1).round().clip(0,255).astype(np.uint8),'RGBA')
def folha(qs,s,C=4):
    A=Image.new('RGBA',(C*s,-(-len(qs)//C)*s)); [A.paste(q,(k%C*s,k//C*s)) for k,q in enumerate(qs)]; return A
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); tot=0; ST=276
    CORPO=(48,60); MANCHA=(1,40) # qualidade da cor e da transparência. A mancha é branca lisa: só a beirada dela importa
    def grava(nome,im,q,alfa):
        global tot; f=f'{OUT}/{nome}.webp'; im.save(f,'WEBP',quality=q,alpha_quality=alfa,method=6); tot+=os.path.getsize(f)
    for n in ids:
        fs=sorted(f for f in os.listdir(f'out/{n}') if f[0]=='b'); fr=[]; P=mp.PARTES.get(n,2); assert len(fs)==(mp.CICLO.get(n) or 15*P+1),(n,len(fs))
        for f in fs:
            b0,m=Image.open(f'out/{n}/{f}').convert('RGBA'),Image.open(f'out/{n}/m{f[1:]}').convert('RGBA'); b0=tidy(b0); b,l=layers(b0,m); fr.append((b,l,meia(l,b0)))
        s=fr[0][0].width
        # a folha 1 leva os quadros 0, P, 2P...; as outras, os do meio. O movimento já pode começar com a primeira
        for p in range(P): e=f'{n}-{p+1}' if p else n; grava(e,folha([liso(x[0]) for x in fr[p::P]],s),*CORPO); grava(e+'-lit',folha([x[2] for x in fr[p::P]],s*2//3),*MANCHA)
        grava(n+'-first',liso(fr[0][0]),62,70); grava(n+'-first-lit',fr[0][2],*MANCHA)
        q=fr[round(SQ.get(n,.8)*(len(fr)-1))]; grava(n+'-still',q[0].resize((ST,ST),Image.LANCZOS),82,70); grava(n+'-still-lit',q[1].resize((ST,ST),Image.LANCZOS),1,60)
    print(len(ids),'exercícios',round(tot/1024),'KB')
