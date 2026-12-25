"""Goniômetro: angulos.py ids...  Para cada ponto t do movimento, no lado esquerdo e no direito quando são diferentes:
cot = dobra do cotovelo (180 esticado); alt = braço em relação ao tronco (0 ao lado, 90 na linha do ombro, 180 acima);
frt = braço à frente do plano do tronco (0 para o lado, 90 reto à frente, negativo = atrás); ant = antebraço com a vertical;
joe, qua = joelho e quadril (180 esticado); mao = lugar da mão (s,f,u)"""
import sys,json,math; sys.path.insert(0,'.')
from man import *; from mathutils import Vector as V
import moves; clear(); m=Man()
ids=sys.argv[1:] or [e['id'] for e in json.load(open('cat.json'))]
ang=lambda a,b:round(math.degrees(V(a).angle(V(b))))
for n in ids:
    M=moves.M[n]; print('##',n); T=[0,.25,.5,.75,1] if 'ciclo' not in M else [i/8 for i in range(8)]
    rows=[]
    for t in T:
        p=M['pose'](t); m.solve(p); c=math.radians(p.get('chest',p.get('lean',0))); up=V((0,-math.sin(c),math.cos(c))); fr=V((0,-math.cos(c),-math.sin(c))); r=[]
        for q,x in(('l',1),('r',-1)):
            S,E,W=V(m.sh[q]),V(m.elbow[q]),V(m.X['hand_'+q]); a=(E-S).normalized(); f=(W-E).normalized(); la=V((x,0,0)); H=V(m.X['thigh_'+q]); K=V(m.knee[q]); A=V(m.ank[q])
            alt=ang(a,-up); h=math.degrees(math.atan2(a.dot(fr),a.dot(la))); g=m.grip[q]
            l=math.radians(p.get('lean',0)); tr=V((0,-math.sin(l),math.cos(l)))
            r.append(f"cot{180-ang(a,f):4d} alt{alt:4d} frt{round(h):5d} ant{ang(f,(0,0,1)):4d} joe{180-ang(K-H,A-K):4d} qua{ang(tr,K-H):4d} mao({g[0]*x:.2f},{-g[1]:.2f},{g[2]:.2f}) e{round(m.erro[q]*1000)}")
        print(f' {t:.2f} tr{round(p.get("lean",0)):4d}',r[0],('| '+r[1]) if r[0]!=r[1] and (abs(m.elbow['l'][2]-m.elbow['r'][2])>.02 or abs(m.knee['l'][2]-m.knee['r'][2])>.02) else '')
