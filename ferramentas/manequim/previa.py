"""Prévia: previa.py saida.png res id:t,id:t ... (cada um vira um quadro, claro em cima e escuro embaixo)."""
import sys,os,json,time; T0=time.time(); sys.path.insert(0,'.'); from frame import *; import moves,gear; from bake import Baked; from pack import layers; from PIL import Image
out,RES,L=sys.argv[1],int(sys.argv[2]),[x.split(':') for x in sys.argv[3].split(',')]; cat={e['id']:e for e in json.load(open('cat.json'))}
clear(); m=Man(); sc=studio(RES,8); TH=int(os.environ.get('TH','4')); sc.render.threads_mode='FIXED'; sc.render.threads=TH; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=int(os.environ.get('SPP','24')); B=Baked(m); print('corpo',round(time.time()-T0,1))
W=Image.new('RGB',(RES*len(L),RES*2),(250,250,252)); W.paste((13,14,16),(0,RES,RES*len(L),2*RES)); last=None; P=f'{os.getcwd()}/_pv{os.getpid()}'
for j,(nm,t) in enumerate(L):
    t=float(t)
    if nm!=last:
        if last: [bpy.data.objects.remove(o) for o in g.o.values()]
        M=moves.M[nm]; g=gear.Gear(); span,ctr,fr=frame(M,m,g,rig); e=cat[nm]; m.ob.hide_render=True; B.light([e['p']],e['s']); last=nm
    t1=time.time(); setup(M,t,g,m); B.pose(); t2=time.time(); Z=os.environ.get('Z'); rig.aim(M['az']+float(os.environ.get('GIRO','0')),M['el'],tuple(m.grip[Z]) if Z in('l','r') else tuple(m.X['head']) if Z else ctr,float(os.environ.get('SPAN','.34')) if Z else span); shot(P+'b.png'); shot(P+'m.png',True); print(nm,'pose',round(t2-t1,1),'render',round(time.time()-t2,1),flush=True)
    b,l=layers(Image.open(P+'b.png'),Image.open(P+'m.png'))
    for r,col in((0,(124,77,255)),(1,(255,90,60))):
        c=Image.new('RGBA',l.size,(*col,255)); c.putalpha(l.getchannel('A')); q=Image.new('RGBA',l.size,((250,250,252),(13,14,16))[r]+(255,)); q.alpha_composite(c); q.alpha_composite(b); W.paste(q.convert('RGB'),(j*RES,r*RES))
W.save(out)
