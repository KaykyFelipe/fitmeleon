"""Embalagens sem marca, em 3D (Blender). Uso: python embalagens.py <pasta de saída> [nome ...]"""
import bpy,sys,os,math,colorsys,numpy as np
from mathutils import Vector,noise
from PIL import Image,ImageDraw,ImageFont
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.environ.get('RAIZ') or os.path.abspath(f'{AQUI}/../../..'); FT=f'{RAIZ}/node_modules/@expo-google-fonts'
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); PX=int(os.environ.get('PX',640)); SPP=int(os.environ.get('SPP',72))
def cor(h): h=h.lstrip('#'); h=h if len(h)==6 else ''.join(x*2 for x in h); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))+(1,)
def zera():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=SPP; c.use_denoising=True; c.device='CPU'; c.max_bounces=6
    s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=PX; s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.9,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.30
    def luz(p,t,e,sx,sy,c=(1,1,1)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.color=c; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    luz((-4.2,-3.2,3.6),(0,0,1.2),245,1.5,4.2,(1,.97,.93)); luz((4.4,-1.6,2.2),(0,0,1.2),125,.7,4,(.94,.97,1)); luz((0,-1,6),(0,0,1),105,3,3); luz((0,-7,1.5),(0,0,1.2),48,5,4)
    return s
def camera(s,alvo,larg,alto=.22,lado=0):
    d=11; c=bpy.data.cameras.new('c'); c.lens=85; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; a=Vector(alvo); o.location=a+Vector((math.sin(lado)*math.cos(alto),-math.cos(lado)*math.cos(alto),math.sin(alto)))*d
    o.rotation_euler=(a-o.location).to_track_quat('-Z','Y').to_euler(); c.sensor_width=2*c.lens*(larg/2)/d
def mat(c,rug=.3,brilho=.6,vidro=False,rel=0,img=None,metal=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; k=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rug; b.inputs['Coat Weight'].default_value=brilho; b.inputs['Coat Roughness'].default_value=.04 if vidro else .12; b.inputs['Metallic'].default_value=metal
    b.inputs['Base Color'].default_value=cor(c) if isinstance(c,str) else cor(c[0])
    if not isinstance(c,str):
        # líquido: claro no meio, escuro na beira, como a luz que atravessa o frasco
        l=n.new('ShaderNodeLayerWeight'); l.inputs[0].default_value=.38; r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=cor(c[0]); r.color_ramp.elements[1].color=cor(c[1]); r.color_ramp.elements[0].position=.12; r.color_ramp.elements[1].position=.8; k.new(l.outputs['Facing'],r.inputs[0]); k.new(r.outputs[0],b.inputs['Base Color']); k.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.22
    if img:
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); t.extension='EXTEND'; k.new(t.outputs[0],b.inputs['Base Color'])
    if rel:
        q=n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=rel[0]; q.inputs['Detail'].default_value=3; u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=rel[1]; u.inputs['Distance'].default_value=.05; k.new(q.outputs[0],u.inputs['Height']); k.new(u.outputs[0],b.inputs['Normal'])
    return m
def malha(nome,V,F,m,UV=None,liso=True):
    a=bpy.data.meshes.new(nome); a.from_pydata(V,[],F); a.materials.append(m)
    if UV is not None:
        l=a.uv_layers.new()
        for p in a.polygons:
            for i,v in zip(p.loop_indices,UV[p.index]): l.data[i].uv=v
    if liso: a.shade_smooth()
    o=bpy.data.objects.new(nome,a); bpy.context.scene.collection.objects.link(o); return o
def curva(P,n=9):
    # P: raio, altura; "raio, altura, q" arredonda o canto com raio q
    out=[]
    for i,p in enumerate(P):
        if len(p)<3 or i in(0,len(P)-1): out.append(p[:2]); continue
        a,b,c=[np.array(P[j][:2],float) for j in(i-1,i,i+1)]; u=(a-b); v=(c-b); q=min(p[2],np.linalg.norm(u)*.49,np.linalg.norm(v)*.49); a=b+u/np.linalg.norm(u)*q; c=b+v/np.linalg.norm(v)*q
        out+=[tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c) for t in np.linspace(0,1,n)]
    return out
def torno(P,m,ov=1,quad=2,N=128,serra=0,uv=None,y0=0,z0=0):
    """Gira o perfil. ov: achatado na profundidade; quad: 2 é redondo, mais é quadrado; serra: ranhuras da tampa; uv: (z0,z1,volta) do rótulo."""
    P=curva(P); V=[];F=[];U=[]
    for r,z in P:
        for i in range(N):
            t=2*math.pi*i/N; c,s=math.cos(t),math.sin(t); k=(abs(c)**quad+abs(s)**quad)**(-1/quad); q=r*k*(1+(serra*(1 if i%4<2 else -1) if r>.05 else 0)); V.append((q*c,q*s*ov+y0,z+z0))
    for j in range(len(P)-1):
        for i in range(N):
            a=j*N+i; b=j*N+(i+1)%N; F.append((a,b,b+N,a+N))
            if uv:
                f=lambda i,j:(((2*math.pi*i/N+math.pi*1.5)%(2*math.pi)-math.pi)/uv[2]+.5,(P[j][1]-uv[0])/(uv[1]-uv[0])); g=lambda i:i; x=[f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1)]
                if max(p[0] for p in x)-min(p[0] for p in x)>.5*2*math.pi/uv[2]: x=[(9,9)]*4
                U.append(x)
    return malha('t',V,F,m,U or None)
FONTE={'forte':f'{FT}/anton/400Regular/Anton_400Regular.ttf','pincel':f'{FT}/caveat-brush/400Regular/CaveatBrush_400Regular.ttf','fina':f'{FT}/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf','laco':f'{FT}/pacifico/400Regular/Pacifico_400Regular.ttf'}
def rotulo(nome,L,A,fundo,linhas,tinta,faixa=None,forma='faixa',volta=.37,desenho=None):
    """Rótulo com o nome do produto e nada mais. volta: parte da largura que a câmera vê."""
    W=2048; H=int(W*A/L); im=Image.new('RGB',(W,H),fundo); d=ImageDraw.Draw(im); vis=int(W*volta); cx=W//2
    if faixa:
        for y0,y1,c in faixa: d.rectangle([0,int(y0*H),W,int(y1*H)],fill=c)
    if desenho: desenho(d,W,H,cx,vis)
    n=len(linhas)
    for t,f,y,a,c in linhas:
        z=int(a*H); F=ImageFont.truetype(FONTE[f],z)
        while F.getlength(t)>vis and z>10: z=int(z*.96); F=ImageFont.truetype(FONTE[f],z)
        d.text((cx,int(y*H)),t,font=F,fill=c or tinta,anchor='mm')
    p=f'{OUT}/_{nome}.png'; im.save(p); return p
# ---------- frascos, potes e latas ----------
def frasco(n,c,tampa,texto,tinta,fundo,ov=.72,alto=2.35,larg=.62,sub=None,faixa=None,bico=True):
    s=zera(); corpo=[(.0,0),(larg*.86,0,.1),(larg,.22,.2),(larg*.94,alto*.5,.9),(larg,alto*.78,.4),(larg*.8,alto*.93,.28),(.34,alto,.1),(.30,alto+.06),(0,alto+.06)]
    torno(corpo,mat(c,.3,.5),ov); z0,z1=alto*.17,alto*.70; e=.006; g=[(r+e,z) for r,z in curva(corpo) if z0<=z<=z1]; L=2*math.pi*larg*.86; im=rotulo(n,L,z1-z0,fundo,texto,tinta,faixa)
    torno([(np.interp(z,[q[1] for q in curva(corpo)],[q[0] for q in curva(corpo)])+e,z) for z in np.linspace(z0,z1,40)],mat('#fff',.34,.35,img=im),ov,uv=(z0,z1,2*math.pi))
    t=mat(tampa,.3,.4)
    if bico: torno([(.0,alto+.02),(.37,alto+.02,.02),(.37,alto+.27,.05),(.2,alto+.36,.08),(.1,alto+.74,.03),(.06,alto+.78,.02),(0,alto+.78)],t,1,serra=0); torno([(.375,alto+.05),(.375,alto+.24)],t,1,serra=.02)
    else: torno([(0,alto+.02),(larg*.72,alto+.02,.03),(larg*.72,alto+.42,.08),(0,alto+.42)],t,ov)
    h=alto+(.8 if bico else .45); camera(s,(0,0,h/2),h*1.2)
def pote(n,c,tampa,texto,tinta,fundo,r=.95,alto=1.7,vidro=True,faixa=None,quad=2,tz=.42,conteudo=None,rt=None,des=None,zz=(.16,.80)):
    s=zera(); q=.16 if vidro else .1; corpo=[(0,0),(r*.93,0,.1),(r,.14,.12),(r,alto*.86,.16),(r*.86,alto,.08),(r*.84,alto+.1),(0,alto+.1)]
    torno(corpo,mat(c,.22 if vidro else .33,1 if vidro else .45,vidro),1,quad)
    if vidro: torno([(r*.93,.0),(r*.965,.02,.02),(r*.99,.1,.03),(r*1.0,.13)],mat('#e9eef0',.08,1,True),1,quad)
    z0,z1=alto*zz[0],alto*zz[1]; im=rotulo(n,2*math.pi*r,z1-z0,fundo,texto,tinta,faixa,desenho=des); torno([(r+.006,z) for z in np.linspace(z0,z1,6)],mat('#fff',.42,.25,img=im),1,quad,uv=(z0,z1,2*math.pi))
    R=rt or r*.96; T=mat(tampa,.32,.4); torno([(0,alto+.03),(R,alto+.03,.02),(R,alto+tz,.06),(R*.9,alto+tz+.03,.03),(0,alto+tz+.02)],T,1,quad); torno([(R*1.004,alto+.08),(R*1.004,alto+tz-.08)],T,1,quad,N=240,serra=.008)
    h=alto+tz; camera(s,(0,0,h/2),max(h*1.32,2*r*1.24),.27)
def garrafa(n,c,tampa,texto,tinta,fundo,r=.5,alto=2.1,gargalo=.17,topo=3.05,faixa=None,ov=1,quad=2,plast=False,zz=(.14,.66)):
    s=zera(); corpo=[(0,0),(r*.94,0,.06),(r,.1,.08),(r,alto*.86,.4),(gargalo*1.15,alto*1.17,.35),(gargalo,topo-.1),(0,topo-.1)]
    torno(corpo,mat(c,.12,1,True),ov,quad); z0,z1=alto*zz[0],alto*zz[1]; im=rotulo(n,2*math.pi*r,z1-z0,fundo,texto,tinta,faixa); torno([(r+.005,z) for z in np.linspace(z0,z1,6)],mat('#fff',.5,.12,img=im),ov,quad,uv=(z0,z1,2*math.pi))
    T=mat(tampa,.3,.4); g=gargalo*(1.35 if plast else 1.12); torno([(0,topo-.32),(g,topo-.32,.02),(g,topo,.04),(0,topo)],T); torno([(g*1.004,topo-.28),(g*1.004,topo-.06)],T,serra=.014); camera(s,(0,0,topo/2),topo*1.18)
def lata(n,texto,tinta,fundo,r=.8,alto=1.75,faixa=None,des=None,tampa=None):
    s=zera(); A=mat('#c9ced2',.24,0,metal=1); torno([(0,0),(r*.97,0,.02),(r*1.03,.03,.02),(r*1.03,.07,.02),(r,.11),(r,alto-.11),(r*1.03,alto-.07,.02),(r*1.03,alto-.02,.02),(r*.97,alto,.02),(r*.95,alto-.06,.02),(r*.8,alto-.06,.02),(r*.77,alto-.04,.02),(0,alto-.04)],A)
    im=rotulo(n,2*math.pi*r,alto-.24,fundo,texto,tinta,faixa,desenho=des); torno([(r+.006,z) for z in np.linspace(.12,alto-.12,6)],mat('#fff',.36,.4,img=im),uv=(.12,alto-.12,2*math.pi)); h=alto
    if tampa: torno([(0,alto-.02),(r*1.05,alto-.02,.02),(r*1.05,alto+.13,.04),(r*.9,alto+.15,.03),(r*.86,alto+.11,.02),(0,alto+.11)],mat(tampa,.35,.3)); h+=.14
    camera(s,(0,0,h/2),max(h*1.42,2*r*1.3),.36)
# ---------- sacos ----------
def saco(n,texto,tinta,fundo,faixa=None,des=None,larg=1.0,prof=.6,alto=2.1):
    """Saco de papel cheio, com a dobra em cima."""
    s=zera(); N=160; M=70; V=[];F=[];U=[]
    im=rotulo(n,2*larg,alto,fundo,texto,tinta,faixa,volta=.82,desenho=des)
    for j in range(M+1):
        z=alto*j/M; t=j/M; ch=min(1,(t/.05))**.4; topo=max(0,(t-.80)/.2); a=larg*(.96+.05*math.sin(math.pi*t))*(.9+.1*ch); b=prof*(.92+.12*math.sin(math.pi*min(1,t*1.1)))*(.86+.14*ch)*(1-topo**1.4*.94)
        for i in range(N):
            w=2*math.pi*i/N; c,q=math.cos(w),math.sin(w); k=(abs(c)**7+abs(q)**7)**(-1/7); x,y=a*k*c,b*k*q; g=noise.noise(Vector((x*2.1,y*2.1+7,z*2.1)))*.05+noise.noise(Vector((x*6,y*6,z*6)))*.012; V.append((x*(1+g*.5),y*(1+g*1.6)-0,z))
    for j in range(M):
        for i in range(N):
            a=j*N+i; b=j*N+(i+1)%N; F.append((a,b,b+N,a+N)); fr=all(V[v][1]<0.02 for v in(a,b)); U.append([((V[v][0]/larg+1)/2 if fr else .004,V[v][2]/alto) for v in F[-1]])
    malha('saco',V,F,mat('#fff',.62,.08,rel=(9,.25),img=im),U)
    # a dobra
    dobra=mat(faixa[0][2] if faixa else fundo,.6,.08); y=-.045
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y,alto-.06)); o=bpy.context.object; o.scale=(2*larg*.955,.10,.26); bpy.ops.object.transform_apply(scale=True); o.modifiers.new('b','BEVEL').width=.03; o.data.materials.append(dobra); camera(s,(0,0,alto/2),alto*1.3,.2,.3)
def fatia(n=72):
    # o contorno da fatia: base reta, topo com as duas bochechas
    P=[]
    for i in range(n):
        t=2*math.pi*i/n; c,s=math.cos(t),math.sin(t); k=(abs(c)**5+abs(s)**5)**(-1/5); x,z=.62*k*c,.58*k*s
        if z>0: x*=1+.10*math.sin(math.pi*min(1,z/.6))*(1 if z<.5 else .7); z*=1+.10*math.exp(-((abs(x)-.34)/.2)**2)
        P.append((x,z))
    return P
def pao(n,casca,miolo,texto,tinta,cores,larg=2.5):
    s=zera(); P=fatia(); N=len(P); K=15; e=larg/K
    # as fatias
    mi=mat(miolo,.85,0,rel=(38,.5)); ca=mat(casca,.7,.05,rel=(14,.35))
    for k in range(K):
        x0=-larg/2+k*e+.012; x1=x0+e-.024; g=1+.012*math.sin(k*2.3); V=[(x,p*g,z*g) for x in(x0,x0+.02,x1-.02,x1) for p,z in [(a*(.985 if x in(x0,x1) else 1),b*(.985 if x in(x0,x1) else 1)) for a,b in P]]
        F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(3) for i in range(N)]; o=malha('c',V,F,ca); malha('m',V[:N]+V[-N:],[tuple(range(N))[::-1],tuple(range(N,2*N))],mi,liso=False)
    # o plástico: envolve o pão, fecha em gomo e abre em leque
    X=np.concatenate([np.linspace(-larg/2-.06,larg/2+.04,90),larg/2+.04+np.linspace(.02,1.0,60)]); V=[];F=[];U=[]; W=2048; H=1024; M=144; Q=fatia(M); comp=X[-1]-X[0]; L=larg/2+.04
    for x in X:
        d=x-L
        if d<=0: a=1.045; r=0; f=0
        else:
            t=d/.46
            if t<1: h=t*t*(3-2*t); a=1.045*(1-h)+.10*h; r=.16*h; f=h
            else: u=(d-.46)/.52; a=.10+.36*u**.8; r=.16+.10*u; f=1
        fim=min(1,(x-X[0])/.10); a*=.90+.10*math.sqrt(max(0,1-(1-fim)**2)) if fim<1 else 1
        for i,(p,z) in enumerate(Q):
            w=2*math.pi*i/M; rug=noise.noise(Vector((x*2.6,p*2.6,z*2.6)))*.022+noise.noise(Vector((x*7,p*3,z*3+4)))*.010; g=a*(1+r*math.sin(9*w+1.5*math.sin(2*w))+.5*r*math.sin(17*w))+rug*(1 if f==0 else 1-f*.6); cx,cz=0,-.04*f; V.append((x+(.05*math.sin(5*w) if f==1 and d>.9 else 0),p*g+cx,z*g+cz))
    F=[(j*M+i,j*M+(i+1)%M,(j+1)*M+(i+1)%M,(j+1)*M+i) for j in range(len(X)-1) for i in range(M)]
    # v: 0 a 1 em volta, com a frente no meio
    ang=[1-i/M for i in range(M+1)]
    for j in range(len(X)-1):
        for i in range(M):
            v0,v1=ang[i],ang[i]-1/M; u0,u1=(X[j]-X[0])/comp,(X[j+1]-X[0])/comp; U.append([(u0,v0),(u0,v1),(u1,v1),(u1,v0)])
    im=Image.new('RGBA',(W,H),(255,255,255,0)); d=ImageDraw.Draw(im); ux=lambda x:int((x-X[0])/comp*W); a,b=ux(-larg/2+.26),ux(larg/2-.22)
    d.rectangle([0,0,a,H],fill=cores[0]); d.rectangle([b,0,W,H],fill=cores[0]); d.rectangle([a,0,a+26,H],fill=cores[1]); d.rectangle([b-26,0,b,H],fill=cores[1])
    # frente: o lado do pão virado para a câmera
    cy=int(H*(1-.555)); m=(a+b)//2; hx=int((b-a)*.40); hy=int(H*.125); d.rounded_rectangle([m-hx,cy-hy,m+hx,cy+hy],radius=hy,fill=cores[0]); d.rounded_rectangle([m-hx+12,cy-hy+12,m+hx-12,cy+hy-12],radius=hy-12,outline=cores[1],width=7)
    z=int(hy*1.35); Ft=ImageFont.truetype(FONTE['laco'],z)
    while Ft.getlength(texto)>hx*1.66: z-=3; Ft=ImageFont.truetype(FONTE['laco'],z)
    d.text((m,cy-6),texto,font=Ft,fill=tinta,anchor='mm'); p=f'{OUT}/_{n}.png'; im.save(p)
    m=bpy.data.materials.new('saco'); m.use_nodes=True; nd=m.node_tree.nodes; k=m.node_tree.links; B=nd['Principled BSDF']; B.inputs['Roughness'].default_value=.22; B.inputs['Coat Weight'].default_value=.5; t=nd.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(p); k.new(t.outputs[0],B.inputs['Base Color'])
    q=nd.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=5; q.inputs['Detail'].default_value=4; q.inputs['Distortion'].default_value=1.2; bu=nd.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=.06; k.new(q.outputs[0],bu.inputs['Height']); k.new(bu.outputs[0],B.inputs['Normal'])
    tr=nd.new('ShaderNodeBsdfTransparent'); gl=nd.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.12; k.new(bu.outputs[0],gl.inputs['Normal']); fr=nd.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; k.new(bu.outputs[0],fr.inputs['Normal']); j=nd.new('ShaderNodeMixShader'); k.new(fr.outputs[0],j.inputs[0]); k.new(tr.outputs[0],j.inputs[1]); k.new(gl.outputs[0],j.inputs[2])
    o=nd.new('ShaderNodeMixShader'); k.new(t.outputs[1],o.inputs[0]); k.new(j.outputs[0],o.inputs[1]); k.new(B.outputs[0],o.inputs[2]); k.new(o.outputs[0],nd['Material Output'].inputs['Surface']); malha('saco',V,F,m,U)
    # o fecho
    y=[(.17,-.05),(.17,.05)]; o=torno([(.175,-.045),(.19,-.045,.01),(.19,.045,.01),(.175,.045)],mat(cores[1],.35,.3)); o.rotation_euler=(0,math.pi/2,0); o.location=(L+.46,0,-.04); camera(s,(.36,0,-.02),4.0,.36,-.42)
K='#fff'
T=lambda t,y,a,c=None,f='forte':(t,f,y,a,c)
LISTA={
 'ketchup':lambda n:frasco(n,'#c8140f','#f4f4f2',[T('KETCHUP',.5,.30)],'#c8140f','#ffffff',faixa=[(0,.14,'#c8140f'),(.14,.17,'#1f7a3a'),(.83,.86,'#1f7a3a'),(.86,1,'#c8140f')]),
 'mostarda':lambda n:frasco(n,'#f2b705','#c8140f',[T('MOSTARDA',.5,.30)],'#6b3a00','#ffe680',faixa=[(0,.13,'#f2b705'),(.13,.16,'#6b3a00'),(.84,.87,'#6b3a00'),(.87,1,'#f2b705')]),
 'maionese':lambda n:pote(n,'#fbf5e4','#1c4fa8',[T('MAIONESE',.5,.34)],'#ffffff','#1c4fa8',r=.86,alto=1.75,faixa=[(0,.12,'#f7d23c'),(.88,1,'#f7d23c')]),
 'barbecue':lambda n:frasco(n,'#4a1408','#17110f',[T('BARBECUE',.5,.30)],'#ffb23e','#241410',faixa=[(0,.05,'#ffb23e'),(.95,1,'#ffb23e')]),
 'shoyu':lambda n:garrafa(n,('#2a0f08','#0d0403'),'#c8140f',[T('SHOYU',.5,.36)],'#c8140f','#fbf3df',r=.56,alto=1.7,topo=2.55,faixa=[(0,.1,'#c8140f'),(.9,1,'#c8140f')]),
 'saladam':lambda n:garrafa(n,('#f1e3b4','#c9b064'),'#2f7d3b',[T('MOLHO',.34,.24),T('PARA SALADA',.66,.17)],'#ffffff','#2f7d3b',r=.54,alto=1.8,topo=2.6,gargalo=.24),
 'vinagre':lambda n:garrafa(n,('#2b0d12','#0c0406'),'#1b1b1b',[T('VINAGRE',.40,.22),T('BALSÂMICO',.68,.16)],'#5a1020','#f3e8d2',r=.42,alto=2.0,topo=3.2,faixa=[(0,.05,'#b58a3a'),(.95,1,'#b58a3a')]),
 'oleo':lambda n:garrafa(n,('#ffd94a','#d99a08'),'#f2b705',[T('ÓLEO',.5,.36)],'#ffffff','#1f7a3a',r=.5,alto=2.1,topo=3.0,plast=True,faixa=[(0,.06,'#f7d23c'),(.94,1,'#f7d23c')]),
 'azeite':lambda n:garrafa(n,('#5d6d14','#1f2a06'),'#22300c',[T('AZEITE',.42,.26),T('EXTRAVIRGEM',.70,.13)],'#3d4a10','#f6efd6',r=.45,alto=2.1,topo=3.2,faixa=[(0,.05,'#b58a3a'),(.95,1,'#b58a3a')]),
 'dende':lambda n:garrafa(n,('#f0620a','#a42a02'),'#1f7a3a',[T('DENDÊ',.5,.32)],'#a42a02','#fff2d6',r=.47,alto=2.0,topo=2.9,faixa=[(0,.06,'#1f7a3a'),(.94,1,'#1f7a3a')]),
 'mel':lambda n:pote(n,('#f7a313','#a94e02'),'#f7c531',[T('Mel',.5,.52,f='laco')],'#8a4300','#fff0c2',r=.84,alto=1.6,quad=3.2,faixa=[(0,.05,'#8a4300'),(.95,1,'#8a4300')]),
 'pas':lambda n:pote(n,'#c98a45','#c8140f',[T('PASTA DE',.30,.22),T('AMENDOIM',.64,.36)],'#5a2c0a','#ffe2ab',r=.88,alto=1.75,faixa=[(0,.05,'#c8140f'),(.95,1,'#c8140f')]),
 'cremec':lambda n:pote(n,'#4b2311','#f4f4f2',[T('CREME DE',.30,.22),T('AVELÃ',.64,.40)],'#ffffff','#7a3a17',r=.88,alto=1.65,faixa=[(0,.05,'#e9c08a'),(.95,1,'#e9c08a')]),
 'docel':lambda n:pote(n,'#b4662a','#f1e3c8',[T('Doce de leite',.5,.44,f='laco')],'#7a3a10','#fff3dc',r=.88,alto=1.5,faixa=[(0,.06,'#7a3a10'),(.94,1,'#7a3a10')]),
 'requeijao':lambda n:pote(n,'#fbf8ee','#c8140f',[T('REQUEIJÃO',.5,.42)],'#ffffff','#c8140f',r=.72,alto=1.75,tz=.2,rt=.76,zz=(.30,.70),faixa=[(0,.07,'#1c4fa8'),(.93,1,'#1c4fa8')]),
 'creamc':lambda n:pote(n,'#f5f6f8','#1c4fa8',[T('CREAM CHEESE',.5,.42)],'#ffffff','#2a63c4',r=1.15,alto=.95,vidro=False,tz=.2,rt=1.2,zz=(.12,.88)),
 'margarina':lambda n:pote(n,'#ffd84a','#f7c531',[T('MARGARINA',.5,.46)],'#1f7a3a','#fff4b8',r=1.2,alto=.95,vidro=False,tz=.2,rt=1.25,zz=(.12,.88)),
 'condensado':lambda n:lata(n,[T('LEITE',.34,.24),T('CONDENSADO',.66,.26)],'#ffffff','#1c4fa8',faixa=[(0,.08,'#f4ead2'),(.92,1,'#f4ead2')],r=.76,alto=1.6),
 'cremel':lambda n:lata(n,[T('CREME',.34,.26),T('DE LEITE',.66,.24)],'#1c4fa8','#ffffff',faixa=[(0,.1,'#c8140f'),(.9,1,'#c8140f')],r=.84,alto=1.35),
 'leitepo':lambda n:lata(n,[T('LEITE',.36,.27),T('EM PÓ',.68,.27)],'#ffffff','#f2b705',faixa=[(0,.08,'#c8140f'),(.92,1,'#c8140f')],r=.84,alto=1.95,tampa='#f4f4f2'),
 'atumlata':lambda n:lata(n,[T('ATUM',.5,.56)],'#ffffff','#1c4fa8',r=1.05,alto=.95,faixa=[(0,.1,'#f7c531'),(.9,1,'#f7c531')]),
 'sardinhal':lambda n:lata(n,[T('SARDINHA',.5,.5)],'#ffffff','#c8140f',r=1.05,alto=.95,faixa=[(0,.1,'#f4ead2'),(.9,1,'#f4ead2')]),
 'cacau':lambda n:lata(n,[T('CACAU',.40,.30),T('EM PÓ',.70,.18)],'#ffd9a0','#4b2311',faixa=[(0,.05,'#d08a3c'),(.95,1,'#d08a3c')],r=.76,alto=1.85,tampa='#2b130a'),
 'achocp':lambda n:pote(n,'#e0261c','#1c4fa8',[T('ACHOCOLATADO',.5,.36)],'#ffe680','#e0261c',r=.84,alto=2.0,vidro=False,faixa=[(0,.1,'#f7c531'),(.9,1,'#f7c531')]),
 'whey':lambda n:pote(n,'#17181a','#17181a',[T('WHEY',.42,.42),T('PROTEIN',.76,.16,'#ff9d2e')],'#ffffff','#26282c',r=1.02,alto=2.15,vidro=False,faixa=[(0,.05,'#ff9d2e'),(.95,1,'#ff9d2e')],zz=(.1,.86)),
 'proteina':lambda n:pote(n,'#1f5a34','#1f5a34',[T('PROTEÍNA',.42,.32),T('VEGANA',.74,.18,'#bfe36b')],'#ffffff','#2b7446',r=1.02,alto=2.15,vidro=False,faixa=[(0,.05,'#bfe36b'),(.95,1,'#bfe36b')],zz=(.1,.86)),
 'hiper':lambda n:pote(n,'#8f1212','#17181a',[T('HIPER',.40,.36),T('CALÓRICO',.74,.22,'#ffd84a')],'#ffffff','#17181a',r=1.12,alto=2.2,vidro=False,faixa=[(0,.05,'#e0261c'),(.95,1,'#e0261c')],zz=(.1,.86)),
 'malto':lambda n:pote(n,'#f4f5f7','#2f8fd8',[T('MALTO',.36,.32),T('DEXTRINA',.70,.24)],'#ffffff','#2f8fd8',r=.86,alto=1.6,vidro=False),
 'melado':lambda n:pote(n,('#5a1d08','#1c0702'),'#e8c98f',[T('Melado',.5,.48,f='laco')],'#4a1a06','#f3dcae',r=.84,alto=1.6,quad=3.2,faixa=[(0,.05,'#4a1a06'),(.95,1,'#4a1a06')]),
 'ghee':lambda n:pote(n,('#ffd45a','#d99a1c'),'#c9a24a',[T('Ghee',.5,.50,f='laco')],'#8a5a00','#fff6dc',r=.88,alto=1.45),
 'oleoc':lambda n:pote(n,'#f6f4ec','#6b4a2a',[T('ÓLEO',.32,.28),T('DE COCO',.68,.28)],'#ffffff','#3f8f5a',r=.88,alto=1.55),
 'extrato':lambda n:lata(n,[T('EXTRATO',.36,.26),T('DE TOMATE',.68,.20)],'#ffffff','#c8140f',r=.72,alto=1.55,faixa=[(0,.08,'#1f7a3a'),(.92,1,'#1f7a3a')]),
 'molhot':lambda n:pote(n,'#b81c0c','#1f7a3a',[T('MOLHO',.34,.28),T('DE TOMATE',.68,.22)],'#c8140f','#fff6e2',r=.78,alto=1.95,faixa=[(0,.05,'#1f7a3a'),(.95,1,'#1f7a3a')]),
 'creat':lambda n:pote(n,'#f4f5f7','#17181a',[T('CREATINA',.5,.34)],'#ffffff','#17181a',r=.86,alto=1.5,vidro=False,faixa=[(0,.07,'#3a8bff'),(.93,1,'#3a8bff')]),
 'colageno':lambda n:pote(n,'#f4f5f7','#e85d9a',[T('COLÁGENO',.5,.34)],'#ffffff','#e85d9a',r=.86,alto=1.6,vidro=False),
 'albumina':lambda n:pote(n,'#f4f5f7','#f2b705',[T('ALBUMINA',.5,.34)],'#17181a','#ffd84a',r=.86,alto=1.6,vidro=False),
 'farinha':lambda n:saco(n,[T('FARINHA',.46,.15),T('DE TRIGO',.60,.09)],'#1c4fa8','#fbf7ec',faixa=[(0,.24,'#1c4fa8'),(.24,.255,'#f2b705'),(.90,1,'#1c4fa8')]),
 'acucar':lambda n:saco(n,[T('AÇÚCAR',.53,.17)],'#ffffff','#2a8fd8',faixa=[(0,.22,'#ffffff'),(.90,1,'#ffffff')]),
 'pao':lambda n:pao(n,'#c98440','#f8ecd0','Pão de forma','#ffffff',('#d62518','#ffd23c')),
 'paoI':lambda n:pao(n,'#8a5226','#c99a64','Pão integral','#ffffff',('#2f7d3b','#f0c35a')),
}
if __name__=='__main__':
    for n in sys.argv[2:] or LISTA:
        LISTA[n](n); s=bpy.context.scene; s.render.filepath=f'{OUT}/{n}.png'; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; bpy.ops.render.render(write_still=True)
