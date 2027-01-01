"""A embalagem de cada marca, das fotos do Open Food Facts (CC BY-SA 3.0): baixa, recorta, faz o adesivo e escreve src/nutrition/brand-art.ts.

Rode dentro da mesma pasta de trabalho de fotos.py:
  python3 marcas.py baixar                          marcas.json -> marcas/fotos/
  python3 marcas.py recortar <isnet> <birefnet>     marcas/fotos/ -> marcas/recortes/
  python3 marcas.py montar [tudo]                   -> assets/food/marcas/*.webp (só as que faltam, ou tudo) e src/nutrition/brand-art.ts

marcas.json: "alimento|marca": { codigo, foto, corte, gira?, espelha?, quadro? }. Cortes: estudio (fundo branco), isnet, birefnet, cantos (a foto já é a embalagem de frente: os quatro cantos, em %), contorno (traçado à mão em volta da embalagem, em %, quando o recortador leva junto a mão que segura).
Só entra foto do produto inteiro, de frente e sozinho: sem mão, sem prateleira. A embalagem torta é endireitada. Marca sem foto assim fica com a imagem comum."""
import sys,os,io,json,time,re,unicodedata,urllib.request,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor,ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageOps
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI); import fotos as F
SAIDA=f'{F.RAIZ}/assets/food/marcas'; LADO=216; GRANDE=900; CORTE=400
OVAL=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def lista(): return json.load(open(f'{AQUI}/marcas.json'))
def nome(par): return re.sub(r'[^a-z0-9]+','-',''.join(c for c in unicodedata.normalize('NFD',par.lower()) if unicodedata.category(c)!='Mn')).strip('-')
def baixar():
    os.makedirs('marcas/fotos',exist_ok=True)
    def um(x):
        f=f"marcas/fotos/{x['codigo']}.jpg"
        for k in range(0 if os.path.exists(f) else 3):
            try: ImageOps.exif_transpose(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(x['foto'].replace('.400.jpg','.full.jpg'),headers={'User-Agent':'image-research/1.0'}),timeout=40).read()))).convert('RGB').save(f,quality=93); return
            except Exception: time.sleep(3*(k+1))
    with ThreadPoolExecutor(4) as e: list(e.map(um,lista().values()))
def maior(b):
    n,l,s,_=cv2.connectedComponentsWithStats(b.astype(np.uint8)); return (l==1+int(s[1:,4].argmax())).astype(np.uint8) if n>1 else b.astype(np.uint8)
def estudio(im):
    x=np.asarray(im); mi=x.min(2); h,w=mi.shape; f=np.pad((mi>246).astype(np.uint8),1,constant_values=1); cv2.floodFill(f,np.zeros((h+4,w+4),np.uint8),(0,0),2); p=maior(cv2.morphologyEx((f[1:-1,1:-1]!=2).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))))
    r=max(5,int(.10*max(h,w)))|1; q=cv2.morphologyEx(np.pad(p,r),cv2.MORPH_CLOSE,OVAL(r))[r:-r,r:-r].copy(); c=np.zeros_like(q); cv2.drawContours(c,cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],-1,1,-1)
    return cv2.GaussianBlur(maior(cv2.morphologyEx(c,cv2.MORPH_OPEN,OVAL(9)))*255,(0,0),.8)
def giro(a):
    # o ângulo em que a silhueta fica mais igual dos dois lados é o da embalagem em pé
    b=(a>110).astype(np.uint8); ys,xs=np.where(b); b=b[ys.min():ys.max()+1,xs.min():xs.max()+1]; e=150/max(b.shape); b=cv2.resize(b,None,fx=e,fy=e,interpolation=cv2.INTER_AREA); L=230; t=np.zeros((L,L),np.float32); y,x=(L-b.shape[0])//2,(L-b.shape[1])//2; t[y:y+b.shape[0],x:x+b.shape[1]]=b
    asp=max(b.shape)/min(b.shape); lim=20
    (_,(rw,rh),_)=cv2.minAreaRect(np.argwhere(t>0)[:,::-1].astype(np.float32)); lim=44 if max(rw,rh)/max(1,min(rw,rh))>1.9 else 20
    def sim(g):
        r=cv2.warpAffine(t,cv2.getRotationMatrix2D((L/2,L/2),g,1),(L,L))>.5; m=np.where(r)
        c=int(round((m[1].min()+m[1].max()))); f=r[:,::-1]; f=np.roll(f,c-(L-1),1); A=(m[1].max()-m[1].min()+1)*(m[0].max()-m[0].min()+1)
        return (r&f).sum()/(r|f).sum()+.6*r.sum()/A
    S={g:sim(g) for g in np.arange(-lim,lim+.1,1)}; g=max(S,key=S.get); return float(g) if S[g]-S[0.0]>.012 and abs(g)>=1 else 0.
def quadro(im,a):
    # caixa ou saco fotografado de lado: os quatro cantos viram um retângulo
    h=cv2.convexHull(np.argwhere(a>110)[:,::-1].astype(np.float32)); 
    for e in np.arange(.01,.12,.005):
        q=cv2.approxPolyDP(h,e*cv2.arcLength(h,True),True)
        if len(q)<=4: break
    if len(q)!=4: return im,a
    q=q[:,0]; s=q.sum(1); d=q[:,0]-q[:,1]; P=np.float32([q[s.argmin()],q[d.argmax()],q[s.argmax()],q[d.argmin()]]); n=np.linalg.norm; W=int((n(P[0]-P[1])+n(P[2]-P[3]))/2); H=int((n(P[0]-P[3])+n(P[1]-P[2]))/2); m=20
    M=cv2.getPerspectiveTransform(P,np.float32([[m,m],[W+m,m],[W+m,H+m],[m,H+m]])); f=lambda x:cv2.warpPerspective(x,M,(W+2*m,H+2*m),flags=cv2.INTER_AREA)
    return Image.fromarray(f(np.asarray(im))),f(a)
def cantos(im,C):
    """A foto já é a embalagem de frente: os quatro cantos, em % da foto, viram um retângulo de pontas levemente arredondadas."""
    P=np.float32([[x*im.width/100,y*im.height/100] for x,y in C]); n=np.linalg.norm; W=int((n(P[0]-P[1])+n(P[2]-P[3]))/2); H=int((n(P[0]-P[3])+n(P[1]-P[2]))/2)
    im=Image.fromarray(cv2.warpPerspective(np.asarray(im),cv2.getPerspectiveTransform(P,np.float32([[0,0],[W,0],[W,H],[0,H]])),(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)); m=Image.new('L',(W,H)); ImageDraw.Draw(m).rounded_rectangle([0,0,W-1,H-1],round(min(W,H)*.03),fill=255); return im,np.asarray(m)
def contorno(im,P):
    """Os pontos em volta da embalagem, em % da foto, com a beirada suave."""
    m=Image.new('L',(im.width*3,im.height*3)); ImageDraw.Draw(m).polygon([(x*im.width*.03,y*im.height*.03) for x,y in P],fill=255); return m.resize(im.size,Image.LANCZOS)
def recortar(isnet,birefnet):
    import onnxruntime as ort
    os.makedirs('marcas/recortes',exist_ok=True); S={}
    def rede(m,x):
        if m not in S: o=ort.SessionOptions(); o.intra_op_num_threads=4; S[m]=ort.InferenceSession(m,o,providers=['CPUExecutionProvider'])
        i=S[m].get_inputs()[0]; return S[m].run(None,{i.name:x.transpose(2,0,1)[None].astype(np.float16 if 'float16' in i.type else np.float32)})
    for x in sorted(lista().values(),key=lambda x:x['corte']):
        q=f"marcas/recortes/{x['codigo']}.png"
        if os.path.exists(q) or x['corte'] in ('cantos','contorno'): continue
        im=Image.open(f"marcas/fotos/{x['codigo']}.jpg").convert('RGB'); im.thumbnail((CORTE,CORTE),Image.LANCZOS)
        if x['corte']=='estudio': a=estudio(im)
        else:
            v=np.asarray(im.resize((1024,1024),Image.BILINEAR),dtype=np.float32)/255
            if x['corte']=='isnet': y=rede(isnet,v-.5)[0][0,0]; y=(y-y.min())/(y.max()-y.min()+1e-6)
            else:
                y=rede(birefnet,(v-[.485,.456,.406])/[.229,.224,.225])[-1][0,0].astype(np.float32); y=1/(1+np.exp(-y)) if y.min()<0 or y.max()>1 else y
            a=np.asarray(Image.fromarray((y*255).astype(np.uint8)).resize(im.size,Image.BILINEAR)); a=a*cv2.dilate(maior(a>110),np.ones((5,5)))
        Image.fromarray(a).save(q)
def claro(im,a):
    # foto de cozinha costuma sair escura: a parte mais clara da embalagem sobe até perto do branco
    x=np.asarray(im).astype(np.float32); t=np.percentile(x[a>150].max(1),97); return Image.fromarray(np.clip(x*min(1.4,max(1,238/max(t,1))),0,255).astype(np.uint8))
def adesivo(par,x,grande=False):
    c=x['codigo']; im=Image.open(f'marcas/fotos/{c}.jpg').convert('RGB')
    if x['corte']=='cantos': im,a=cantos(im,x['cantos']); m=Image.fromarray(a)
    elif x['corte']=='contorno': m=contorno(im,x['contorno'])
    else:
        # o recorte sai da foto reduzida, em que as medidas do corte valem para todas, e cresce até a original
        m=Image.open(f'marcas/recortes/{c}.png').convert('L')
        if m.size!=im.size: e=im.width/m.width; m=Image.fromarray(cv2.GaussianBlur(np.asarray(m.resize(im.size,Image.BICUBIC)),(0,0),max(.1,e*.6)))
    if x.get('quadro'): im,a=quadro(im,np.asarray(m)); m=Image.fromarray(a)
    g=x['gira'] if 'gira' in x else 0 if x.get('quadro') or x['corte']=='cantos' else giro(np.asarray(m))
    if g: im=im.rotate(g,expand=True,resample=Image.BICUBIC); m=m.rotate(g,expand=True,resample=Image.BICUBIC)
    if x.get('espelha'): im=ImageOps.mirror(im); m=ImageOps.mirror(m)
    a=F.limpa(np.asarray(m).copy())
    # a grande tem o tamanho que a foto aguenta: esticar só borra
    ys,xs=np.where(a>110); L=min(GRANDE,round(max(np.ptp(ys),np.ptp(xs))/.93)) if grande else LADO
    F.cola(f"marcas/{'g/' if grande else ''}{nome(par)}",claro(im,a),a,L,2 if grande else 3,q=72 if grande else 76)
def montar(tudo=''):
    os.makedirs(SAIDA,exist_ok=True); L=lista(); certos={f'{nome(p)}.webp' for p in L}; assert len(certos)==len(L)
    os.makedirs(f'{SAIDA}/g',exist_ok=True)
    for d in (SAIDA,f'{SAIDA}/g'):
        for f in set(os.listdir(d))-certos-{'g'}: os.remove(f'{d}/{f}')
    with ProcessPoolExecutor(3) as e:
        for f in [e.submit(adesivo,p,x,g) for p,x in L.items() for g in (False,True) if tudo or not os.path.exists(f"{SAIDA}/{'g/' if g else ''}{nome(p)}.webp")]: f.result()
    F.grandes()
    with open(f'{F.RAIZ}/src/nutrition/brand-art.ts','w') as f:
        f.write('/** Gerado por ferramentas/alimentos/fotos/marcas.py. Não editar à mão. "alimento|marca" e a embalagem dela. Fotos do Open Food Facts (CC BY-SA 3.0). */\nexport const BRAND_ART: Record<string, number> = {\n'+''.join(f"  {json.dumps(p,ensure_ascii=False)}: require('../../assets/food/marcas/{nome(p)}.webp'),\n" for p in sorted(L))+'};\n')
if __name__=='__main__': {'baixar':baixar,'recortar':recortar,'montar':montar}[sys.argv[1]](*sys.argv[2:])
