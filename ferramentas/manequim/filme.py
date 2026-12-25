"""filme.py saida ids [n quadros] : o movimento em sequência, pequeno e rápido, para conferir a fluidez. Env: S, GIRO, SPP."""
import sys,os,time; sys.path.insert(0,'.'); from frame import *; import moves,gear; from bake import Baked; from PIL import Image,ImageDraw
out,ids=sys.argv[1],sys.argv[2].split(','); n=int(sys.argv[3]) if len(sys.argv)>3 else 7; S=int(os.environ.get('S','200'))
clear(); m=Man(); sc=studio(S,8); sc.render.threads_mode='FIXED'; sc.render.threads=1; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','5')); B=Baked(m); PELE.light([],[]); P=f'{os.getcwd()}/_fl{os.getpid()}.png'
W=Image.new('RGB',(S*n,(S+12)*len(ids)),(250,250,252)); d=ImageDraw.Draw(W)
for k,nm in enumerate(ids):
    M=moves.M[nm]; g=gear.Gear(); span,ctr,fr=frame(M,m,g,rig,ts=[i/6 for i in range(7)]); m.ob.hide_render=True
    for i in range(n):
        t=i/(n-1) if 'ciclo' not in M else i/n; setup(M,t,g,m); B.pose(); rig.aim(M['az']+float(os.environ.get('GIRO','0')),M['el'],ctr,span); shot(P); q=Image.open(P).convert('RGBA'); c=Image.new('RGBA',q.size,(250,250,252,255)); c.alpha_composite(q); W.paste(c.convert('RGB'),(i*S,k*(S+12)))
    [bpy.data.objects.remove(o) for o in g.o.values()]; d.text((4,k*(S+12)+S),nm,fill=(200,0,0))
W.save(out); os.remove(P)
