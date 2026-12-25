"""Junta os quadros: folha do corpo, folha do que acende e as duas imagens paradas."""
import sys,os,json,numpy as np
from PIL import Image
if __name__=='__main__': OUT=sys.argv[1]; ids=sys.argv[2].split(',') if len(sys.argv)>2 else sorted(d for d in os.listdir('out') if d[0]!='_' and os.path.exists(f'out/{d}/ok'))
SQ=json.load(open('still.json')) if os.path.exists('still.json') else {}
def layers(b,m,L0=.50):
    """O corpo com o músculo vazado (só a luz e a sombra dele) e, por baixo, a mancha lisa que recebe a cor."""
    B=np.asarray(b.convert('RGBA'),float)/255; m=np.asarray(m.convert('RGB'),float)/255
    k=np.clip(m[...,0]+.45*m[...,1]*(1-m[...,0]),0,1); L=B[...,:3]@[.3,.59,.11]
    s=np.clip(L/L0,0,1)**1.1; h=np.clip((L-L0)/(1-L0),0,1)*.62; ar=np.where(L<L0,1-s,h)[...,None]; gr=(L>=L0).astype(float)[...,None]; K=k[...,None]
    A=(1-K)+K*ar; C=((1-K)*B[...,:3]+K*ar*gr)/np.maximum(A,1e-4); top=np.concatenate([C,A*B[...,3:]],-1)
    un=np.zeros((*k.shape,4)); un[...,:3]=1; un[...,3]=(k>.02)*B[...,3]
    return [Image.fromarray((x*255).round().clip(0,255).astype(np.uint8),'RGBA') for x in(top,un)]
def tidy(i):
    a=np.array(i); a[a[...,3]<3]=0; return Image.fromarray(a,'RGBA')
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); tot=0
    for n in ids:
        fs=sorted(f for f in os.listdir(f'out/{n}') if f[0]=='b'); N=len(fs); C=4; R=-(-N//C); s=Image.open(f'out/{n}/{fs[0]}').width
        A=Image.new('RGBA',(C*s,R*s)); B=Image.new('RGBA',(C*s,R*s)); fr=[]
        for k,f in enumerate(fs):
            b=tidy(Image.open(f'out/{n}/{f}').convert('RGBA')); b,l=layers(b,Image.open(f'out/{n}/m{f[1:]}')); fr.append((b,l)); p=((k%C)*s,(k//C)*s); A.paste(b,p); B.paste(l,p)
        q=fr[round(SQ.get(n,.8)*(N-1))]; Q=int(os.environ.get('Q','50'))
        for suf,im,qq in(('',A,Q),('-lit',B,Q),('-still',q[0].resize((168,168),Image.LANCZOS),80),('-still-lit',q[1].resize((168,168),Image.LANCZOS),80)):
            f=f'{OUT}/{n}{suf}.webp'; im.save(f,'WEBP',quality=qq,alpha_quality=70 if 'lit' in suf else 84,method=6); tot+=os.path.getsize(f)
    print(len(ids),'exercícios',round(tot/1024),'KB')
