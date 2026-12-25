"""Junta os quadros: folha do corpo, folha do que acende e as duas imagens paradas."""
import sys,os,json,numpy as np
from PIL import Image,ImageChops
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
def tidy(i):
    a=np.array(i); a[a[...,3]<3]=0; return Image.fromarray(a,'RGBA')
def meia(l,b):
    """A mancha vai na metade do tamanho: ela só leva cor, e cresce um pouco por baixo do corpo, que esconde a sobra."""
    from PIL import ImageFilter
    a=l.getchannel('A').point(lambda v:255 if v>5 else 0).filter(ImageFilter.MaxFilter(5)); a=ImageChops.multiply(a,b.getchannel('A')); s=(l.width*2//3,l.height*2//3); q=Image.new('RGBA',s,(255,255,255,0)); q.putalpha(a.resize(s,Image.LANCZOS)); return q
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); tot=0; Q=int(os.environ.get('Q','62')); ST=int(os.environ.get('ST','220'))
    for n in ids:
        fs=sorted(f for f in os.listdir(f'out/{n}') if f[0]=='b'); N=len(fs); C=4; R=-(-N//C); s=Image.open(f'out/{n}/{fs[0]}').width; h=s*2//3
        A=Image.new('RGBA',(C*s,R*s)); B=Image.new('RGBA',(C*h,R*h)); fr=[]
        for k,f in enumerate(fs):
            b0,m=Image.open(f'out/{n}/{f}').convert('RGBA'),Image.open(f'out/{n}/m{f[1:]}').convert('RGBA'); b0.putalpha(Image.blend(b0.getchannel('A'),m.getchannel('A'),.4)); b0=tidy(b0); b,l=layers(b0,m); fr.append((b,l)); A.paste(b,((k%C)*s,(k//C)*s)); B.paste(meia(l,b0),((k%C)*h,(k//C)*h))
        q=fr[round(SQ.get(n,.8)*(N-1))]
        for suf,im,qq in(('',A,Q),('-lit',B,40),('-still',q[0].resize((ST,ST),Image.LANCZOS),82),('-still-lit',q[1].resize((ST,ST),Image.LANCZOS),40)):
            f=f'{OUT}/{n}{suf}.webp'; im.save(f,'WEBP',quality=qq,alpha_quality=80 if 'lit' in suf else 70,method=6); tot+=os.path.getsize(f)
    print(len(ids),'exercícios',round(tot/1024),'KB')
