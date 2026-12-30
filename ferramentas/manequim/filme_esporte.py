"""filme_esporte.py saida esporte [n] : o gesto em quadros, lado a lado, com o instante. Env: S, GIRO, SPP, DE, ATE, COLS."""
import sys,os; sys.path.insert(0,'.'); from frame import *; import moves,gear,look,esporte,gestos; from bake import Baked; from PIL import Image,ImageDraw
out,ids=sys.argv[1],sys.argv[2].split(','); n=int(sys.argv[3]) if len(sys.argv)>3 else 12; S=int(os.environ.get('S','220')); CO=int(os.environ.get('COLS','6'))
clear(); m=Man(); sc=studio(S,8); gestos.materiais(); sc.render.threads_mode='FIXED'; sc.render.threads=1; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','4')); BK=Baked(m); PELE.light([],[]); P_=f'{os.getcwd()}/_fl{os.getpid()}.png'
for nm in ids:
    M=moves.M[nm]; g=gear.Gear(); m.ob.hide_render=False; span,ctr,fr=frame(M,m,g,rig); m.ob.hide_render=True; D=esporte.E[nm]['D']; a,b=float(os.environ.get('DE','0')),float(os.environ.get('ATE',str(D))); L=-(-n//CO); W=Image.new('RGB',(S*CO,(S+12)*L),(24,24,30)); d=ImageDraw.Draw(W)
    if 'TS' in os.environ: ts=[float(x)/D for x in os.environ['TS'].split(',')]; n=len(ts); L=-(-n//CO); W=Image.new('RGB',(S*CO,(S+12)*L),(24,24,30)); d=ImageDraw.Draw(W)
    elif 'IGUAIS' in os.environ or 'DE' in os.environ: ts=[(a+(b-a)*i/n)/D for i in range(n)]
    else: ts=esporte.instantes(M['pose'],D,n)[0]
    for i,t in enumerate(ts):
        setup(M,t,g,m); BK.pose(); rig.aim(M['az']+float(os.environ.get('GIRO','0')),M['el'],ctr,span); shot(P_); q=Image.open(P_).convert('RGBA'); c=Image.new('RGBA',q.size,(24,24,30,255)); c.alpha_composite(q); x,y=i%CO*S,i//CO*(S+12); W.paste(c.convert('RGB'),(x,y)); d.text((x+4,y+S-2),f'{t*D:.2f}s',fill=(255,210,90))
    gestos.mostra(m,False)
    [bpy.data.objects.remove(o) for o in g.o.values()]; W.save(f'{out}/{nm}{os.environ.get("SUF","")}.png'); print(nm,round(span,2),flush=True)
os.remove(P_)
