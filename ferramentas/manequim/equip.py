"""Os equipamentos, sozinhos."""
import sys,os; sys.path.insert(0,'.'); from look import *; import gear; from gear import P
os.makedirs('out/_equip',exist_ok=True); clear(); sc=studio(420,24); rig=Rig(); SAMPLES[0]=24; sc.render.threads_mode='FIXED'; sc.render.threads=1
V=Vector
def barra(g): g.barbell((0,0,0),(1,0,.0),L=1.05,plate=.21); 
def halteres(g):
    for c,a in((V((0,.10,.075)),(1,.35,0)),(V((.02,-.14,.075)),(1,-.25,0))): g.dumbbell(c,a,L=.15,r=.075)
def polia(g):
    # torre com roldana grande no alto, cabo e puxador: precisa se ler como polia
    g.cyl((-.17,0,.03),(-.17,0,1.12),.026,'frame'); g.cyl((.17,0,.03),(.17,0,1.12),.026,'frame'); g.box((0,0,1.12),(.44,.12,.07),None,'frame',.015); g.box((0,0,.03),(.52,.34,.05),None,'frame',.015)
    for k in range(7): g.box((0,0,.10+k*.062),(.27,.15,.052),None,'rubber' if k<4 else 'metal',.008)
    g.cyl((0,0,.5),(0,0,1.1),.008,'wire'); g.box((0,-.17,1.12),(.05,.28,.05),None,'frame',.012)
    c=V((0,-.34,1.04)); g.box((.045,-.32,1.07),(.014,.13,.17),None,'frame',.006); g.box((-.045,-.32,1.07),(.014,.13,.17),None,'frame',.006); g.cyl(c-V((.024,0,0)),c+V((.024,0,0)),.105,'metal',bev=.01); g.cyl(c-V((.030,0,0)),c+V((.030,0,0)),.078,'rubber',bev=.004); g.cyl(c-V((.056,0,0)),c+V((.056,0,0)),.022,'metal')
    g.cyl((0,-.445,1.04),(0,-.445,.70),.010,'wire'); g.ball((0,-.445,.69),.024,'metal'); g.cyl((-.21,-.445,.55),(0,-.445,.69),.012,'metal'); g.cyl((.21,-.445,.55),(0,-.445,.69),.012,'metal'); g.cyl((-.23,-.445,.55),(.23,-.445,.55),.022,'rubber')
def maquina(g):
    # cadeira com encosto, pilha de placas e braços de empurrar
    R=Matrix.Rotation(math.radians(-10),3,'X'); g.box((0,.02,.46),(.36,.40,.09),None,'pad',.035); g.box((0,.24,.84),(.34,.09,.66),R,'pad',.035); g.cyl((0,.02,.03),(0,.02,.42),.034,'frame'); g.cyl((0,-.12,.04),(0,.62,.04),.032,'frame'); g.cyl((-.26,-.12,.03),(.26,-.12,.03),.028,'frame')
    for x in(-.17,.17): g.cyl((x,.60,.03),(x,.60,1.42),.028,'frame')
    g.box((0,.60,1.42),(.44,.12,.07),None,'frame',.015); g.box((0,.60,.03),(.50,.32,.05),None,'frame',.015)
    for k in range(9): g.box((0,.60,.10+k*.064),(.27,.15,.054),None,'rubber' if k<5 else 'metal',.008)
    g.cyl((-.40,.36,1.24),(.40,.36,1.24),.026,'frame'); g.cyl((0,.36,1.24),(0,.60,1.24),.028,'frame')
    for x in(-1,1): g.tube([(x*.40,.36,1.24),(x*.42,.05,1.10),(x*.40,-.20,.92)],.024,'frame'); g.cyl((x*.40,-.20,.92),(x*.24,-.20,.92),.024,'rubber'); g.ball((x*.40,.36,1.24),.042,'frame')
def smith(g):
    for x in(-.42,.42): g.cyl((x,0,.03),(x,0,1.22),.022,'metal'); g.cyl((x,.13,.03),(x,.13,1.24),.030,'frame'); g.box((x,.05,.03),(.09,.46,.055),None,'frame',.014); g.cyl((x,0,1.20),(x,.13,1.20),.022,'frame')
    g.cyl((-.42,.13,1.24),(.42,.13,1.24),.030,'frame'); u=.72; g.cyl((-.66,0,u),(.66,0,u),.018,'metal')
    for x in(-1,1): g.cyl((x*.375,0,u),(x*.465,0,u),.050,'frame'); g.cyl((x*.52,0,u),(x*.57,0,u),.20,'rubber',bev=.014); g.cyl((x*.571,0,u),(x*.575,0,u),.085,'metal')
def kettle(g): g.kettle((0,0,.22),r=.10,axis=(1,0,0))
def elastico(g):
    pts=[(math.cos(a)*(.16+.02*math.cos(3*a)),math.sin(a)*.10,.02+.012*math.sin(2*a)) for a in np.linspace(0,2*math.pi,14)[:-1]]
    for k,(dx,h) in enumerate(((0,0),(.02,.045),(-.02,.09))): g.tube([(p[0]*(1-.08*k)+dx,p[1]*(1-.05*k),p[2]+h) for p in pts],.017,'band',True)
    for x,y in((-.21,-.10),(.20,-.13)): 
        g.tube([(x*.55,y*.9,.10),(x*.8,y*1.0,.07),(x,y,.05)],.012,'band'); a=V((x,y,.05)); d=V((x,y*.4,0)).normalized(); p=V((-d.y,d.x,0)); g.tube([a,a+d*.05+p*.055,a+d*.115+p*.055],.008,'wire'); g.tube([a,a+d*.05-p*.055,a+d*.115-p*.055],.008,'wire'); g.cyl(a+d*.115+p*.062,a+d*.115-p*.062,.019,'rubber')
def outros(g):
    g.ball((-.10,.05,.15),.15,'rubber'); g.box((.19,.04,.13),(.24,.24,.26),None,'pad',.012)
    pts=[(.02+math.cos(a)*(.13-.012*a/3),-.20+math.sin(a)*(.075-.006*a/3),.012+.0035*a) for a in np.linspace(0,14,44)]; g.tube(pts,.010,'band')
D=dict(barra=(barra,32,12),halteres=(halteres,20,30),polia=(polia,-56,8),maquina=(maquina,34,10),smith=(smith,30,10),kettlebell=(kettle,18,14),elastico=(elastico,14,38),outros=(outros,14,22))
for n,(f,az,el) in D.items():
    if len(sys.argv)>1 and n not in sys.argv[1].split(','): continue
    g=gear.Gear(); g.begin(); f(g); bpy.context.view_layer.update(); G=[]
    for o in g.o.values(): W=np.array(o.matrix_world); G.append((np.array([[*v,1] for v in o.bound_box])@W.T)[:,:3])
    q=rig.project(np.concatenate(G),az,el); lo,hi=q.min(0),q.max(0); c=(lo+hi)/2; R=np.array(Matrix.Rotation(math.radians(az),3,'Z')); ctr=R@np.array([c[0],0,0])+np.array([0,0,1])*(c[1]/math.cos(math.radians(el)))
    span=max(hi-lo)*1.04; e0=[l.data.energy for l in rig.l]; rig.aim(az,el,tuple(ctr),span)
    # luzes na distância do objeto
    s=max(span/2.0,.12); Rz=Matrix.Rotation(math.radians(az),3,'Z')
    for l,p,en in zip(rig.l,((-1.7,-2.2,2.4),(2.6,-2.2,.4),(2.0,2.2,1.8),(-2.2,2.0,1.0)),(150,40,170,90)): v=Vector(ctr)+Rz@Vector(p)*s; l.location=v; l.data.energy=en*s*s; l.data.size=.9*s; l.rotation_euler=(Vector(ctr)-v).to_track_quat('-Z','Y').to_euler()
    shot(os.path.abspath(f'out/_equip/{n}.png'))
    for o in g.o.values(): bpy.data.objects.remove(o)
    for l,size in zip(rig.l,(.8,2,.7,.7)): l.data.size=size
