"""Procura o que atravessa o corpo: barra dentro da perna, banco dentro das costas, braço dentro do tronco.
Uso: colide_esporte.py [esportes]. Diz o ponto do movimento, a parte do corpo, a peça e quantos milímetros entrou. O estofado cede até 45 mm; o resto, até 14."""
import sys,json; sys.path.insert(0,'.')
from frame import *; import moves,gear,esporte,gestos; from mathutils import Vector as V
clear(); m=Man(); studio(64,1); gestos.materiais(); ids=sys.argv[1].split(',') if len(sys.argv)>1 else [e['id'] for e in json.load(open('cat.json'))]
N=[g.name for g in m.ob.vertex_groups]; W=np.zeros((len(m.ob.data.vertices),len(N)),np.float32)
for v in m.ob.data.vertices:
    for g in v.groups: W[v.index,g.group]=g.weight
W[:,N.index('volume')]=0; dono=np.array([n.split('_')[0]+('_'+n[-1] if n[-2:] in('_l','_r') else '') for n in N])[W.argmax(1)]
mao=np.array([d.split('_')[0] in('hand','index','middle','ring','pinky','thumb') for d in dono]); fino=np.arange(len(dono))%3==0; quem=np.where(fino&~mao)[0]; parte=dono[quem]
tronco=np.isin([d.split('_')[0] for d in parte],['pelvis','spine','neck','head'])
FOLGA=dict(pad=.045)
def dentro(k,o,P):
    """Quanto cada ponto entrou na peça, em metros (negativo é fora)."""
    M=np.array(o.matrix_world.inverted()); q=P@M[:3,:3].T+M[:3,3]; b=np.array(o.bound_box); lo,hi=b.min(0),b.max(0); s=np.array(o.matrix_world.to_scale())
    if k.startswith(('cyl','torno')): r=hi[0]; return np.minimum(r-np.hypot(q[:,0],q[:,1]),np.minimum(q[:,2]-lo[2],hi[2]-q[:,2])*s[2])
    if k.startswith('placa'): # recortada: a caixa em volta dela tem vazios, então vale a distância até a peça de verdade
        d=np.minimum(q-lo,hi-q).min(1)
        for j in np.where(d>.01)[0]: _,c,n,_=o.closest_point_on_mesh(V(q[j])); v=V(q[j])-c; d[j]=-v.length if v.dot(n)>0 else v.length
        return d
    if k.startswith('ball'): return (1-np.linalg.norm(q/hi,axis=1))*hi.min()*s.min()
    return np.minimum(q-lo,hi-q).min(1)
def tubo(o,P):
    pts=[V(p.co[:3]) for p in o.data.splines[0].points]; r=o.data.bevel_depth; d=np.full(len(P),9.)
    for a,b in zip(pts,pts[1:]):
        a,b=np.array(a),np.array(b); e=b-a; u=np.clip((P-a)@e/max(e@e,1e-9),0,1)[:,None]; d=np.minimum(d,np.linalg.norm(P-a-e*u,axis=1))
    return r-d
ruins=0
for n in ids:
    M=moves.M[n]; g=gear.Gear(); pior={}
    for i in range(16):
        t=i/16; setup(M,t,g,m); bpy.context.view_layer.update(); e=m.ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); co=np.empty(len(e.data.vertices)*3,np.float32); e.data.vertices.foreach_get('co',co); P=co.reshape(-1,3)[quem].astype(float)
        for k in [k for k in g.used if not(k.startswith('ball') and n in('boxe','muay-thai','judo'))]:
            mt=k.split('_')[-1] if not k.startswith(('ball','torno')) else 'x'; d=tubo(g.o[k],P) if k.startswith('tube') else dentro(k,g.o[k],P); j=int(d.argmax())
            if d[j]>FOLGA.get(mt,.014) and mt not in('wire',): c=(parte[j],k.split('_')[0].rstrip('0123456789')+' '+mt); pior[c]=max(pior.get(c,(0,0,())),(round(float(d[j])*1000),round(t*esporte.E[n]['D'],2),tuple(round(float(x),2) for x in(P[j][0],-P[j][1],P[j][2]))))
        for q in 'lr': # o antebraço e a mão dentro do tronco
            a,b=np.array(m.elbow[q]),np.array(m.X['hand_'+q]); T=P[tronco]; c=np.array([m.X['spine_01'],m.X['spine_02'],m.X['spine_03'],m.X['head']])
            for u in(.35,.65,1.):
                x=a+(b-a)*u; j=np.argsort(np.linalg.norm(T-x,axis=1))[:12]; w=T[j].mean(0); ctr=c[np.argmin(np.linalg.norm(c-x,axis=1))]; f=np.linalg.norm(w-ctr)-np.linalg.norm(x-ctr)
                if f>.012 and np.linalg.norm(w-x)<.12: z=(f'antebraço_{q}','tronco'); pior[z]=max(pior.get(z,(0,0,())),(round(f*1000),round(t*esporte.E[n]['D'],2),tuple(round(float(y),2) for y in(x[0],-x[1],x[2]))))
        piso=float(P[:,2].min())
        if piso<-.014: k=int(P[:,2].argmin()); z=(parte[k],'chão'); pior[z]=max(pior.get(z,(0,0,())),(round(-piso*1000),round(t*esporte.E[n]['D'],2),()))
        ar=min(piso,pior.pop('ar',9)); pior['ar']=ar
    ar=pior.pop('ar')
    if .014<ar<.15: pior[('corpo','ar, nunca encosta no chão: folga')]=(round(ar*1000),0.,())
    [bpy.data.objects.remove(o) for o in g.o.values()]
    if pior: ruins+=1; print(f'{n}: '+'; '.join(f'{a} em {b} {v[0]} mm t{v[1]} {v[2]}' for (a,b),v in sorted(pior.items(),key=lambda x:-x[1][0])[:6]),flush=True)
print('nada atravessa' if not ruins else f'{ruins} para olhar')
