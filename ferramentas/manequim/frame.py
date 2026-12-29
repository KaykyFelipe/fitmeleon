from look import *; import math
def setup(M,t,g,m):
    m.solve(M['pose'](t)); l,r=m.grip['l'],m.grip['r']; m.gripfu=(-l[1],l[2]); b=m.X['spine_03']+m.R['spine_03']@(m.head['neck_01']-m.head['spine_03'])+m.R['spine_03']@np.array([0,.085,-.06]); m.barpos=(-b[1],b[2])
    g.begin(); g.sobe=t; M['gear'](g,m,t); g.end()
    if M.get('claro'): # a torre fica entre a luz e o corpo: ali, o aparelho não faz sombra
        for o in g.o.values(): o.visible_shadow=False
def frame(M,m,g,rig,er=[],ts=[i/15 for i in range(16)]):
    """Enquadra corpo e aparelho em todos os quadros; devolve também quanto o corpo ocupa."""
    if 'ciclo' in M: n_=M.get('fino',8); ts=[i/n_ for i in range(n_)]
    B=[];G=[]
    for t in ts:
        setup(M,t,g,m); bpy.context.view_layer.update(); er.append((m.err['l'],m.err['r'],round(m.tw['l'])))
        dg=bpy.context.evaluated_depsgraph_get(); ob=m.ob.evaluated_get(dg); me=ob.to_mesh(); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); B.append(co.reshape(-1,3)[::7].astype(float)); ob.to_mesh_clear()
        for k in g.used:
            o=g.o[k]; W=np.array(o.matrix_world); c=np.array([[*v,1] for v in o.bound_box]); G.append((c@W.T)[:,:3])
    pb=rig.project(np.concatenate(B),M['az'],M['el']); pa=np.concatenate([pb]+([rig.project(np.concatenate(G),M['az'],M['el'])] if G else []))
    lo,hi=pa.min(0),pa.max(0); span=max(hi-lo)*1.03; bl,bh=pb.min(0),pb.max(0); c=(lo+hi)/2
    if hi[1]-lo[1]<span: c[1]=lo[1]+span/2/1.03 if (hi[1]-lo[1])>.72*span else c[1]
    R=np.array(Matrix.Rotation(math.radians(M['az']),3,'Z')); e=math.radians(M['el']); ctr=R@np.array([c[0],0,0])+np.array([0,0,1])*(c[1]/math.cos(e))
    return span,tuple(ctr),max(bh-bl)/span
