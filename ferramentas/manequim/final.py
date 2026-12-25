"""Render final. Uso: final.py parte/partes [ids]. Quadros e máscaras em out/<id>/."""
import sys,os,json; sys.path.insert(0,'.'); from frame import *; import moves,gear; from bake import Baked
k,n=map(int,sys.argv[1].split('/')); cat={e['id']:e for e in json.load(open('cat.json'))}
names=(sys.argv[2].split(',') if len(sys.argv)>2 else list(cat)); N=int(os.environ.get('N','16')); RES=int(os.environ.get('RES','600'))
names=names[k::n]; clear(); m=Man(); sc=studio(RES,8); sc.render.threads_mode='FIXED'; sc.render.threads=1; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','12')); B=Baked(m)
for nm in names:
    d=f'out/{nm}'; os.makedirs(d,exist_ok=True)
    if os.path.exists(f'{d}/ok'): continue
    M=moves.M[nm]; g=gear.Gear(); span,ctr,fr=frame(M,m,g,rig); e=cat[nm]; m.ob.hide_render=True; B.light([e['p']],e['s'])
    Q=M.get('ciclo',N)
    for i in range(Q):
        setup(M,i/Q if 'ciclo' in M else i/(N-1),g,m); B.pose(); rig.aim(M['az'],M['el'],ctr,span); shot(os.path.abspath(f'{d}/b{i:02}.png')); shot(os.path.abspath(f'{d}/m{i:02}.png'),True)
    for o in g.o.values(): bpy.data.objects.remove(o)
    open(f'{d}/ok','w').write(str(span)); print(nm,'pronto',flush=True)
