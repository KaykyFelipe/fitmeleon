"""Render final. Uso: final.py [ids]. Quadros e máscaras em out/<id>/. Vários ao mesmo tempo dividem o trabalho: cada um pega o próximo exercício livre."""
import sys,os,json; sys.path.insert(0,'.'); from frame import *; import moves,gear; from PIL import Image; from bake import Baked
cat={e['id']:e for e in json.load(open('cat.json'))}; names=sys.argv[1].split(',') if len(sys.argv)>1 else list(cat); RES=int(os.environ.get('RES','600')); OUT=os.environ.get('OUT','out')

def pronto(f):
    try: Image.open(f).load(); return True
    except Exception: return False
clear(); m=Man(); sc=studio(RES,8); sc.render.threads_mode='FIXED'; sc.render.threads=1; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','10')); B=Baked(m)
for nm in names:
    d=f'{OUT}/{nm}'; os.makedirs(d,exist_ok=True)
    if os.path.exists(f'{d}/ok'): continue
    try: os.mkdir(f'{d}/pego')
    except FileExistsError: continue
    M=moves.M[nm]; g=gear.Gear(); span,ctr,fr=frame(M,m,g,rig); e=cat[nm]; m.ob.hide_render=True; B.light([e['p']],e['s']); Q=moves.quadros(nm)
    for i in range(Q):
        f=[os.path.abspath(f'{d}/{x}{i:02}.png') for x in 'bm']
        if all(map(pronto,f)): continue
        setup(M,i/Q if 'ciclo' in M else i/(Q-1),g,m); B.pose(); rig.aim(M['az'],M['el'],ctr,span); dupla(*f)
    for o in g.o.values(): bpy.data.objects.remove(o)
    open(f'{d}/ok','w').write(str(span)); os.rmdir(f'{d}/pego'); print(nm,'pronto',flush=True)
