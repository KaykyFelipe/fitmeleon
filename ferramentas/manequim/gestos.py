"""Os 17 esportes. Tempo em segundos; medidas em metros, em (esquerda ou fora, frente, cima)."""
import look,gear
from esporte import *
def acende(n):
    """A peça recebe a cor do esporte, como um músculo aceso."""
    nt=gear.MATS[n].node_tree; a=nt.nodes.new('ShaderNodeOutputAOV'); a.aov_name='lit'; a.inputs['Color'].default_value=(1,0,0,1)
def materiais():
    gear.MATS['branco']=look.mk('branco',(.80,.81,.84),.45); gear.MATS['couro']=look.mk('couro',(.34,.35,.38),.6); gear.MATS['uke']=look.mk('uke',(.115,.12,.135),.55); gear.MATS['gi']=look.mk('gi',(.43,.44,.465),.9); gear.MATS['gola']=look.mk('gola',(.60,.61,.64),.85); gear.MATS['gi2']=look.mk('gi2',(.12,.128,.15),.9); gear.MATS['gola2']=look.mk('gola2',(.17,.18,.205),.85); gear.MATS['faixa2']=look.mk('faixa2',(.42,.43,.46),.7); gear.MATS['faixa']=look.mk('faixa',(.36,.37,.40),.7); acende('faixa'); gear.MATS['short']=look.mk('short',(.012,.013,.016),.8); gear.MATS['luva']=look.mk('luva',(.13,.135,.15),.34)
def via(t,*k):
    """Ponto que passa por (instante, x, frente, cima)."""
    return tuple(curva(t,[(a[0],a[i]) for a in k]) for i in(1,2,3))
W=lambda c:P(*c)
G=lambda s,f,u,p=20:M((s,f,u),(.45,-.1,-1),pron=p,cabeca=1,**PUNHO) # guarda: o punho, contado a partir da cabeça
VZ=lambda x:x*x*(3-2*x)

# ---- futebol: apoio ao lado da bola, coxa na frente e depois a perna, braço contrário aberto, peito do pé
def bola_fut(g,m,t):
    D=2.8; T=t*D; c=(-.135,.735,.112)
    if .90<=T<1.08: u=(T-.90)/.18; bola(g,P(c[0]+.05*u,c[1]+1.0*u,c[2]+.34*u),.112,'fut',1-max(0,(u-.35)/.65)**2,gira(-9*u,(1,0,0)))
    elif T>=2.05: u=min(1,(T-2.05)/.75); k=1-(1-u)**2; bola(g,P(c[0],c[1]+.85*(1-k),c[2]),.112,'fut',min(1,u*3),gira(-.85*k/.112,(1,0,0)))
    elif T<.90: bola(g,P(*c),.112,'fut',1,gira(-.85/.112,(1,0,0)))
solto=lambda s=.35,f=.10,k=.55:B((s,f,-.9),(.10,k,-.75),pron=20)
es('futebol',2.8,[
 (0,dict(hip=(-.24,1.0),side=0,lean=8,chest=8,look=12,cab=0,face=0,hy=-8,hr=0,torce=0,L=C(.12,-.12,8),R=C(.13,-.36,14,14),l=solto(),r=solto(.35,-.05))),
 (.34,dict(hip=(-.14,.97),lean=10,look=20,hy=-16,L=A(26,50,2,10),R=C(.12,-.36,12,30),l=B((.7,-.05,-.7),(.45,.45,-.6)),r=B((.4,.45,-.8),(.1,.85,-.1)))),
 (.60,dict(hip=(.10,.985),side=.02,lean=0,chest=-4,look=24,hy=-34,hr=6,torce=14,L=C(.13,.52,4),R=A(-30,70,10,48),l=B((.94,.25,.22),(.80,.50,.20)),r=B((.55,-.70,-.40),(.45,-.50,-.55)))),
 (.76,dict(hip=(.20,.965),side=.03,lean=-4,chest=0,look=28,hy=-14,hr=10,torce=6,R=A(4,92,12,52),l=B((.88,.45,.10),(.70,.70,.10)),r=B((.60,-.72,-.35),(.5,-.45,-.5)))),
 (.90,dict(hip=(.25,1.0),side=.03,lean=-2,chest=8,look=26,hy=6,hr=11,torce=-6,R=A(38,50,6,34),l=B((.70,.68,-.05),(.40,.85,.10)),r=B((.55,-.80,-.25),(.5,-.6,-.35)))),
 (1.08,dict(hip=(.32,1.02),lean=0,chest=14,look=10,hy=22,hr=8,torce=-18,L=C(.13,.52,4,14),R=A(72,14,-6,46),l=B((.35,.80,-.35),(-.20,.90,.10)),r=B((.55,-.80,-.10),(.5,-.65,-.1)))),
 (1.34,dict(hip=(.34,.99),side=.02,lean=6,chest=10,look=8,hy=8,hr=3,torce=-4,L=C(.13,.52,6),R=A(46,58,0,14),l=B((.45,.45,-.75),(.05,.85,-.2)),r=B((.45,-.40,-.8),(.3,.1,-.9)))),
 (1.62,dict(hip=(.22,.97),side=0,lean=10,chest=10,look=10,hy=-6,hr=0,torce=0,L=C(.13,.52,8,25),R=C(.13,.10,12),l=solto(.4,.2),r=solto(.4,0))),
 (1.92,dict(hip=(-.02,.98),L=C(.12,-.10,8),R=C(.13,.10,12,12),l=solto(.4,.0),r=solto(.4,.2))),
 (2.24,dict(hip=(-.22,.985),L=C(.12,-.12,8),R=C(.13,-.36,14,6),l=solto(),r=solto(.35,-.05))),
],['quads','hamstrings','glutes','calves'],bola_fut,50,6)

# ---- vôlei: agacha com os braços atrás, salta com os dois pés, arma o arco, bate no ponto mais alto e cai com os dois
def bola_vol(g,m,t):
    D=2.8; T=t*D; h=getattr(bola_vol,'c',None)
    if h is None:
        OS.solve(E['volei']['f'](1.02/D)); q='r'; w=OS.X['hand_r']+OS.dedos[q]*.10+OS.palma[q]*.125; h=bola_vol.c=(float(w[0]),float(-w[1]),float(w[2]))
    if .55<=T<1.02: u=(1.02-T)/.47; bola(g,P(h[0]+.10*u,h[1]+.22*u,h[2]+.26*u-.08*u*u),.105,'vol',min(1,(1-u)*3.2),gira(2*u,(1,0,0)))
    elif 1.02<=T<1.16: u=(T-1.02)/.14; bola(g,P(h[0]+.12*u,h[1]+1.0*u,h[2]-.42*u),.105,'vol',1-max(0,(u-.3)/.7)**2,gira(-5*u,(1,0,0)))
atras=lambda:B((.28,-.88,-.30),(.20,-.95,-.10),pron=30)
es('volei',2.8,[
 (0,dict(hip=(-.03,.985),lean=12,chest=12,look=0,cab=0,face=0,torce=0,L=C(.15,.10,6),R=C(.15,-.04,8),l=solto(.35,.15),r=solto(.35,.15))),
 (.34,dict(hip=(-.17,.76),lean=42,chest=34,look=2,L=C(.16,.10,6),R=C(.16,-.02,8),l=atras(),r=atras())),
 (.50,dict(hip=(-.10,.88),lean=26,chest=18,look=-8,L=C(.16,.10,6,10),R=C(.16,-.02,8,10),l=B((.25,.35,-.9),(.1,.7,-.6)),r=B((.25,.35,-.9),(.1,.7,-.6)))),
 (.64,dict(hip=(.03,1.108),lean=4,chest=0,look=-16,L=C(.16,.10,6,52),R=C(.16,-.02,8,52),l=B((.25,.9,.35),(.1,.75,.65)),r=B((.40,.75,.30),(.2,.45,.85)))),
 (.84,dict(hip=(.06,1.300),lean=-12,chest=-22,look=-22,torce=-30,L=A(-14,58,4,45),R=A(-20,72,4,45),l=B((.25,.62,.74),(.05,.50,.86),pron=60),r=B((.86,-.32,.40),(.22,-.42,.88),pron=60))),
 (.95,dict(hip=(.07,1.350),lean=-8,chest=-10,look=-20,torce=-8,L=A(-6,52,4,45),R=A(-10,60,4,45),l=B((.45,.65,.10),(.05,.75,.65),pron=50),r=B((.62,.18,.76),(.20,-.62,.76),pron=70))),
 (1.02,dict(hip=(.08,1.360),lean=0,chest=4,look=-14,torce=10,L=A(4,42,4,45),R=A(2,48,4,45),l=B((.45,.45,-.60),(-.10,.80,.35),pron=50),r=B((.22,.34,.92),(.04,.30,.95),pron=88,bend=8))),
 (1.14,dict(hip=(.09,1.280),lean=14,chest=26,look=0,torce=24,L=A(18,34,4,40),R=A(14,38,4,40),l=B((.45,.10,-.85),(.0,.80,-.2)),r=B((.08,.92,.05),(-.18,.85,-.48),pron=80,bend=35))),
 (1.32,dict(hip=(.06,1.096),lean=18,chest=26,look=2,torce=16,L=C(.16,.16,6,40),R=C(.16,.06,8,40),l=B((.5,.05,-.85),(.15,.75,-.3)),r=B((.05,.50,-.80),(-.30,.45,-.80),pron=60,bend=15))),
 (1.50,dict(hip=(-.06,.84),lean=30,chest=26,look=2,torce=6,L=C(.16,.16,6),R=C(.16,.06,8),l=B((.6,.10,-.75),(.2,.80,-.1)),r=B((.4,.15,-.85),(-.05,.8,-.3)))),
 (1.90,dict(hip=(0,.98),lean=12,chest=12,look=0,torce=0,L=C(.15,.16,6),R=C(.15,.06,8),l=solto(.38,.12),r=solto(.38,.12))),
 (2.30,dict(hip=(-.03,.985),L=C(.15,.10,6),R=C(.15,-.04,8),l=solto(.35,.15),r=solto(.35,.15))),
],['shoulders','chest','triceps','quads'],bola_vol,-46,4)

# ---- basquete: base, cotovelo embaixo da bola, salto, braço estica e o punho quebra; a outra mão só acompanha
CB=lambda T:via(T,(0,-.05,.36,1.10),(.36,-.07,.34,1.00),(.62,-.12,.31,1.44),(.82,-.17,.25,1.93),(.94,-.17,.33,2.17),(1.0,-.165,.40,2.31),(1.6,-.165,.40,2.31),(2.05,-.02,.47,1.24),(2.8,-.05,.36,1.10))
def bola_bas(g,m,t):
    T=t*2.8
    if T<1.0 or T>=2.02: bola(g,P(*CB(T)),.12,'bas',1,gira(.4*T,(1,0,0)))
    elif T<1.26: u=(T-1.0)/.26; c=CB(1.0); bola(g,P(c[0],c[1]+.62*u,c[2]+.50*u-.16*u*u),.12,'bas',1-max(0,(u-.3)/.7)**2,gira(5*u,(1,0,0)))
    elif T>=1.72: u=(2.02-T)/.30; c=CB(2.03); bola(g,P(c[0],c[1]+.60*u,c[2]+.10*u*(1-u)*4),.12,'bas',min(1,(1-u)*2.5),gira(3*u,(1,0,0)))
es('basquete',2.8,[
 (0,dict(hip=(-.13,.86),lean=26,chest=16,look=-2,cab=0,face=0,torce=0,L=C(.18,.0,10),R=C(.17,.10,6),r=NB((.78,-.58,-.22),(-.05,.45,.85),(.7,-.5,-.8)),l=NB((.90,-.35,-.20),(-.05,.60,.75),(.7,-.3,-.9)))),
 (.36,dict(hip=(-.17,.78),lean=32,chest=20,look=-6,r=NB((.66,-.62,-.42),(-.05,.35,.90),(.7,-.5,-.8)),l=NB((.92,-.30,-.20),(-.05,.60,.75),(.7,-.3,-.9)))),
 (.62,dict(hip=(-.05,.96),lean=10,chest=4,look=-12,L=C(.18,.0,10,14),R=C(.17,.10,6,14),r=NB((.28,-.60,-.74),(0,-.30,.94),(.40,.4,-1)),l=NB((.95,-.10,-.05),(0,.20,.98),(.7,.2,-.9)))),
 (.82,dict(hip=(.03,1.14),lean=2,chest=-2,look=-16,L=C(.18,.0,10,52),R=C(.17,.10,6,52),r=NB((.04,-.42,-.90),(0,-.86,.48),(.18,.7,-.8)),l=NB((.96,.05,-.15),(0,.05,1),(.6,.6,-.7)))),
 (.94,dict(hip=(.04,1.23),L=A(4,10,3,58),R=A(8,14,3,58),look=-18,r=NB((.03,-.55,-.83),(0,-.70,.70),(.18,.8,-.6)),l=NB((.98,.0,-.10),(0,.15,.98),(.6,.6,-.6)))),
 (1.0,dict(hip=(.045,1.26),L=A(4,9,3,58),R=A(7,12,3,58),r=NB((.02,-.72,-.68),(0,-.20,.98),(.18,.8,-.5)),l=B((.30,.60,.74),(.02,.42,.90),pron=0))),
 (1.12,dict(hip=(.05,1.24),r=B((.10,.62,.78),(.02,.56,.82),pron=88,bend=58,**SOLTA),l=B((.34,.62,.68),(.06,.45,.88),pron=-4))),
 (1.34,dict(hip=(.05,1.12),L=C(.18,.05,10,45),R=C(.17,.15,6,45),look=-14,r=B((.10,.66,.74),(.02,.60,.78),pron=88,bend=62,**SOLTA),l=B((.38,.66,.55),(.08,.55,.80),pron=5))),
 (1.52,dict(hip=(-.05,.90),lean=18,chest=8,look=-8,L=C(.18,.05,10),R=C(.17,.15,6),r=B((.14,.80,.52),(.02,.75,.62),pron=80,bend=45,**SOLTA),l=B((.42,.75,.15),(.0,.80,.50),pron=15))),
 (1.80,dict(hip=(-.06,.93),lean=16,chest=10,look=-4,r=B((.38,.65,-.60),(-.02,.92,.30),pron=20),l=B((.38,.65,-.60),(-.02,.92,.30),pron=20))),
 (2.05,dict(hip=(-.08,.92),lean=18,chest=12,look=0,r=NB((.80,-.50,-.10),(-.05,.72,.70),(.6,-.4,-.9)),l=NB((.80,-.50,-.10),(-.05,.72,.70),(.7,-.3,-.9)))),
 (2.45,dict(hip=(-.12,.88),lean=24,chest=16,look=-2,L=C(.18,.0,10),R=C(.17,.10,6),r=NB((.80,-.55,-.20),(-.05,.55,.80),(.7,-.5,-.8)),l=NB((.90,-.38,-.18),(-.05,.60,.75),(.7,-.3,-.9)))),
],['shoulders','triceps','quads','calves'],bola_bas,-42,4,bola=CB,raio=.12)

# ---- handebol: salto no pé esquerdo, joelho direito alto, cotovelo na altura do ombro, tronco gira e solta
CH=lambda T:via(T,(0,-.05,.36,1.22),(.18,-.09,.32,1.14),(2.2,-.02,.44,1.26),(2.8,-.05,.36,1.22))
def mao_bola(m,q='r',r=.095): return Vector(m.X['hand_'+q])+Vector(m.dedos[q])*.092+Vector(m.palma[q])*(r+.024)
def bola_han(g,m,t):
    T=t*2.8; cs=getattr(bola_han,'c',None)
    if cs is None: OS.solve(E['handebol']['f'](1.0/2.8)); w=mao_bola(OS); cs=bola_han.c=(float(w[0]),float(-w[1]),float(w[2]))
    if T<.18 or T>=2.18: bola(g,P(*CH(T)),.095,'han')
    elif T<1.0: u=min(1,(T-.18)/.12); bola(g,Vector(P(*CH(.18))).lerp(mao_bola(m),VZ(u)),.095,'han')
    elif T<1.14: u=(T-1.0)/.14; bola(g,P(cs[0]+.05*u,cs[1]+.95*u,cs[2]-.16*u),.095,'han',1-max(0,(u-.3)/.7)**2)
    elif T>=1.88: u=(2.18-T)/.30; c=CH(2.18); bola(g,P(c[0],c[1]+.60*u,c[2]+.08*u*(1-u)*4),.095,'han',min(1,(1-u)*2.5))
es('handebol',2.8,[
 (0,dict(hip=(0,.95),side=0,lean=12,chest=10,look=0,cab=0,face=0,hy=0,torce=0,L=C(.13,.10,8),R=C(.15,-.12,14,10),r=NB((.80,-.50,-.05),(-.05,.72,.70),(.6,-.4,-.9)),l=NB((.80,-.50,-.05),(-.05,.72,.70),(.7,-.3,-.9)))),
 (.18,dict(hip=(.02,.90),lean=14,hy=-8,torce=-8,L=A(20,42,2,8),R=C(.15,-.12,14,24),r=NB((.80,-.50,-.15),(-.05,.75,.66),(.6,-.5,-.8)),l=NB((.80,-.50,-.05),(-.05,.72,.70),(.7,-.3,-.9)))),
 (.40,dict(hip=(.12,.87),lean=10,chest=6,hy=-22,torce=-20,L=C(.12,.24,8),R=C(.15,-.12,14,48),r=B((.70,-.55,-.45),(.65,-.15,-.70),pron=85,bend=5,**BOLA),l=B((.55,.65,-.45),(.05,.95,.15)))),
 (.62,dict(hip=(.25,1.096),lean=0,chest=-4,look=-2,hy=-30,torce=-32,L=C(.12,.24,8,54),R=A(62,98,10,20),r=B((.92,-.32,.10),(.52,-.45,.70),pron=85,bend=-5,**BOLA),l=B((.42,.86,.20),(.12,.95,.25)))),
 (.82,dict(hip=(.30,1.290),lean=-6,chest=-12,look=0,hy=-34,torce=-38,L=A(-10,28,4,50),R=A(64,100,16,30),r=B((.86,-.44,.24),(.22,-.38,.90),pron=88,bend=-14,**BOLA),l=B((.42,.88,.18),(.15,.95,.20)))),
 (.93,dict(hip=(.32,1.340),lean=2,chest=2,look=2,hy=-6,torce=-8,L=A(-2,30,4,50),R=A(34,84,14,35),r=B((.78,.18,.58),(.25,-.35,.90),pron=88,bend=-18,**BOLA),l=B((.55,.60,-.35),(-.05,.90,.20)))),
 (1.0,dict(hip=(.33,1.340),lean=8,chest=14,look=4,hy=10,torce=12,L=A(6,28,4,50),R=A(14,66,10,40),r=B((.46,.62,.62),(.10,.74,.66),pron=88,bend=12,**SOLTA),l=B((.55,.20,-.80),(-.05,.85,-.10)))),
 (1.14,dict(hip=(.34,1.237),lean=16,chest=28,look=6,hy=24,torce=26,L=A(16,26,4,40),R=A(-4,56,8,45),r=B((.12,.92,-.20),(-.30,.80,-.45),pron=75,bend=30),l=B((.60,-.15,-.75),(.30,.55,-.55)))),
 (1.32,dict(hip=(.30,1.06),lean=16,chest=24,look=4,hy=14,torce=14,L=C(.10,.34,8,30),R=A(-10,54,6,40),r=B((.12,.60,-.75),(-.28,.65,-.65),pron=60,bend=10),l=B((.65,-.05,-.75),(.35,.60,-.45)))),
 (1.50,dict(hip=(.24,.90),lean=18,chest=18,look=2,hy=0,torce=4,L=C(.11,.34,8),R=C(.15,.10,14,26),r=B((.35,.25,-.90),(.0,.85,-.35)),l=B((.5,.10,-.85),(.15,.85,-.25)))),
 (1.86,dict(hip=(.06,.94),lean=12,chest=10,look=0,torce=0,L=C(.13,.10,8,14),R=C(.15,-.12,14,4),r=B((.38,.62,-.62),(-.02,.92,.30)),l=B((.38,.62,-.62),(-.02,.92,.30)))),
 (2.2,dict(hip=(0,.95),L=C(.13,.10,8),R=C(.15,-.12,14,8),r=NB((.80,-.50,-.05),(-.05,.72,.70),(.6,-.4,-.9)),l=NB((.80,-.50,-.05),(-.05,.72,.70),(.7,-.3,-.9)))),
],['shoulders','chest','triceps','quads'],bola_han,-42,4,bola=CH,raio=.095)

# ---- tênis: direita. Vira o corpo junto com a raquete, deixa ela cair, bate à frente e termina por cima do ombro
def raq(m,q='r',ang=35): d,n=segura(m,q,ang); return Vector(m.grip[q]),d,n
def bola_ten(nome,D,tb,r,cab,vem,vai,dt,m):
    """Bate no centro da raquete no instante tb. `vem` e `vai`: de onde e para onde, em (esquerda, frente, cima)."""
    f=E[nome]; c=f.get('c')
    if c is None: OS.solve(f['f'](tb/D)); p,d,n=raq(OS,ang=f['ang']); w=p+d*cab+n*(r+.012); c=f['c']=w
    return c
def lanca(T,tb,c,vem,vai,dt,cai=0,sai=.15):
    v=lambda w:Vector((w[0],-w[1],w[2]))
    if tb-dt<=T<tb: u=(tb-T)/dt; return c+v(vem)*u+Vector((0,0,cai*u*(1-u)*4)),min(1,(1-u)*3),-1
    if tb<=T<tb+sai: u=(T-tb)/sai; return c+v(vai)*u,1-max(0,(u-.35)/.65)**2,1
def gr_ten(g,m,t):
    p,d,n=raq(m,ang=35); raquete(g,p,d,n); T=t*2.8; c=bola_ten('tenis',2.8,1.0,.036,.47,0,0,0,m); x=lanca(T,1.0,c,(.10,.95,-.10),(.10,1.0,.14),.40,.12,.15)
    if x: bola(g,x[0],.036,'ten',x[1])
es('tenis',2.8,[
 (0,dict(hip=(-.13,.90),side=0,lean=22,chest=16,look=4,cab=0,face=0,hy=0,torce=0,L=C(.27,.04,16),R=C(.27,.0,16),r=B((.32,.40,-.86),(-.22,.92,.30),rq=((.30,.62,.72),(1,-.3,0)),**PUNHO),l=B((.32,.55,-.78),(-.30,.90,.42),pron=0,**SOLTA))),
 (.38,dict(hip=(-.12,.88),side=-.04,lean=14,chest=10,hy=-42,torce=-34,face=-6,L=C(.24,.10,4,22),R=C(.31,-.04,62),r=B((.72,-.52,-.20),(.42,-.10,.90),rq=((-.15,-.05,1),(-.1,.95,.15)),**PUNHO),l=B((-.20,.92,-.10),(-.72,.68,.02),pron=60))),
 (.68,dict(hip=(-.10,.84),side=-.07,lean=12,chest=10,look=6,hy=-44,torce=-40,r=B((.62,-.72,-.42),(.72,-.62,-.12),rq=((-.30,-.92,.10),(-.92,.30,-.30)),**PUNHO),l=B((.05,.95,-.15),(-.45,.88,.05),pron=60))),
 (.86,dict(hip=(-.05,.87),side=-.03,hy=-20,torce=-20,look=8,L=C(.24,.10,4,8),R=C(.31,-.04,46,14),r=B((.70,-.20,-.68),(.72,.05,-.62),rq=((-.62,-.70,-.40),(-.68,.72,-.10)),**PUNHO),l=B((.45,.75,-.35),(-.05,.90,.25),pron=50))),
 (1.0,dict(hip=(0,.90),side=.0,lean=10,chest=8,look=8,hy=2,torce=2,L=C(.24,.10,4),R=C(.31,-.04,30,30),r=B((.55,.58,-.60),(.48,.86,-.18),rq=((-.94,.30,-.12),(.05,1,-.05)),**PUNHO),l=B((.60,.30,-.55),(-.15,.55,.70),pron=30))),
 (1.14,dict(hip=(.03,.94),side=.03,lean=6,chest=4,look=4,hy=24,torce=16,R=C(.31,-.04,16,42),r=B((.10,.92,-.02),(-.30,.80,.52),rq=((-.42,.72,.60),(.80,.60,.0)),**PUNHO),l=B((.70,-.05,-.55),(.05,.45,.85),pron=20))),
 (1.36,dict(hip=(.04,.96),side=.05,hy=42,torce=28,R=C(.31,-.04,2,50),r=B((-.22,.90,.34),(-.80,-.12,.55),pron=70,bend=5,**PUNHO),l=B((.72,-.30,-.45),(.0,.55,.80),pron=20))),
 (1.72,dict(hip=(-.02,.94),side=.03,lean=12,chest=8,hy=20,torce=12,R=C(.29,-.02,10,26),r=B((.05,.80,-.45),(-.55,.55,.60),pron=55,**PUNHO),l=B((.50,.30,-.75),(-.10,.85,.45),pron=10))),
 (2.10,dict(hip=(-.12,.90),side=0,lean=20,chest=14,hy=0,torce=0,L=C(.27,.04,16),R=C(.27,.0,16),r=B((.32,.40,-.86),(-.22,.92,.30),rq=((.30,.62,.72),(1,-.3,0)),**PUNHO),l=B((.32,.55,-.78),(-.30,.90,.42),pron=0,**SOLTA))),
 (2.45,dict(hip=(-.13,.92))),
],['shoulders','chest','forearms','abs'],gr_ten,-38,7,cabo=35); E['tenis']['ang']=35

# ---- tênis de mesa: topspin de direita. Joelhos dobrados, sai do lado do quadril, roça a bola à frente e termina perto da testa
def gr_mesa(g,m,t):
    p,d,n=raq(m,ang=55); raq_mesa(g,p,d,n); T=t*2.; f=E['tenis-de-mesa']; c=f.get('c')
    if c is None: OS.solve(f['f'](.62/2.)); a,b,e=raq(OS,ang=55); c=f['c']=a+b*.135+e*.034
    x=lanca(T,.62,c,(.05,.75,.02),(.10,.80,.06),.34,.10,.15)
    if x: bola(g,x[0],.022,'ten',x[1])
es('tenis-de-mesa',2.0,[
 (0,dict(hip=(-.20,.80),side=0,lean=38,chest=30,look=4,cab=0,face=0,hy=-4,torce=-4,L=C(.30,.10,20),R=C(.31,-.08,28),r=B((.38,.42,-.82),(-.02,.94,.26),rq=((.10,.90,.42),(1,-.1,-.1)),**PUNHO),l=B((.40,.42,-.80),(-.05,.92,.35),pron=20,**SOLTA))),
 (.40,dict(hip=(-.20,.76),side=-.07,lean=36,chest=30,hy=-26,torce=-26,L=C(.30,.10,20,8),r=B((.50,-.22,-.82),(.62,.46,-.62),rq=((-.70,.45,-.55),(.42,.80,-.42)),**PUNHO),l=B((.30,.72,-.60),(-.35,.90,.20),pron=30,**SOLTA))),
 (.53,dict(hip=(-.18,.78),side=-.02,hy=-10,torce=-10,r=B((.48,.20,-.84),(.38,.88,-.25),rq=((-.62,.75,-.12),(.60,.70,-.40)),**PUNHO))),
 (.62,dict(hip=(-.16,.80),side=.01,hy=4,torce=2,L=C(.30,.10,20),R=C(.31,-.08,28,12),r=B((.40,.52,-.72),(.08,.94,.28),rq=((-.45,.80,.35),(.75,.52,-.42)),**PUNHO),l=B((.45,.30,-.80),(-.10,.85,.45),pron=20,**SOLTA))),
 (.76,dict(hip=(-.13,.83),side=.05,lean=30,chest=24,hy=18,torce=14,R=C(.31,-.08,24,26),r=B((.12,.90,-.10),(-.42,.42,.82),rq=((.20,.62,.76),(.85,-.1,-.4)),**PUNHO),l=B((.55,.10,-.80),(.05,.75,.55),pron=20,**SOLTA))),
 (.92,dict(hip=(-.13,.83),side=.05,r=B((.06,.92,.02),(-.52,.25,.85),rq=((.35,.45,.80),(.80,-.35,-.35)),**PUNHO))),
 (1.35,dict(hip=(-.19,.80),side=0,lean=38,chest=30,hy=-4,torce=-4,R=C(.31,-.08,28),r=B((.38,.42,-.82),(-.02,.94,.26),rq=((.10,.90,.42),(1,-.1,-.1)),**PUNHO),l=B((.40,.42,-.80),(-.05,.92,.35),pron=20,**SOLTA))),
 (1.68,dict(hip=(-.20,.82))),
],['forearms','shoulders','abs','quads'],gr_mesa,-40,7,cabo=55)

# ---- badminton: smash. Fica de lado, braço livre aponta a peteca, cotovelo vai na frente, bate no alto e troca as pernas no ar
def gr_bad(g,m,t):
    p,d,n=raq(m,ang=48); raq_bad(g,p,d,n); T=t*2.8; f=E['badminton']; c=f.get('c')
    if c is None: OS.solve(f['f'](1.0/2.8)); a,b,e=raq(OS,ang=48); c=f['c']=a+b*.465+e*.034
    x=lanca(T,1.0,c,(.04,.26,.26),(.06,.85,-.38),.36,.03,.13)
    if x: peteca(g,x[0],Vector((.04,-.34,.75)) if x[2]<0 else Vector((-.06,.95,.42)),x[1])
es('badminton',2.8,[
 (0,dict(hip=(-.05,.94),side=0,lean=14,chest=10,look=-4,cab=0,face=0,hy=0,hr=0,torce=0,L=C(.21,.08,10),R=C(.21,-.06,16,8),r=B((.40,.36,-.84),(.0,.72,.68),rq=((.12,.45,.88),(1,-.1,0)),**PUNHO),l=B((.45,.45,-.76),(.0,.85,.50),pron=20,**SOLTA))),
 (.42,dict(hip=(-.24,.88),lean=-2,chest=-6,look=-20,hy=-58,torce=-14,face=-8,L=C(.10,.16,10,10),R=C(.08,-.42,68),r=B((.72,-.62,-.05),(.30,-.08,.94),rq=((.10,-.05,1),(.2,.95,0)),**PUNHO),l=B((.30,.62,.70),(.08,.52,.85),pron=60,**SOLTA))),
 (.68,dict(hip=(-.18,1.097),lean=-6,chest=-10,look=-24,hy=-46,torce=-20,L=A(14,26,2,45),R=C(.08,-.42,60,48),r=B((.80,-.50,.28),(.30,-.30,.90),rq=((.25,-.35,.90),(.35,.90,.2)),**PUNHO),l=B((.28,.62,.74),(.05,.52,.85),pron=60,**SOLTA))),
 (.88,dict(hip=(-.06,1.220),lean=-4,chest=-6,look=-22,hy=-12,torce=-10,L=A(2,40,4,50),R=A(14,62,4,45),r=B((.62,.10,.78),(.10,-.72,.62),rq=((.20,-.55,-.75),(.95,.05,.2)),**PUNHO),l=B((.45,.62,.05),(-.05,.80,.50),pron=50,**SOLTA))),
 (1.0,dict(hip=(0,1.234),lean=0,chest=4,look=-18,hy=10,torce=10,L=A(-14,46,4,50),R=A(26,48,4,40),r=B((.26,.30,.92),(.06,.30,.95),rq=((.02,.36,.93),(0,.93,-.36)),**PUNHO),l=B((.50,.20,-.75),(-.10,.80,.35),pron=30,**SOLTA))),
 (1.13,dict(hip=(.05,1.169),lean=8,chest=18,look=-6,hy=30,torce=22,L=A(-22,44,4,50),R=A(38,36,4,30),r=B((.10,.94,.02),(-.18,.85,-.40),rq=((.10,.60,-.75),(.55,-.55,-.55)),**PUNHO),l=B((.60,-.15,-.75),(.05,.65,-.3),pron=20,**SOLTA))),
 (1.32,dict(hip=(.10,.98),lean=16,chest=22,look=0,hy=26,torce=16,L=C(.13,-.30,18,44),R=C(.13,.36,8),r=B((.0,.60,-.75),(-.42,.45,-.75),pron=60,**PUNHO),l=B((.62,-.10,-.75),(.25,.70,-.35),pron=20,**SOLTA))),
 (1.56,dict(hip=(.10,.90),lean=20,chest=18,look=0,hy=10,torce=6,L=C(.18,-.14,14,20),R=C(.14,.36,8),r=B((.25,.45,-.85),(-.20,.80,.10),pron=40,**PUNHO),l=B((.50,.20,-.80),(.05,.88,.05),pron=20,**SOLTA))),
 (2.0,dict(hip=(-.02,.94),lean=14,chest=10,look=-4,hy=0,torce=0,L=C(.21,.08,10),R=C(.21,-.06,16,8),r=B((.40,.36,-.84),(.0,.72,.68),rq=((.12,.45,.88),(1,-.1,0)),**PUNHO),l=B((.45,.45,-.76),(.0,.85,.50),pron=20,**SOLTA))),
 (2.4,dict(hip=(-.05,.95))),
],['shoulders','forearms','triceps','calves'],gr_bad,-48,4,cabo=48)

# ---- muay thai: chute circular. Passo aberto, quadril vira, canela na horizontal, o pé de apoio gira na ponta, a outra mão no rosto
gm=lambda q:G(.075,.20,-.02) if q=='l' else G(.07,.13,-.04)
es('muay-thai',2.8,[
 (0,dict(hip=(-.02,1.0),side=0,lean=4,chest=10,look=6,cab=0,face=0,hy=-22,hr=0,torce=0,L=C(.12,.18,10),R=C(.15,-.22,40,18),l=gm('l'),r=gm('r'))),
 (.24,dict(hip=(-.02,.985))),
 (.50,dict(hip=(.10,.98),side=.06,hy=-6,hr=3,L=C(.20,.26,46),R=C(.15,-.22,30,46),l=G(.03,.20,-.02),r=B((.45,.35,-.82),(-.05,.65,.75),pron=20,**PUNHO))),
 (.70,dict(hip=(.14,1.03),side=.10,lean=2,chest=6,hy=46,hr=14,L=C(.20,.26,86,24),R=A(34,88,58,40),l=G(.03,.20,-.02),r=B((.60,.10,-.78),(.45,.35,-.75),pron=20,**PUNHO))),
 (.86,dict(hip=(.15,1.05),side=.11,lean=0,chest=4,hy=88,hr=33,face=26,L=C(.20,.26,122,30),R=A(20,18,92,54),l=G(.02,.19,-.04),r=B((.62,-.35,-.68),(.55,-.40,-.72),pron=20,**PUNHO))),
 (.96,dict(hip=(.15,1.05),hy=94,hr=34,R=A(20,12,95,54))),
 (1.18,dict(hip=(.12,1.02),side=.08,hy=48,hr=14,face=8,L=C(.20,.26,88,22),R=A(36,90,54,35),l=G(.03,.20,-.02),r=B((.55,.10,-.82),(.20,.60,-.55),pron=20,**PUNHO))),
 (1.46,dict(hip=(.02,.98),side=.02,lean=6,chest=10,hy=-10,hr=2,face=0,L=C(.20,.26,30),R=C(.15,-.22,34,30),l=gm('l'),r=G(.09,.18,-.10))),
 (1.80,dict(hip=(-.02,.985),side=0,lean=4,hy=-22,hr=0,L=C(.12,.18,10),R=C(.15,-.22,40,18),l=gm('l'),r=gm('r'))),
 (2.3,dict(hip=(-.02,1.0))),
],['quads','glutes','abs','calves'],lambda g,m,t:luvas(g,m),54,6)

# ---- boxe: jab e direto. A mão que não bate fica no queixo; no direto, o quadril e o pé de trás giram juntos
gb=lambda q:G(.08,.24,-.07) if q=='l' else G(.055,.135,-.09)
es('boxe',2.0,[
 (0,dict(hip=(-.04,.94),side=0,lean=10,chest=14,look=8,cab=0,face=0,hy=-26,torce=0,L=C(.15,.24,14),R=C(.21,-.26,46,18),l=gb('l'),r=gb('r'))),
 (.16,dict(hip=(-.04,.925),hy=-24)),
 (.32,dict(hip=(.03,.93),hy=-36,torce=-6,L=C(.15,.27,14),R=C(.21,-.26,46,26),l=B((.10,.99,.10),(-.06,1,.05),pron=88,**PUNHO),r=gb('r'))),
 (.38,dict(hip=(.03,.93))),
 (.54,dict(hip=(.0,.92),hy=-12,torce=2,l=gb('l'),r=G(.07,.19,-.09))),
 (.70,dict(hip=(.06,.915),lean=12,chest=16,hy=34,torce=14,R=C(.21,-.26,2,42),l=G(.06,.17,-.07),r=B((.02,.99,.10),(-.10,1,.04),pron=88,**PUNHO))),
 (.78,dict(hip=(.06,.915))),
 (1.02,dict(hip=(-.02,.93),lean=10,chest=14,hy=-22,torce=0,R=C(.21,-.26,42,20),l=gb('l'),r=gb('r'))),
 (1.30,dict(hip=(-.04,.915),side=.03,hy=-26,L=C(.15,.24,14))),
 (1.62,dict(hip=(-.04,.94),side=-.02)),
],['shoulders','triceps','abs','calves'],lambda g,m,t:luvas(g,m),-44,6)

# ---- caratê: gyaku-zuki em zenkutsu-dachi. Um punho sai enquanto o outro volta para o quadril; o quadril fecha de frente
hik=lambda:B((.24,-.78,-.58),(-.02,.99,.06),pron=-78,**PUNHO)
gk=lambda:B((.14,.96,-.22),(-.04,.99,.12),pron=40,**PUNHO)
es('carate',2.33,[
 (0,dict(hip=(-.02,.83),lean=0,chest=0,look=0,cab=0,face=0,hy=-42,torce=0,L=C(.17,.46,4),R=C(.17,-.64,34),l=gk(),r=hik())),
 (.34,dict(hip=(-.03,.83),hy=-44)),
 (.50,dict(hip=(.05,.82),hy=4,r=B((.05,.99,.0),(-.12,.99,.0),pron=88,**PUNHO),l=hik())),
 (.60,dict(hip=(.06,.82),hy=6)),
 (1.15,dict(hip=(.06,.82),hy=6)),
 (1.60,dict(hip=(-.02,.83),hy=-42,l=gk(),r=hik())),
],['chest','triceps','quads','abs'],lambda g,m,t:faixa(g,m),50,6)

# ---- natação: crawl. Um braço puxa enquanto o outro volta, cotovelo alto, corpo gira no próprio eixo, seis pernadas por ciclo
def crawl():
    D=2.; ciclo=[(0,(.10,1,-.02),(-.04,1,-.06)),(.16,(.20,.97,-.14),(-.02,.92,-.40)),(.30,(.42,.86,-.30),(-.12,.40,-.92)),(.42,(.55,.40,-.74),(-.38,-.02,-.92)),(.52,(.42,-.30,-.86),(-.12,-.62,-.78)),(.60,(.22,-.86,-.44),(.06,-.99,-.14)),
      (.68,(.30,-.76,.58),(.32,-.84,-.10)),(.78,(.46,-.12,.88),(.36,.42,-.42)),(.88,(.36,.62,.70),(-.02,.93,-.24)),(.95,(.22,.95,.22),(-.06,.95,-.30))]
    pr=[70,72,60,45,35,20,20,40,70,80]
    f=lambda u:(lambda a:B(a[0],a[1],para=(0,.2,-1),pron=a[2],bend=4,**LAMINA))((suave(u%1,[c[0] for c in ciclo],[c[1] for c in ciclo],1),suave(u%1,[c[0] for c in ciclo],[c[2] for c in ciclo],1),suave(u%1,[c[0] for c in ciclo],pr,1)))
    K=[]; N=24
    for i in range(N):
        u=i/N; rol=-38*math.cos(2*math.pi*(u-.30)); pe=lambda s:(lambda x:A(-91+9*x,8+10*max(0,math.sin(6*math.pi*u+s*math.pi+1.2))+3,1,66))(math.sin(6*math.pi*u+s*math.pi))
        gi=math.exp(-((u-.76+.0)/.10)**2) # respira para a direita quando o braço direito volta
        K.append((u*D,dict(hip=(0,.6+.008*math.cos(4*math.pi*u)),lean=90,chest=86,look=80,face=0,hr=rol,cab=rol*.25+62*gi*0-0,r=f(u),l=f(u+.5),L=pe(0),R=pe(1))))
    return K
es('natacao',2.,crawl(),['back','shoulders','triceps','abs'],None,80,5,chao=False)

# ---- surfe: base com os joelhos dobrados e para dentro. Agacha na borda da frente, estende e vira para a de trás
def prancha(T,s,f,out,incl,u0=.13,jo=0):
    """Pé preso na prancha, que inclina `incl` graus (positivo: borda dos dedos para baixo)."""
    return dict(at=(s,f*Cs(incl)+F*S(incl),u0-f*S(incl)+F*Cs(incl)),pitch=incl,out=out,cola=1,jo=jo)
def tabua(m,alt=F):
    """Eixos da prancha a partir dos dois pés: centro do deque, para a frente dela, para cima."""
    a,b=Vector(m.ank['l']),Vector(m.ank['r']); x=(a-b).normalized(); d=[]
    for q in 'lr': R=Matrix(m.R['foot_'+q].tolist()); d.append(R@Vector((0,0,1)))
    z=(d[0]+d[1]); z=(z-x*z.dot(x)).normalized(); return (a+b)/2-z*alt,x,z
def gr_surfe(g,m,t):
    c,x,z=tabua(m,F+.030); y=z.cross(x); R=Matrix((x,y,z)).transposed(); o=g.ball(c+x*.06,1.,'branco',(1.02,.26,.032),R)
    q=g.ball(c+x*.06+z*.0035,1.,'aco',(1.0,.012,.030),R)
    for s in(-1,1): g.placa([(.0,.0),(.10,.0),(.02,-.13),(-.015,-.13)],-.004,.004,'frame',(s*0,0)).matrix_world=Matrix.Translation(c-x*.80+y*s*.10-z*.015)@Matrix((y,-x,z)).transposed().to_4x4()
b_s=lambda a,b,k=.0:B((.88,.35,a),(.72,.55,b),pron=70)
es('surfe',4.6667,[
 (0,dict(hip=(-.14,.80),side=.02,lean=24,chest=18,look=4,cab=0,face=66,hy=26,torce=16,hr=0,L=prancha(0,.40,-.03,44,0,jo=-22),R=prancha(0,.42,-.03,4,0,jo=26),l=B((.80,.50,-.12),(.62,.74,.18),pron=70),r=B((.86,-.20,.10),(.70,.30,.50),pron=60))),
 (1.05,dict(hip=(-.02,.64),lean=36,chest=26,look=2,face=70,hy=22,torce=6,L=prancha(0,.40,-.03,44,13,jo=-22),R=prancha(0,.42,-.03,4,13,jo=26),l=B((.70,.55,-.45),(.55,.80,-.10),pron=70),r=B((.92,-.10,.35),(.75,.25,.55),pron=60))),
 (1.55,dict(hip=(-.02,.655))),
 (2.45,dict(hip=(-.16,.93),side=.05,lean=14,chest=8,look=4,face=78,hy=36,torce=34,L=prancha(0,.40,-.03,44,0,jo=-22),R=prancha(0,.42,-.03,4,0,jo=26),l=B((.72,.40,.30),(.60,.50,.60),pron=70),r=B((.75,.45,.10),(.30,.85,.35),pron=60))),
 (3.35,dict(hip=(-.28,.72),side=.02,lean=38,chest=30,look=6,face=58,hy=14,torce=-10,L=prancha(0,.40,-.03,44,-10,jo=-22),R=prancha(0,.42,-.03,4,-10,jo=26),l=B((.72,.68,-.10),(.40,.88,.25),pron=70),r=B((.85,-.42,.15),(.80,-.10,.50),pron=60))),
 (3.75,dict(hip=(-.27,.73))),
],['quads','glutes','abs','calves'],gr_surfe,20,9)

# ---- skate: ollie. Agacha, bate o tail, o pé da frente sobe raspando, nivela a prancha no ar e cai com os joelhos dobrados
def sk(h,a,sl,sr,x=0,ol=26,or_=6,pr=0): # h: altura do deque no meio; a: bico para cima
    f=-.03; w=lambda s,l,o,p:dict(at=((x+s*Cs(a)*(1)-F*S(a))*l,f,h+s*S(a)+F*Cs(a)),pitch=p,out=o,nx=a,cola=1,jo=(-14 if l>0 else 20)); return w(sl,1,ol,0),w(-sr,-1,or_,pr)
def gr_skate(g,m,t):
    c,x,z=tabua(m,F); y=z.cross(x); c=c+x*(-.5*(Vector(m.ank['l'])-Vector(m.ank['r'])).length); T=t*2.8; sr=curva(T,[(0,.20),(.42,.33),(1.0,.33),(1.7,.33),(2.3,.20),(2.8,.20)]); c=c+x*sr # meio da prancha: conta a partir do pé de trás
    R=Matrix((x,y,z)).transposed(); W=lambda a,b,d:c+x*a+y*b+z*d
    o=[(-.43,.055),(-.37,.028),(-.27,.0),(.27,.0),(.37,.028),(.43,.055)]
    for (a,h),(b,k) in zip(o,o[1:]):
        L=math.hypot(b-a,k-h); an=math.atan2(k-h,b-a); lx=x*math.cos(an)+z*math.sin(an); lz=z*math.cos(an)-x*math.sin(an); g.box(W((a+b)/2,0,(h+k)/2-.008),(L+.012,.20 if abs(a+b)<.75 else .17,.014),Matrix((lx,y,lz)).transposed(),'couro',.006)
    for a in(-.21,.21):
        g.box(W(a,0,-.024),(.07,.05,.022),R,'aco',.006); g.cyl(W(a,-.075,-.045),W(a,.075,-.045),.009,'aco')
        for b in(-.085,.085): g.cyl(W(a,b-.018,-.050),W(a,b+.018,-.050),.030,'branco')
def LR(*a,**k): l,r=sk(*a,**k); return dict(L=l,R=r)
es('skate',2.8,[
 (0,dict(hip=(-.08,.90),side=.0,lean=20,chest=12,look=6,cab=0,face=62,hy=14,torce=14,hr=0,**LR(.088,0,.20,.20),l=B((.62,.30,-.72),(.50,.65,-.35)),r=B((.62,.05,-.78),(.45,.55,-.55)))),
 (.42,dict(hip=(-.13,.66),lean=44,chest=34,look=14,face=50,hy=8,torce=4,**LR(.088,0,.12,.33),l=B((.45,.45,-.77),(.15,.70,-.65)),r=B((.55,.10,-.82),(.30,.45,-.80)))),
 (.56,dict(hip=(-.07,.92),lean=22,chest=16,look=14,**LR(.20,26,.12,.33,pr=24),l=B((.80,.35,-.20),(.60,.55,.30)),r=B((.85,.0,-.25),(.70,.30,.35)))),
 (.70,dict(hip=(-.05,1.19),lean=20,chest=14,look=16,**LR(.42,28,.18,.33,pr=26),l=B((.88,.25,.30),(.55,.35,.75)),r=B((.90,-.05,.25),(.60,.25,.75)))),
 (.86,dict(hip=(-.06,1.27),lean=28,chest=20,look=18,hy=10,**LR(.56,3,.24,.33,pr=6),l=B((.92,.25,.20),(.70,.40,.60)),r=B((.92,-.10,.20),(.72,.20,.62)))),
 (1.02,dict(hip=(-.06,1.17),lean=22,chest=16,look=16,**LR(.36,0,.25,.33),l=B((.92,.25,.05),(.75,.45,.40)),r=B((.92,-.05,.10),(.75,.25,.50)))),
 (1.16,dict(hip=(-.07,.93),lean=24,chest=18,**LR(.088,0,.25,.33),l=B((.85,.35,-.25),(.65,.65,.10)),r=B((.88,.0,-.25),(.65,.40,.15)))),
 (1.34,dict(hip=(-.13,.68),lean=40,chest=30,look=10,**LR(.088,0,.25,.33),l=B((.75,.45,-.45),(.45,.80,-.10)),r=B((.80,.10,-.55),(.50,.60,-.25)))),
 (1.75,dict(hip=(-.09,.86),lean=24,chest=16,look=6,face=62,hy=14,torce=12,**LR(.088,0,.25,.33),l=B((.70,.35,-.60),(.50,.65,-.20)),r=B((.70,.05,-.70),(.45,.55,-.40)))),
 (2.3,dict(hip=(-.08,.905),lean=20,chest=12,**LR(.088,0,.20,.20),l=B((.62,.30,-.72),(.50,.65,-.35)),r=B((.62,.05,-.78),(.45,.55,-.55)))),
],['quads','calves','glutes','abs'],gr_skate,20,8)

# ---- ioga: guerreiro II. Joelho em cima do tornozelo, perna de trás esticada, tronco no meio, braços na linha dos ombros, olhar na mão da frente
br=lambda a,b:B((1,.0,a),(1,.02,b),para=(0,1,.0),pron=0,**LAMINA)
es('ioga',7.,[
 (0,dict(hip=(0,.855),side=-.06,lean=0,chest=0,look=0,cab=0,face=20,hy=0,torce=0,L=dict(C(.66,.02,82),polo=(1,.12,.12)),R=dict(C(.80,-.02,6),polo=(.55,1,0)),l=B((.55,.10,-.84),(.45,.22,-.86),pron=10,**LAMINA),r=B((.55,.10,-.84),(.45,.22,-.86),pron=10,**LAMINA))),
 (1.0,dict(hip=(0,.855),face=50,l=br(-.02,.0),r=br(-.02,.0))),
 (2.4,dict(hip=(0,.665),side=.075,face=78,l=br(.01,.02),r=br(.01,.02))),
 (3.4,dict(hip=(0,.655))),
 (4.4,dict(hip=(0,.665),face=78,l=br(.01,.02),r=br(.01,.02))),
 (5.8,dict(hip=(0,.855),side=-.06,face=45,l=br(-.02,.0),r=br(-.02,.0))),
],['quads','glutes','shoulders','adductors'],None,14,6)

# ---- remo: pernas, tronco e braços para puxar; braços, tronco e pernas para voltar, na metade da velocidade
def gr_remo(g,m,t):
    g.viga(P(0,-.66,.20),P(0,1.20,.235),.07,.075); g.cyl(P(.18,-.62,.03),P(-.18,-.62,.03),.022,'rubber'); g.viga(P(0,-.62,.20),P(0,-.62,.04),.05,.06,'frame')
    g.cyl(P(.05,1.46,.42),P(-.05,1.46,.42),.255,'couro'); g.cyl(P(.055,1.46,.42),P(-.055,1.46,.42),.19,'rubber'); g.cyl(P(.06,1.46,.42),P(-.06,1.46,.42),.05,'aco'); g.viga(P(.22,1.50,.035),P(-.22,1.50,.035),.05,.06,'frame'); g.viga(P(0,1.18,.235),P(0,1.46,.19),.07,.075); g.viga(P(0,1.50,.18),P(0,1.50,.04),.05,.06,'frame')
    [g.box(P(s*.105,.635,.335),(.105,.028,.30),Matrix.Rotation(math.radians(-42),3,'X'),'rubber') for s in(-1,1)]; g.viga(P(0,.70,.22),P(0,.67,.36),.06,.05,'frame')
    for s in(-1,1): g.tube([P(s*.050,.545,.41),P(s*.105,.515,.445),P(s*.160,.545,.41)],.012,'couro')
    h=m.X['pelvis']; f=-float(h[1]); g.ball(P(0,f+.03,.305),1,'rubber',(.155,.125,.035)); g.box(P(0,f+.03,.262),(.09,.16,.03),None,'aco',.008)
    a,b=Vector(m.grip['l']),Vector(m.grip['r']); e=(a-b).normalized(); g.cyl(a+e*.06,b-e*.06,.0155,'rubber'); g.cyl((a+b)/2,P(0,1.24,.56),.004,'wire'); g.box(P(0,1.25,.55),(.05,.09,.07),None,'frame',.01)
rm=lambda f,u,p=(.3,-.4,-1),s=.21:M((s,f,u),p,pron=84,bend=0,**PUNHO)
pr=dict(at=(.105,.555,.375),pitch=42,out=4,polo=(.10,.35,1),rot=0)
es('remo',2.8,[
 (0,dict(hip=(.235,.435),lean=26,chest=30,look=8,cab=0,face=0,L=pr,R=pr,l=rm(1.02,.80),r=rm(1.02,.80))),
 (.10,dict(hip=(.225,.435))),
 (.45,dict(hip=(-.14,.435),lean=20,chest=22,look=6,l=rm(.60,.79),r=rm(.60,.79))),
 (.68,dict(hip=(-.33,.435),lean=-4,chest=-2,look=2,l=rm(.20,.78,(.45,-.8,-.7)),r=rm(.20,.78,(.45,-.8,-.7)))),
 (.90,dict(hip=(-.355,.435),lean=-20,chest=-14,look=0,l=rm(-.245,.79,(.50,-1,-.25)),r=rm(-.245,.79,(.50,-1,-.25)))),
 (1.0,dict(hip=(-.355,.435))),
 (1.24,dict(lean=-16,chest=-10,l=rm(.08,.78,(.45,-.8,-.7)),r=rm(.08,.78,(.45,-.8,-.7)))),
 (1.55,dict(hip=(-.35,.435),lean=12,chest=16,look=4,l=rm(.36,.79),r=rm(.36,.79))),
 (1.80,dict(hip=(-.27,.435),lean=22,chest=26,look=6,l=rm(.50,.79),r=rm(.50,.79))),
 (2.55,dict(hip=(.18,.435),lean=26,chest=30,look=8,l=rm(.96,.80),r=rm(.96,.80))),
],['back','quads','biceps','hamstrings','glutes'],gr_remo,-62,8)

# ---- dança: samba no pé. Um pé vai atrás na ponta, o da frente recebe o peso, o de trás volta; o quadril cai para o lado do apoio
def passo(s,f,pitch=0,h=0,out=11,jo=0):
    """Pé que nunca sai da direção dele: calcanhar levantado gira na ponta, `h` é a altura no ar. Os dois pés ficam assim o ciclo inteiro."""
    return dict(at=(s,f+.135*(1-Cs(pitch)),F+.135*S(pitch)+h),pitch=pitch,out=out,rot=0,nx=0,jo=jo,cola=1)
def samba():
    D=1.4; h=D/2; K=[]
    # o pé que começa indo para trás: (fração da meia volta, frente, calcanhar, altura); na outra meia volta ele é o de apoio, na frente
    tras=[(0,-.20,36,0),(.30,-.19,40,0),(.62,-.04,24,.055),(.85,.085,4,.015)]; frente=[(0,.10,0,0),(.30,.095,10,0),(.62,.10,0,0),(.85,.07,14,0)]
    quad=[(.040,7,0,.925),(-.012,-1,.018,.940),(.034,6,.022,.930),(.004,0,.0,.945)] # peso, queda do quadril, para a frente, altura
    mao=[lambda pr:B((.52,.40,-.70),(-.12,.90,.42),pron=pr,**SOLTA),lambda pr:B((.60,-.38,-.72),(.42,.30,-.62),pron=pr,**SOLTA)]; meio=B((.60,.06,-.80),(.18,.84,-.05),pron=35,**SOLTA)
    for v,s in((0,1),(1,-1)): # s=1: apoio no pé esquerdo, o direito vai atrás
        a,t=('L','R') if s>0 else ('R','L'); ma,mt=('l','r') if s>0 else ('r','l')
        for (u,ft,pt,ht),(_,ff,pf,hf),(dx,hr,hf_,alt) in zip(tras,frente,quad):
            k=dict(cab=0,face=0,look=-2,lean=5,chest=0,hip=(hf_-.03,alt),side=s*dx,hr=s*hr,tomba=-s*hr*1.15,hy=-s*(10-14*u),torce=s*(13-18*u)); k[a]=passo(.105,ff,pf,hf); k[t]=passo(.10,ft,pt,ht,14)
            k[mt],k[ma]=(mao[0](35),mao[1](35)) if u<.5 else (meio,meio) if u<.7 else (mao[1](35),mao[0](35)) if u>.9 else (B((.62,-.16,-.78),(.32,.62,-.36),pron=35,**SOLTA),B((.56,.24,-.76),(.04,.92,.18),pron=35,**SOLTA)); K.append((v*h+u*h,k))
    return D,K
es('danca',*samba(),['quads','calves','glutes','abs'],None,28,6)

# ---- judô: ippon seoi nage. Os instantes vêm de um vídeo do Special Judo Fitness Test, em que o arremesso é repetido: pegada, entrada de costas
# com o braço por baixo da axila, parceiro carregado no ombro, giro inteiro por cima, queda de costas e a manga ainda na mão
DJ=.80 # distância até o parceiro, que olha para cá
G4=Matrix.Translation(P(0,DJ,0))@Matrix.Rotation(math.pi,4,'Z')
la=lambda v:(-v[0],DJ-v[1],v[2]) # do lugar de um (esquerda, frente, cima) para o do outro
MEIO=B((.4,.5,-.8),(-.1,.9,.2),**PUNHO); JD=3.5; FIM=(2.85,3.40) # neste trecho, a cena do fim se desfaz na do começo
pz=lambda x,f,p=0,o=12,h=0,l=1:passo(x*l,f,p,h,o) # x: para a esquerda de quem joga; l=-1 no pé direito
D_=-1
QUEM=Gesto(JD,[(t,dict(k,l=MEIO,r=MEIO)) for t,k in [ # quem joga
 (0,dict(hip=(-.02,.985),side=0,lean=7,chest=8,look=3,cab=0,face=0,hy=0,hr=0,tomba=0,torce=0,shrug=0,L=pz(.15,.06),R=pz(-.17,-.04,4,16,0,D_))),
 (.20,dict(hip=(.05,.975),lean=5,chest=4,L=pz(.15,.06),R=pz(-.10,.16,12,10,.05,D_))),
 (.40,dict(hip=(.23,.93),side=.05,lean=6,chest=8,look=6,hy=44,torce=6,face=36,L=pz(.14,.10,26,34),R=pz(.10,.47,4,-34,0,D_))),
 (.62,dict(hip=(.41,.84),side=.02,lean=10,chest=14,look=8,hy=128,torce=4,face=120,L=pz(-.08,.34,18,112,.04),R=pz(.13,.49,16,-120,0,D_))),
 (.82,dict(hip=(.455,.775),side=0,lean=20,chest=26,look=14,hy=180,torce=0,face=180,L=pz(-.19,.43,0,190),R=pz(.19,.45,0,-170,0,D_))),
 (1.02,dict(hip=(.44,.80),lean=36,chest=46,look=30)),
 (1.20,dict(hip=(.47,.89),lean=66,chest=82,look=62)),
 (1.38,dict(hip=(.50,.93),lean=84,chest=108,look=96,torce=6)),
 (1.56,dict(hip=(.50,.92),lean=86,chest=112,look=98,torce=10)),
 (1.74,dict(hip=(.48,.88),lean=70,chest=94,look=70,torce=8)),
 (1.98,dict(hip=(.45,.90),lean=46,chest=62,look=42,torce=4)),
 (2.40,dict(hip=(.44,.92),lean=38,chest=50,look=36,torce=2)),
 (3.0,dict(hip=(.44,.92),lean=37,chest=49,look=36,torce=2)),
]])
UK=Gesto(JD,[(t,dict(k,l=MEIO,r=MEIO)) for t,k in [ # o parceiro, no lugar dele. `lean` é o giro do corpo inteiro: 90 deitado no ombro, 180 de ponta-cabeça, 270 de costas no chão
 (0,dict(hip=(-.02,1.0),side=0,lean=5,chest=6,look=2,cab=0,face=0,hy=0,hr=0,tomba=0,torce=0,L=C(.17,-.02,16),R=C(.15,.05,12))),
 (.40,dict(hip=(.03,1.01),lean=9,chest=12,look=4)),
 (.62,dict(hip=(.06,1.02),lean=16,chest=22,look=12,L=C(.17,-.02,16,14),R=C(.15,.05,12,14))),
 (.82,dict(hip=(.09,1.03),lean=26,chest=38,look=30,L=C(.17,-.02,16,30),R=C(.15,.05,12,30))),
 (1.02,dict(hip=(.12,1.08),lean=44,chest=62,look=56,L=C(.17,.0,16,52),R=C(.15,.07,12,52))),
 (1.20,dict(hip=(.22,1.19),lean=78,chest=106,look=110,L=A(-26,46,8,40),R=A(-14,56,6,40))),
 (1.38,dict(hip=(.52,1.23),lean=126,chest=156,look=164,L=A(-84,52,14,40),R=A(-66,64,12,40))),
 (1.56,dict(hip=(.98,1.04),lean=182,chest=202,look=218,L=A(-178,26,24,40),R=A(-158,38,20,40))),
 (1.70,dict(hip=(1.32,.68),lean=230,chest=238,look=258,L=A(-216,34,20,36),R=A(-196,48,16,36))),
 (1.82,dict(hip=(1.50,.21),lean=264,chest=260,look=288,L=A(-228,58,16,24),R=A(-212,76,12,24))),
 (1.96,dict(hip=(1.54,.165),lean=270,chest=266,look=296,L=A(-220,92,16,26),R=A(-212,108,12,28))),
 (2.40,dict(hip=(1.54,.165),lean=270,chest=266,look=296,L=A(-214,112,14,30),R=A(-210,118,12,30))),
 (3.0,dict(hip=(1.54,.165),lean=270,chest=266,look=292)),
]])
OJ=Osso()
S3=lambda v:np.array([v[0],-v[1],v[2]],float) # (esquerda, frente, cima) ↔ eixos do desenho
def no(osso,v): # ponto preso a um osso, contado em (esquerda, frente, cima) a partir dele
    return S3(OJ.X[osso]+OJ.R[osso]@S3(v))
def chaves(T,K,g):
    """Anda de um alvo ao outro: `K` é (instante, nome) e `g[nome]` diz onde ele está agora."""
    i=max([j for j,(t,_) in enumerate(K) if t<=T] or [0]); a=np.array(g[K[i][1]],float)
    if i+1==len(K): return a
    u=VZ((T-K[i][0])/(K[i+1][0]-K[i][0])); return a+(np.array(g[K[i+1][1]],float)-a)*u
def leva(f,p,n,alvo,polo,pron,folga=.985):
    """Mão fechada no alvo; o cotovelo aponta para `polo`, contado no tronco. Longe demais, ela para no caminho."""
    x=1 if n=='l' else -1; q=n; R=OJ.R['spine_03']; w=S3(R@S3((polo[0]*x,polo[1],polo[2]))); om=S3(OJ.X['upperarm_'+q]); d=np.array(alvo,float)-om; L=.555*folga; D=np.linalg.norm(d); a=om+d*min(1,L/D)
    r=f.alcanca(p,M((a[0]*x,a[1],a[2]),(w[0]*x,w[1],w[2]),para=(0,.5,1),pron=pron,**PUNHO),n); return r
def solto_(ua,fa,x,pron=35):
    """Braço livre, com direções contadas no tronco (fora, frente, cima)."""
    R=OJ.R['spine_03']; g=lambda v:(lambda w:(w[0]*x,w[1],w[2]))(S3(R@S3((v[0]*x,v[1],v[2])))); return B(g(n1(ua)),g(n1(fa)),g(dobra(ua)),pron,**SOLTA)
_dj={}
def dupla_judo(t):
    """As pegadas saem do corpo do outro em cada quadro. O braço direito do parceiro passa por cima do ombro de quem joga e fica preso até o fim."""
    k=round((t%1)*1e5)
    if k in _dj: return _dj[k]
    T=(t%1)*JD; T=0. if T>=FIM[1] else min(T,FIM[0]); p,u=QUEM.base(T),UK.base(T); v0={**p,'hand':MEIO,'hand2':MEIO}; w0={**u,'hand':MEIO,'hand2':MEIO}
    OJ.solve(v0); gola_q=no('spine_03',(.075,.075,.075)); peito=no('spine_03',(.06,.30,.02)); ombro_d=no('spine_03',(-.21,.02,.27)); alto=no('spine_03',(.02,.36,-.06))
    # mão direita do parceiro: gola, por cima do ombro até a frente do peito e, no chão, puxada para cima
    OJ.solve(w0); omb=np.array(la(S3(OJ.X['upperarm_r'])),float); puxa=omb+(alto-omb)*.8
    al=chaves(T,[(0,'gola'),(.30,'gola'),(.72,'peito'),(1.45,'peito'),(1.85,'puxa')],dict(gola=gola_q,peito=peito,puxa=puxa)); u['hand2']=leva(UK,w0,'r',la(al),(.7,-.1,-.7) if T<.5 else (.8,.2,-.3),35); w0={**w0,'hand2':u['hand2']}
    OJ.solve(w0); cot,mao,ombu=[np.array(la(S3(z)),float) for z in(OJ.elbow['r'],OJ.X['hand_r'],OJ.X['upperarm_r'])]; gola_u=np.array(la(no('spine_03',(.075,.075,.075))),float); ante=mao+(cot-mao)*.22
    OJ.solve(v0); Rq=OJ.R['spine_03']; fr=lambda v:S3(Rq@S3(v))
    # quem joga: a esquerda não larga a manga; a direita solta a gola, entra por baixo da axila e prende o braço
    p['hand']=leva(QUEM,v0,'l',ante+fr((.0,-.03,-.055)),(.8,-.3,-.5),45)
    p['hand2']=leva(QUEM,v0,'r',chaves(T,[(0,'gola'),(.26,'gola'),(.70,'prende'),(1.45,'prende'),(1.90,'manga')],dict(gola=gola_u,prende=ombu+(cot-ombu)*.55+fr((-.06,.05,.06)),manga=mao+(cot-mao)*.55+fr((-.03,-.02,-.05)))),(.8,-.1,-.6) if T<.5 else (.35,.75,-.75),35)
    OJ.solve({**p}); me=np.array(la(S3(OJ.elbow['r'])),float)
    # a mão esquerda do parceiro larga a manga, balança e bate no tatame
    OJ.solve(w0); a=leva(UK,w0,'l',me+np.array((.02,.05,-.04)),(.7,-.2,-.7),45); OJ.solve(w0)
    K=[(0,None),(.34,None),(.72,((.62,.55,-.45),(.05,.95,.10))),(1.10,((.80,.45,-.10),(.45,.80,.05))),(1.42,((.85,.45,.10),(.75,.55,.30))),(1.70,((.92,.25,-.10),(.90,.35,.05))),(1.84,((.86,.02,-.50),(.88,.02,-.46))),(3.5,((.86,.0,-.50),(.88,.03,-.46)))]
    i=max(j for j,(z,_) in enumerate(K) if z<=T); q=VZ((T-K[i][0])/(K[min(i+1,len(K)-1)][0]-K[i][0]) if i+1<len(K) else 0); A_=a if K[i][1] is None else solto_(*K[i][1],1); B_=A_ if i+1==len(K) else a if K[i+1][1] is None else solto_(*K[i+1][1],1)
    mis=lambda c:tuple(n1(np.array(A_[c])*(1-q)+np.array(B_[c])*q)); m_=lambda c:A_.get(c,0)*(1-q)+B_.get(c,0)*q; u['hand']=dict(ua=mis('ua'),fa=mis('fa'),para=mis('para'),pron=m_('pron'),bend=0,desv=0,**(PUNHO if (A_ is a and q<.35) else SOLTA)); _dj[k]=(p,u); return p,u
def gr_judo(g,m,t):
    from man import Man
    import bpy,quimono
    G=gr_judo
    if not hasattr(G,'u'):
        MT=gear.MATS; G.vz=quimono.vazio(); G.gi=[quimono.veste(m,MT['gi'],MT['gola'],MT['faixa'])]
        u=G.u=Man(); u.ob.name='parceiro'; u.ob.data.materials.append(MT['uke']); G.gi.append(quimono.veste(u,MT['gi2'],MT['gola2'],MT['faixa2'])); quimono.tapa(u.ob,u.tapa,G.vz)
    u=G.u; u.solve(dupla_judo(t)[1])
    for o in(u.ob,u.arm,G.gi[1]): o.matrix_world=G4
    mostra(m,True)
    for w,o,mt in((m,G.gi[0],'faixa'),(u,G.gi[1],'faixa2')): # o nó e as pontas da faixa caem pela frente
        Z=G4 if w is u else Matrix.Identity(4); R=Matrix(w.R['spine_01'].tolist()); k=Vector(w.X['spine_01'])+R@(Vector(o['no'])-Vector(w.head['spine_01'])); fr=(R@Vector((0,-1,0))); g.ball(Z@k,.026,mt,(1.25,.7,.9),(Z.to_3x3()@R))
        for s in(-1,1): a=k+R@Vector((s*.040,-.012,-.040)); b=Vector((a.x+s*.03,a.y+fr.y*.02,a.z-.17)); g.tube([Z@k,Z@a,Z@((a+b)/2+fr*.012),Z@b],.014,mt)
    g.ball(G4@(Vector(u.X['head'])+Matrix(u.R['head'].tolist())@Vector((0,.02,.24))),.0002,'uke')
    for q in 'lr': g.ball(G4@Vector(u.X['ball_'+q]+(u.X['ball_'+q]-u.X['foot_'+q])*.62),.0002,'uke')
    for v in('head','spine_03','foot_l','foot_r','pelvis','calf_l','calf_r','hand_l','hand_r'): g.ball(G4@Vector(u.X[v])+Vector((0,0,-.06 if 'foot' in v else 0)),.0002,'uke') # só marcam o espaço dele no enquadramento
def mostra(m,sim):
    """Veste ou despe os dois: os outros esportes usam o mesmo corpo, sem quimono."""
    import bpy,quimono; G=gr_judo
    if not hasattr(G,'u'): return
    for o in(G.u.ob,*G.gi): o.hide_render=not sim
    for o in(m.ob,bpy.data.objects.get('pronto')):
        if o and bool(o.get('vestido'))!=sim: quimono.tapa(o,m.tapa if sim else None,G.vz); o['vestido']=sim
es('judo',JD,[(t,dict(k)) for t,k in QUEM.K],['back','glutes','hamstrings'],gr_judo,72,8)
moves.M['judo'].update(pose=lambda t:dupla_judo(t)[0],fino=60); E['judo']['fim']=FIM
