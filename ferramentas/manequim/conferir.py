"""Confere as poses sem desenhar nada: a mão chega no que segura e o pé apoiado não escorrega, em todos os quadros."""
import json,sys
from man import *; import moves; clear(); m=Man(); ruins=[]
ids=sys.argv[1].split(',') if len(sys.argv)>1 else [e['id'] for e in json.load(open('cat.json'))]
for n in ids:
    antes={}; mao=pe=0
    for i in range(16):
        p=moves.M[n]['pose'](i/15); m.solve(p); mao=max(mao,*m.erro.values())
        for q in 'lr':
            alvo=str(p['foot2' if q=='r' and 'foot2' in p else 'foot']); x=m.X['foot_'+q].copy()
            if antes.get(q,('',))[0]==alvo: pe=max(pe,float(np.linalg.norm(x-antes[q][1])))
            else: antes[q]=(alvo,x)
    if mao>.03 or pe>.01: ruins.append(n); print(f'{n}: mão a {mao*1000:.0f} mm, pé andou {pe*1000:.0f} mm')
print('tudo no lugar' if not ruins else f'{len(ruins)} para olhar')
