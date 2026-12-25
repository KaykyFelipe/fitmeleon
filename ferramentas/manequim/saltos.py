"""Mede o movimento sem desenhar nada: quanto o cotovelo e o joelho mudam de velocidade de um instante para o outro e se os antebraços se cruzam.
Uso: saltos.py [ids]. Do que mais salta para o que menos salta; abaixo de 50 mm não se nota. Pulos de verdade, como o do burpee, passam disso."""
import sys,json; import bpy,moves,numpy as np; from man import Osso
o=Osso(); N=60; linhas=[]
def perto(a,b,c,d):
    u=np.linspace(0,1,9)[:,None]; return np.linalg.norm((a+(b-a)*u)[:,None]-(c+(d-c)*u)[None],axis=2).min()
for nome in sys.argv[1].split(',') if len(sys.argv)>1 else [e['id'] for e in json.load(open('cat.json'))]:
    cot=[]; joe=[]; braco=9
    for i in range(N+1):
        o.solve(moves.M[nome]['pose'](i/N)); v=lambda x:np.array(x,float).ravel()[:3]
        cot.append([v(o.elbow[q])-v(o.sh[q]) for q in 'lr']); joe.append([v(o.knee[q]) for q in 'lr'])
        braco=min(braco,perto(v(o.elbow['l']),v(o.X['hand_l']),v(o.elbow['r']),v(o.X['hand_r'])))
    c,j=(np.linalg.norm(np.diff(np.array(x),2,axis=0),axis=2).max(1) for x in(cot,joe))
    linhas.append((max(c.max(),j.max()),f'{nome:32s} cotovelo {c.max()*1000:4.0f} mm em {c.argmax()/N:.2f}   joelho {j.max()*1000:4.0f} mm em {j.argmax()/N:.2f}   antebraços a {braco*1000:4.0f} mm'))
for _,l in sorted(linhas,reverse=True): print(l)
