"""Materiais, luz e as duas imagens de cada quadro: o corpo em cinza e a máscara do que acende."""
import bpy, math, numpy as np
from man import *; import gear
MODE=[]
def mk(name,color,rough=.5,metal=0,body=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links.new; b=N['Principled BSDF']; out=N['Material Output']
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Base Color'].default_value=(*color,1)
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(0,0,0,1); mix=N.new('ShaderNodeMixShader'); mode=N.new('ShaderNodeValue'); MODE.append(mode.outputs[0])
    L(mode.outputs[0],mix.inputs[0]); L(b.outputs[0],mix.inputs[1]); L(em.outputs[0],mix.inputs[2]); L(mix.outputs[0],out.inputs[0])
    if body:
        def step(attr,lo,hi,a=0.,c=1.):
            n=N.new('ShaderNodeAttribute'); n.attribute_name=attr; r=N.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs[1].default_value=lo; r.inputs[2].default_value=hi; r.inputs[3].default_value=a; r.inputs[4].default_value=c; L(n.outputs['Fac'],r.inputs[0]); return r.outputs[0]
        def mixc(fac,a,c):
            x=N.new('ShaderNodeMixRGB'); L(fac,x.inputs[0]) if not isinstance(fac,float) else None
            for k,v in((1,a),(2,c)): L(v,x.inputs[k]) if not isinstance(v,tuple) else setattr(x.inputs[k],'default_value',(*v,1))
            return x.outputs[0]
        skin=mixc(step('line',0,.0075),tuple(c*.45 for c in color),color); skin=mixc(step('shorts',-.0012,.0012),skin,(.035,.038,.045)); skin=mixc(step('eye',.4,.6),skin,(.55,.55,.55)); L(skin,b.inputs['Base Color'])
        cr=N.new('ShaderNodeCombineColor'); L(step('lit',-.0045,-.002),cr.inputs[0]); L(step('lit2',-.0045,-.002),cr.inputs[1])
        L(cr.outputs[0],em.inputs[0])
    return m
def studio(res,samples):
    sc=scene(res,samples); bpy.data.worlds['w'].node_tree.nodes['Background'].inputs[1].default_value=.20
    gear.mats(dict(metal=mk('metal',(.62,.64,.68),.28,.75),rubber=mk('rubber',(.085,.09,.10),.45),pad=mk('pad',(.10,.105,.12),.55),frame=mk('frame',(.33,.35,.39),.4,.3),wire=mk('wire',(.6,.62,.66),.4),band=mk('band',(.75,.77,.8),.5),body=mk('body',(.33,.34,.365),.46,0,True)))
    return sc
class Rig:
    """Luz e câmera giram juntas: a luz principal sempre vem do lado de quem olha."""
    def __init__(self):
        self.l=[light('k',(0,0,0),120,.8),light('f',(0,0,0),18,2),light('r',(0,0,0),150,.7),light('r2',(0,0,0),70,.7)]; self.c=camera((0,-8,1),(0,0,1),ortho=2)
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
    sc.cycles.samples=8 if mask else SAMPLES[0]; sc.cycles.use_denoising=not mask; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
SAMPLES=[14]
