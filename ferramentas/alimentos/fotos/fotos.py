"""As fotos dos alimentos, do arquivo aberto ao adesivo do app: só a comida, contorno branco e sombra leve.

Rode dentro de uma pasta de trabalho fora do repositório:
  python3 fotos.py baixar               fontes.json -> fotos/
  python3 fotos.py recortar <modelo>    fotos/ -> recortes/ (só as que a receita pede)
  python3 embalagens.py embalagens      as embalagens em 3D -> embalagens/ (precisa de bpy, o Blender para Python)
  python3 fotos.py montar [arte ...]    receitas.txt -> assets/food/*.webp e src/nutrition/art.ts

Receita, uma por linha, com tudo em % da foto:
  arte [=foto] [laco x,y x,y ... [e x,y ...]] [monte cx,cy rx,ry] [tira x,y ... tol n] [fino] [mais] [mat graus] [sat n] [luz n] [cor L,a,b] [gira g]
Sem laco nem monte, vale o recorte da rede. "e" começa outro pedaço, "fino" acerta a borda pela cor, "mais" soma o laço ao recorte da rede,
"embalagem" usa o frasco, o pote ou o saco de embalagens.py. "tira" apaga a cor do prato, "mat", "sat" e "luz" mudam a cor; "cor" leva a foto para uma cor em Lab, com as sombras dela. "arte + ..." completa a linha de cima."""
import sys,os,io,re,json,math,random,hashlib,urllib.request,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor,ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageOps
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.abspath(f'{AQUI}/../../..'); SAIDA=f'{RAIZ}/assets/food'; LADO=320; GRANDE=640
Image.MAX_IMAGE_PIXELS=400_000_000
def baixa(k,d):
    if os.path.exists(f'fotos/{k}.jpg'): return
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(d['arquivo'],headers={'User-Agent':'image-research/1.0'}),timeout=60).read()))).convert('RGB')
    if 'corte' in d: W,H=im.size; a,b,c,e=d['corte']; im=im.crop((int(a*W/100),int(b*H/100),int(c*W/100),int(e*H/100)))
    im.thumbnail((1000,1000)); im.save(f'fotos/{k}.jpg',quality=93)
def limpa_selo(k,q):
    # a etiqueta da marca some da fruta: x, y e raio. Com mais dois números, entra um pedaço da própria comida, tirado daquele ponto
    im=cv2.imread(f'fotos/{k}.jpg'); h,w=im.shape[:2]
    for x,y,r,*o in (q if isinstance(q[0],list) else [q]):
        X,Y,R=int(x*w/100),int(y*h/100),int(r*w/100)
        if o:
            a,b=int(o[0]*w/100),int(o[1]*h/100); t=im[b-R:b+R,a-R:a+R]; m=cv2.circle(np.zeros(t.shape[:2],np.uint8),(R,R),R-2,255,-1); im=cv2.seamlessClone(t,im,m,(X,Y),cv2.NORMAL_CLONE)
        else: im=cv2.inpaint(im,cv2.circle(np.zeros((h,w),np.uint8),(X,Y),R,255,-1),9,cv2.INPAINT_TELEA)
    cv2.imwrite(f'fotos/{k}.jpg',im,[1,94])
def corta(k,d):
    # um pedaço de outra foto: a rede recorta melhor sem a borda do prato
    if os.path.exists(f'fotos/{k}.jpg'): return
    im=Image.open(f"fotos/{d['de']}.jpg"); W,H=im.size; a,b,c,e=d['corte']; im.crop((int(a*W/100),int(b*H/100),min(W,int(c*W/100)),min(H,int(e*H/100)))).save(f'fotos/{k}.jpg',quality=93)
def baixar():
    os.makedirs('fotos',exist_ok=True); F=json.load(open(f'{AQUI}/fontes.json'))
    with ThreadPoolExecutor(4) as e: list(e.map(lambda x:baixa(*x),[x for x in F.items() if 'arquivo' in x[1]]))
    for k,d in F.items():
        if 'selo' in d:
            limpa_selo(k,d['selo'])
        if 'de' in d: corta(k,d)
def recortar(modelo):
    import onnxruntime as ort
    os.makedirs('recortes',exist_ok=True); o=ort.SessionOptions(); o.intra_op_num_threads=4; s=ort.InferenceSession(modelo,o,providers=['CPUExecutionProvider']); i=s.get_inputs()[0]
    for k,r in le().items():
        if 'embalagem' in r: continue
        k=r.get('foto',k); q=f'recortes/{k}.png'
        if os.path.exists(q) or ('laco' in r or 'monte' in r) and 'mais' not in r: continue
        im=Image.open(f'fotos/{k}.jpg').convert('RGB'); x=((np.asarray(im.resize((1024,1024),Image.BILINEAR),dtype=np.float32)/255-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float16 if 'float16' in i.type else np.float32)
        y=s.run(None,{i.name:x})[-1][0,0].astype(np.float32); y=1/(1+np.exp(-y)) if y.min()<0 or y.max()>1 else y
        Image.fromarray((np.clip(y,0,1)*255).astype(np.uint8)).resize(im.size,Image.BILINEAR).save(q); print(k,flush=True)
def suave(p,n=14):
    q=[];L=len(p)
    for i in range(L):
        a,b,c,d=p[i-1],p[i],p[(i+1)%L],p[(i+2)%L]
        for k in range(n):
            t=k/n; q.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    return q
def partes(p):
    q=[[]]
    for v in p: q.append([]) if v is None else q[-1].append(v)
    return q
def alfa(k,r,im):
    W,H=im.size; m=None
    if 'laco' in r: m=Image.new('L',im.size); d=ImageDraw.Draw(m); [d.polygon(suave([(x*W/100,y*H/100) for x,y in q]),fill=255) for q in partes(r['laco'])]
    elif 'monte' in r:
        cx,cy,a,b=[v*s/100 for v,s in zip([v for p in r['monte'] for v in p],(W,H,W,H))]; g=random.Random(int(hashlib.md5(k.encode()).hexdigest(),16)); f=[(n,g.uniform(.012,.05)/n**.35,g.uniform(0,6.28)) for n in (2,3,4,5,7,9,13,17)]
        m=Image.new('L',im.size); ImageDraw.Draw(m).polygon([(cx+a*z*math.cos(t),cy+b*z*math.sin(t)) for t in np.linspace(0,2*math.pi,360,endpoint=False) for z in [1+sum(q*math.sin(n*t+h) for n,q,h in f)]],fill=255)
    p=f'recortes/{r.get("foto",k)}.png'
    if m is None or r.get('mais'):
        b=Image.open(p).convert('L').resize(im.size)
        m=b if m is None else Image.fromarray(np.minimum(np.asarray(m),np.asarray(b)))
    if 'fino' in r: m=fino(im,m,r['fino'])
    if 'tira' in r:
        # apaga a cor do prato: pontos da foto que são prato, com a tolerância no fim
        t=r.get('tol',16); e=700/max(im.size); q=(round(W*e),round(H*e)); x=cv2.GaussianBlur(np.asarray(im.resize(q,Image.LANCZOS)),(0,0),1.2); lab=cv2.cvtColor(x.astype(np.float32)/255,cv2.COLOR_RGB2LAB); f=np.zeros(lab.shape[:2],bool)
        for px,py in r['tira']:
            c=lab[min(q[1]-1,int(py*q[1]/100)),min(q[0]-1,int(px*q[0]/100))]; d=lab-c; f|=np.sqrt((d[...,0]*.45)**2+d[...,1]**2+d[...,2]**2)<t
        b=((np.asarray(m.resize(q))>127)&~f).astype(np.uint8)*255; b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((5,5))); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((5,5))); m=Image.fromarray(cv2.GaussianBlur(b,(0,0),1.3)).resize(im.size,Image.BICUBIC)
    return m
def fino(im,m,folga=.02):
    # o laço é a mão; o corte certo sai da cor da comida
    e=480/max(im.size); s=(round(im.width*e),round(im.height*e)); x=cv2.cvtColor(np.asarray(im.resize(s,Image.LANCZOS)),cv2.COLOR_RGB2BGR); b=(np.asarray(m.resize(s))>127).astype(np.uint8); c=max(3,round(480*folga)); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*c+1,)*2)
    g=np.full(b.shape,cv2.GC_BGD,np.uint8); g[cv2.dilate(b,k)>0]=cv2.GC_PR_BGD; g[b>0]=cv2.GC_PR_FGD; g[cv2.erode(b,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(4*c+1,)*2))>0]=cv2.GC_FGD
    cv2.grabCut(x,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); r=((g==1)|(g==3)).astype(np.uint8)*255; r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((5,5))); r=cv2.morphologyEx(r,cv2.MORPH_CLOSE,np.ones((7,7)))
    return Image.fromarray(cv2.GaussianBlur(r,(0,0),1.6)).resize(im.size,Image.BICUBIC)
def limpa(a):
    # tira farelos soltos e furos pequenos
    b=(a>110).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(b); 
    if n<2: return a
    mx=s[1:,4].max(); ok=np.isin(l,[i for i in range(1,n) if s[i,4]>mx*.03]); a=np.where(cv2.dilate(ok.astype(np.uint8),np.ones((5,5)))>0,a,0).astype(np.uint8)
    n,l,s,_=cv2.connectedComponentsWithStats((a<110).astype(np.uint8)); tot=(a>110).sum()
    for i in range(1,n):
        if s[i,4]<tot*.004: a[l==i]=255
    return a
def faz(k,r,L=LADO,S=3,saida='',q=86):
    if 'embalagem' in r:
        g=Image.open(f'embalagens/{k}.png').convert('RGBA'); a=np.asarray(g.getchannel('A')).copy(); im=Image.new('RGB',g.size,'#fff'); im.paste(g,(0,0),g)
    else: im=Image.open(f'fotos/{r.get("foto",k)}.jpg').convert('RGB'); a=limpa(np.asarray(alfa(k,r,im)).copy())
    cola(saida or k,im,a,L,S,r,q)
def cola(k,im,a,L=LADO,S=3,r={},q=86):
    # o contorno branco e a sombra
    ys,xs=np.where(a>110); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    im=im.crop((x0,y0,x1,y1)); a=Image.fromarray(a).crop((x0,y0,x1,y1))
    if 'gira' in r: im.putalpha(a); im=im.rotate(r['gira'],expand=True,resample=Image.BICUBIC); a=im.getchannel('A'); b=a.getbbox(); im=im.crop(b).convert('RGB'); a=a.crop(b)
    if 'cor' in r:
        x=cv2.cvtColor(np.asarray(im).astype(np.float32)/255,cv2.COLOR_RGB2LAB); d=np.asarray(a)>110; L0,A,B=r['cor'][0]; l=x[...,0].copy(); m=[np.median(x[...,c][d]) for c in (0,1,2)]
        x[...,0]=np.clip(L0+(l-m[0])*.9,0,99); x[...,1]=A+(x[...,1]-m[1])*.35; x[...,2]=B+(x[...,2]-m[2])*.35+(m[0]-l)*.3; im=Image.fromarray((np.clip(cv2.cvtColor(x,cv2.COLOR_LAB2RGB),0,1)*255).astype(np.uint8))
    if 'mat' in r or 'sat' in r or 'luz' in r:
        h=cv2.cvtColor(np.asarray(im).astype(np.float32)/255,cv2.COLOR_RGB2HSV); h[...,0]=(h[...,0]+r.get('mat',0))%360; h[...,1]=np.clip(h[...,1]*r.get('sat',1),0,1); h[...,2]=np.clip(h[...,2]*r.get('luz',1),0,1); im=Image.fromarray((cv2.cvtColor(h,cv2.COLOR_HSV2RGB)*255).astype(np.uint8))
    M=L*S; borda=round(M*.0135); folga=borda+round(M*.022); e=(M-2*folga)/max(im.size); t=(max(1,round(im.width*e)),max(1,round(im.height*e)))
    im=im.resize(t,Image.LANCZOS); a=a.resize(t,Image.LANCZOS)
    x=np.asarray(im).astype(np.float32); y=cv2.GaussianBlur(x,(0,0),2.2*S/2); im=Image.fromarray(np.clip(x+(x-y)*.35,0,255).astype(np.uint8))
    T=Image.new('L',(M,M)); T.paste(a,((M-t[0])//2,(M-t[1])//2-round(M*.004)))
    n=np.asarray(T); n=cv2.GaussianBlur(n,(0,0),1.6*S/2); dentro=np.clip((n.astype(np.float32)-128)*2.2+110,0,255).astype(np.uint8)
    # contorno liso, da grossura de um corte de tesoura
    z=cv2.dilate((n>110).astype(np.uint8)*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*borda+1,)*2)); z=cv2.morphologyEx(z,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*borda+1,)*2)); z=cv2.GaussianBlur(z,(0,0),borda*.45); z=np.clip((z.astype(np.float32)-127)*3+127,0,255).astype(np.uint8)
    som=cv2.GaussianBlur(np.roll(z,round(M*.007),0),(0,0),M*.008).astype(np.float32)*.30
    F=Image.new('RGB',(M,M),'#fff'); F.paste(im,((M-t[0])//2,(M-t[1])//2-round(M*.004))); f=np.asarray(F).astype(np.float32); d=dentro[...,None]/255.; cor=f*d+255*(1-d); w=z.astype(np.float32)/255; A=w+(som/255)*(1-w); rgb=np.where(A[...,None]>0,cor*w[...,None]/np.maximum(A[...,None],1e-4),0)
    o=np.dstack([rgb,A*255]).clip(0,255).astype(np.uint8); p=o.astype(np.float32); al=p[...,3:]/255; p[...,:3]*=al; p=cv2.resize(p,(L,L),interpolation=cv2.INTER_AREA); al=p[...,3:]/255; p[...,:3]=p[...,:3]/np.maximum(al,1e-4); Image.fromarray(p.clip(0,255).astype(np.uint8)).save(f'{SAIDA}/{k}.webp',quality=q,alpha_quality=92,method=6)
def le(f=f'{AQUI}/receitas.txt'):
    R={}
    for l in open(f):
        w=l.split('#')[0].split()
        if not w: continue
        r=R.setdefault(w[0],{}) if '+' in w else R.setdefault(w[0],{}); r.clear() if '+' not in w else None; w=[x for x in w if x!='+']; c=None
        for x in w[1:]:
            if x[0]=='=': r['foto']=x[1:]
            elif x in('laco','monte','caixa','tira','cor'): c=x; r[c]=[]
            elif x=='e': c='laco'; r[c].append(None)
            elif x in('mais','embalagem'): r[x]=1
            elif x=='fino': r['fino']=.02
            elif x in('gira','tol','mat','sat','luz'): c=x
            elif c in('gira','tol','mat','sat','luz'): r[c]=float(x)
            else: r[c].append(tuple(map(float,x.split(','))))
    return R
def grandes():
    # as fotos grandes que existem, dos alimentos e das marcas
    import marcas as M
    L=[(k,f'g/{k}') for k in sorted(le()) if os.path.exists(f'{SAIDA}/g/{k}.webp')]+[(p,f'marcas/g/{M.nome(p)}') for p in sorted(M.lista()) if os.path.exists(f'{SAIDA}/marcas/g/{M.nome(p)}.webp')]
    with open(f'{RAIZ}/src/nutrition/big-art.ts','w') as f: f.write('// Gerado por ferramentas/alimentos/fotos. Não editar à mão.\n/** As mesmas fotos em tamanho grande, para abrir na tela inteira. */\nexport const BIG_ART: Record<string, number> = {\n'+''.join(f"  {json.dumps(k,ensure_ascii=False)}: require('../../assets/food/{v}.webp'),\n" for k,v in L)+'};\n')
def montar(q):
    R=le(); os.makedirs(SAIDA,exist_ok=True)
    with ProcessPoolExecutor(3) as e:
        for k,f in [(k,e.submit(faz,k,R[k])) for k in q or R]: f.result()
        # a mesma foto em tamanho grande, para abrir na tela inteira
        os.makedirs(f'{SAIDA}/g',exist_ok=True)
        for f in [e.submit(faz,k,R[k],GRANDE,2,f'g/{k}',80) for k in q or R]: f.result()
    grandes()
    with open(f'{RAIZ}/src/nutrition/art.ts','w') as f:
        f.write('// Gerado por ferramentas/alimentos/fotos/fotos.py. Não editar à mão.\nexport const ART: Record<string, number> = {\n'+''.join(f"  '{k}': require('../../assets/food/{k}.webp'),\n" for k in sorted(R))+'};\n/** Os que aparecem na embalagem, e não soltos. */\nexport const PACKED = new Set(['+', '.join(f"'{k}'" for k in sorted(R) if 'embalagem' in R[k])+']);\n')
if __name__=='__main__':
    c=sys.argv[1]
    baixar() if c=='baixar' else recortar(sys.argv[2]) if c=='recortar' else montar(sys.argv[2:])
