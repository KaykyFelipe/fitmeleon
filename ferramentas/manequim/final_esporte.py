"""Quadros finais dos esportes: final_esporte.py nome1,nome2. Guarda em out/esp-<nome>/ os 32 quadros, o quadro parado e o ritmo."""
import sys,os,json; sys.path.insert(0,'.')
from frame import *; import moves,gear,esporte,gestos; from PIL import Image; from bake import Baked
PARADO=dict(futebol=.915,volei=.93,basquete=.97,handebol=.80,tenis=1.0,badminton=.99,boxe=.74,judo=1.63,carate=.8,natacao=.47,surfe=1.3,remo=.86,ioga=3.,skate=.80,danca=.60); PARADO['tenis-de-mesa']=.80; PARADO['muay-thai']=.92
clear(); m=Man(); sc=studio(int(os.environ.get('RES','600')),8); gestos.materiais(); sc.render.threads_mode='FIXED'; sc.render.threads=1; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','10')); BK=Baked(m)
def funde(d,f,u,t1):
    """O fim se desfaz no começo: no judô, o parceiro acabou no chão e a volta recomeça em pé."""
    for q,t in(('fim',t1),('ini',0.)):
        if not os.path.exists(f'{d}/{q}m.png'): setup(M,t,g,m); BK.pose(); rig.aim(M['az'],M['el'],ctr,span); dupla(*[os.path.abspath(f'{d}/{q}{x}.png') for x in 'bm'])
    u=u*u*(3-2*u)
    for x,s in zip('bm',f):
        a,b=[np.asarray(Image.open(f'{d}/{q}{x}.png').convert('RGBA'),float) for q in('fim','ini')]; al=a[...,3:]*(1-u)+b[...,3:]*u; c=(a[...,:3]*a[...,3:]*(1-u)+b[...,:3]*b[...,3:]*u)/np.maximum(al,1e-6); Image.fromarray(np.concatenate([c,al],-1).round().clip(0,255).astype(np.uint8),'RGBA').save(s)
for nm in sys.argv[1].split(','):
    d=f'out/esp-{nm}'; os.makedirs(d,exist_ok=True); M=moves.M[nm]; e=esporte.E[nm]; g=gear.Gear(); m.ob.hide_render=False
    ts,ritmo=esporte.instantes(M['pose'],e['D'],e['Q'],fim=e.get('fim')); json.dump(dict(D=e['D'],Q=e['Q'],ts=ts,ritmo=ritmo),open(f'{d}/ritmo.json','w'))
    span,ctr,fr=frame(M,m,g,rig); p0=PARADO[nm]/e['D']; sp0,c0,_=frame(M,m,g,rig,ts=[p0]); m.ob.hide_render=True; BK.light([e['p']],e['s'])
    for i,t in list(enumerate(ts))+[(99,p0)]:
        f=[os.path.abspath(f'{d}/{x}{i:02}.png') for x in 'bm']
        if all(map(os.path.exists,f)): continue
        if e.get('fim') and i!=99 and e['fim'][0]<t*e['D']<e['fim'][1]: funde(d,f,(t*e['D']-e['fim'][0])/(e['fim'][1]-e['fim'][0]),e['fim'][0]/e['D']); continue
        setup(M,t,g,m); BK.pose(); rig.aim(M['az'],M['el'],*((c0,sp0) if i==99 else (ctr,span))); dupla(*f)
    for o in g.o.values(): bpy.data.objects.remove(o)
    gestos.mostra(m,False)
    open(f'{d}/ok','w').write(f'{span} {fr}'); print('PRONTO',nm,round(span,2),flush=True)
