"""Materiais, luz e as duas imagens de cada quadro: o corpo em cinza e a máscara do que acende."""
import bpy, math, os, numpy as np
from man import *; import gear
MODE=[]
def mk(name,color,rough=.5,metal=0,body=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links.new; b=N['Principled BSDF']; out=N['Material Output']
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Base Color'].default_value=(*color,1)
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(0,0,0,1); mix=N.new('ShaderNodeMixShader'); mode=N.new('ShaderNodeValue'); MODE.append(mode.outputs[0])
    L(mode.outputs[0],mix.inputs[0]); L(b.outputs[0],mix.inputs[1]); L(em.outputs[0],mix.inputs[2]); L(mix.outputs[0],out.inputs[0])
    if body:
        def tex(im): t=N.new('ShaderNodeTexImage'); t.image=im; return t
        PELE.start(); c=tex(PELE.cor); h=tex(PELE.alt); lit=tex(PELE.lit)
        bp=N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=1; bp.inputs['Strength'].default_value=1; L(h.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
        # a silhueta escurece, como num desenho a carvão: separa o corpo do fundo claro
        lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; r=N.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs[1].default_value=.55; r.inputs[2].default_value=1.; r.inputs[3].default_value=1.; r.inputs[4].default_value=BORDA; L(lw.outputs['Facing'],r.inputs[0])
        x=N.new('ShaderNodeVectorMath'); x.operation='SCALE'; L(c.outputs[0],x.inputs[0]); L(r.outputs[0],x.inputs[3]); L(x.outputs[0],b.inputs['Base Color']); L(lit.outputs[0],em.inputs[0]); aov=N.new('ShaderNodeOutputAOV'); aov.aov_name='lit'; L(lit.outputs[0],aov.inputs['Color']); b.inputs['Specular IOR Level'].default_value=.22
    return m
BORDA=.30
class Pele:
    """As texturas do corpo; light() troca o que acende e deixa a cor passar pelo short."""
    def start(self):
        z=np.load(AN+'pele.npz'); g=lambda a:np.clip(a,0,1)**(1/2.2); self.vest,self.nu,self.lab,self.carne,self.pano=g(z['cor']),g(z['nu']),z['lab'],z['carne'],z['pano']; a=z['alt']; S=len(a); self.S=S
        self.NM=[str(x) for x in np.load(AN+'campos.npz')['NM']]
        def im(n,s,f): i=bpy.data.images.new(n,s,s,float_buffer=f,is_data=f); return i
        self.alt=im('alt',S,True); self.put(self.alt,a.astype(np.float32)); self.cor=im('cor',S,False); self.lit=im('lit',S,False); self.lit.colorspace_settings.name='Non-Color'
    def put(self,i,a):
        b=np.ones((self.S,self.S,4),np.float32); b[...,:3]=a[...,None] if a.ndim==2 else a; i.pixels.foreach_set(b[::-1].ravel()); i.update()
    def nova(self):
        """O Cycles guarda as texturas entre um desenho e outro. Sem imagens novas, continuaria acendendo o músculo do exercício anterior."""
        for n in('cor','lit'):
            a=getattr(self,n); b=a.copy(); setattr(self,n,b); [setattr(q,'image',b) for m in bpy.data.materials if m.node_tree for q in m.node_tree.nodes if q.type=='TEX_IMAGE' and q.image==a]; bpy.data.images.remove(a)
    def light(self,p,s):
        ms=[]
        for g in(p,s):
            lut=np.zeros(256,np.float32); [lut.__setitem__(self.NM.index(n),1) for k in g for n in GRUPO[k]]; ms.append(lut[self.lab]*self.carne)
        # a malha do short é fina: o músculo aceso aparece por baixo dela, mais escuro, e o short nunca some
        k=np.maximum(*ms); self.nova(); self.put(self.cor,self.vest*(1-k)+self.nu*(1-self.pano*.38)*k); self.put(self.lit,np.stack([ms[0],ms[1],np.zeros_like(k)],-1))
    def corpo(self):
        """Para o mapa do corpo: o short fica mais claro, para a cor do glúteo e da coxa aparecer através dele."""
        self.put(self.cor,self.vest*(1-self.pano)+(self.nu*.34+.20)*self.pano)
PELE=Pele()
def studio(res,samples):
    sc=scene(res,samples); bpy.data.worlds['w'].node_tree.nodes['Background'].inputs[1].default_value=.17
    gear.mats(dict(metal=mk('metal',(.50,.52,.56),.28,.75),rubber=mk('rubber',(.085,.09,.10),.45),pad=mk('pad',(.10,.105,.12),.55),frame=mk('frame',(.17,.18,.205),.42,.3),aco=mk('aco',(.40,.42,.46),.36,.35),pino=mk('pino',(.86,.20,.10),.4),wire=mk('wire',(.6,.62,.66),.4),band=mk('band',(.75,.77,.8),.5),body=mk('body',(.33,.34,.365),.46,0,True)))
    return sc
class Rig:
    """Luz e câmera giram juntas: a luz principal sempre vem do lado de quem olha."""
    def __init__(self):
        self.l=[light('k',(0,0,0),148,.8),light('f',(0,0,0),13,2),light('r',(0,0,0),62,.7),light('r2',(0,0,0),30,.7)]; self.c=camera((0,-8,1),(0,0,1),ortho=2)
    def aim(self,az,el,center,span):
        """az: 0 de frente, 90 do lado direito da imagem, 180 de costas."""
        c=Vector(center); R=Matrix.Rotation(math.radians(az),3,'Z')
        def at(x,y,z): return c+R@Vector((x,y,z))
        def go(o,p): o.location=p; o.rotation_euler=(c-p).to_track_quat('-Z','Y').to_euler()
        e=math.radians(el); go(self.c,at(0,-9*math.cos(e),9*math.sin(e))); self.c.data.ortho_scale=span
        go(self.l[0],at(-1.7,-2.2,2.4)); go(self.l[1],at(2.6,-2.2,.4)); go(self.l[2],at(2.0,2.2,1.8)); go(self.l[3],at(-2.2,2.0,1.0))
    def project(self,pts,az,el):
        R=np.array(Matrix.Rotation(math.radians(az),3,'Z')); e=math.radians(el); q=np.asarray(pts)@R; return np.stack([q[:,0],q[:,2]*math.cos(e)+q[:,1]*math.sin(e)],1)
def shot(path,mask=False):
    sc=bpy.context.scene
    for m in MODE: m.default_value=1. if mask else 0.
    sc.cycles.samples=8 if mask else SAMPLES[0]; sc.cycles.max_bounces=0 if mask else 3; sc.cycles.seed=int(mask); sc.cycles.use_denoising=not mask; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def dupla(corpo,masc):
    """Corpo e máscara de um desenho só: o que acende sai em um canal à parte, com as mesmas amostras do corpo."""
    import OpenEXR; from PIL import Image
    sc=bpy.context.scene; vl=bpy.context.view_layer
    if 'lit' not in [a.name for a in vl.aovs]: a=vl.aovs.add(); a.name='lit'; a.type='COLOR'
    for m in MODE: m.default_value=0.
    f=masc+'.exr'; im=sc.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; sc.cycles.samples=SAMPLES[0]; sc.cycles.max_bounces=3; sc.cycles.seed=0; sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=False; sc.render.filepath=f; bpy.ops.render.render(write_still=True)
    with OpenEXR.File(f) as x: C={k:np.asarray(v.pixels,np.float32) for p in x.parts for k,v in p.channels.items()}
    os.remove(f); srgb=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,1e-8,None)**(1/2.4)-.055); c=C['ViewLayer.Combined']; l=C['ViewLayer.lit']
    a=c[...,3:]; u8=lambda v:(np.clip(v,0,1)*255+.5).astype(np.uint8); un=lambda v:v/np.maximum(a,1e-4)
    Image.fromarray(np.concatenate([u8(srgb(un(c[...,:3]))),u8(a)],-1),'RGBA').save(corpo); Image.fromarray(np.concatenate([u8(srgb(un(l[...,:3]))),u8(a)],-1),'RGBA').save(masc)
SAMPLES=[14]
