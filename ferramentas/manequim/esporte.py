"""Esportes: o gesto inteiro, em ciclo. Cada um é uma lista de poses com o instante em segundos; o corpo passa por todas e volta à primeira.

Braço: B(braço, antebraço) são direções (fora, frente, cima); M(ponto) leva o punho a um lugar. Perna: C(...) é o pé no chão; A(...) é a perna no ar, em ângulos.
`para` diz para onde o antebraço dobra quando o braço está quase esticado; `pron` gira a palma (0 polegar para cima, 90 palma para baixo)."""
import math,sys,os
sys.path.insert(0,'.')
import numpy as np
from mathutils import Matrix,Vector
import moves
from moves import S,C as Cs,F,P,curva,ex
from man import Osso
OS=Osso(); LT,LC=.489,.497
n1=lambda v:np.asarray(v,float)/max(np.linalg.norm(v),1e-9)
ABERTA=dict(curl=(12,14,10),thumb=(0,0,0),off=.03); PUNHO=dict(curl=(66,84,48),fist=1); SOLTA=dict(curl=(26,32,22),thumb=(0,0,0),off=.03); BOLA=dict(curl=(20,24,18),thumb=(-14,0,0),off=.03); LAMINA=dict(curl=(3,3,3),thumb=(8,6,0),off=.03)
def gz(v,a): # gira em volta da vertical, para a esquerda do corpo; v e resposta em (esquerda, frente, cima)
    return np.array([v[0]*Cs(a)+v[1]*S(a),-v[0]*S(a)+v[1]*Cs(a),v[2]])
def dobra(ua):
    """Para onde o cotovelo dobra sem girar o ombro: à frente com o braço pendurado, para cima com ele à frente, para trás com ele no alto."""
    a=n1(ua); 
    if a[2]>.55: return (0,-.75,.5) if a[2]>.8 else tuple(n1((0,-.75*(a[2]-.55)*4,1)))
    R=Vector((0,0,-1)).rotation_difference(Vector(a)); return tuple(R@Vector((0,1,0)))
def B(ua,fa,para=None,pron=30,bend=0,desv=0,**k): return dict(ABERTA if not {'curl','rq','ub'}&set(k) else {},ua=tuple(n1(ua)),fa=tuple(n1(fa)),para=tuple(n1(para or dobra(ua))),pron=pron,bend=bend,desv=desv,**k)
def M(at,polo,para=None,pron=30,bend=0,desv=0,**k): return dict(ABERTA if not {'curl','rq','ub'}&set(k) else {},m=tuple(at),polo=tuple(polo),para=tuple(n1(para or (0,.5,1))),pron=pron,bend=bend,desv=desv,**k)
def NB(ub,dedos,polo,**k):
    """Mão na bola: `ub` vai do centro da bola até a palma, `dedos` é para onde eles apontam. Direções em (fora, frente, cima)."""
    ub=n1(ub); dedos=n1(dedos); dedos=n1(dedos-ub*(dedos@ub)); return dict(BOLA,ub=tuple(ub),dedos=tuple(dedos),polo=tuple(polo),para=(0,.45,.9),pron=30,bend=0,desv=0,**k)
def C(s,f,out=10,pitch=0,u=None,rot=0,nx=0,**k):
    """Pé no chão: com o calcanhar levantado (`pitch`), a ponta fica onde estava. `nx`: chão inclinado para o lado, como a prancha."""
    L=.135*(Cs(pitch)*1-1); return dict(at=(s-L*S(out)*0,f-L*Cs(out),(F if u is None else u)+.135*S(pitch)),pitch=pitch,out=out,rot=rot,nx=nx,**k)
def A(th,k,ab=0,pf=30,rot=0): return dict(th=th,k=k,ab=ab,pf=pf,rot=rot)
def Rm(ax,d): return np.array(Matrix.Rotation(math.radians(d),3,ax))
def quadril(p,x):
    """Centro da coxa (x: 1 esquerda, -1 direita) em (esquerda, frente, cima)."""
    G0=Rm('Z',p.get('hy',0))@Rm('Y',p.get('hr',0)); Rp=G0@Rm('X',p.get('lean',0)); q='l' if x>0 else 'r'; h0=(OS.head['thigh_l']+OS.head['thigh_r'])/2
    v=np.array([p.get('side',0),-p['hip'][0],p['hip'][1]])+Rp@(OS.head['thigh_'+q]-h0); return np.array([v[0],-v[1],v[2]])
def perna_ar(p,l,x):
    """Ângulos da coxa e do joelho → tornozelo, sentido do joelho. No referencial do quadril (só o giro)."""
    th,k,ab,rot=l['th'],l['k'],l['ab'],l['rot']; g=th-k
    tir=lambda v:np.array([v[0]*Cs(ab)-v[2]*S(ab),v[1],v[0]*S(ab)+v[2]*Cs(ab)]) # abre para fora
    co=tir(np.array([0,S(th),-Cs(th)])); ca=tir(np.array([0,S(g),-Cs(g)])); fr=tir(np.array([0,Cs(th),S(th)]))
    if rot: R=np.array(Matrix.Rotation(math.radians(rot),3,Vector(co))); ca=R@ca; fr=R@fr
    w=lambda v:gz((v[0]*x,v[1],v[2]),p.get('hy',0)); co,ca,fr=w(co),w(ca),w(fr); return quadril(p,x)+co*LT+ca*LC,co,ca,fr
def angulos(p,l,x):
    """O contrário: do pé no chão para os ângulos, para emendar com a perna no ar."""
    J=quadril(p,x); at=np.array(l['at'])*[x,1,1]; d=at-J; D=min(np.linalg.norm(d),(LT+LC)*.9985); dn=n1(d); a=(D*D+LT*LT-LC*LC)/(2*D); h=math.sqrt(max(0,LT*LT-a*a)); o=l['out']+4+l.get('rot',0); kp=np.array([S(o)*x,Cs(o),0]) if 'polo' not in l else np.array(l['polo'])*[x,1,1]; pn=n1(kp-dn*(kp@dn))
    K=J+dn*a+pn*h; An=J+dn*D; w=lambda v:gz(v,-p.get('hy',0))*[x,1,1]; co,ca=w(n1(K-J)),w(n1(An-K)); ab=math.degrees(math.atan2(co[0],-co[2])); th=math.degrees(math.asin(max(-1,min(1,co[1])))); k=math.degrees(math.acos(max(-1,min(1,co@ca))))
    q=dict(th=th,k=k,ab=ab,pf=0,rot=0); _,_,c0,f0=perna_ar(p,q,x); fr=w(pn); f0=w(f0); ax=co; fr=n1(fr-ax*(fr@ax)); q['rot']=math.degrees(math.atan2(np.cross(f0,fr)@ax,f0@fr)); g=math.degrees(math.asin(max(-1,min(1,n1(An-K)@n1([pn[0],pn[1],0])))))
    q['pf']=l['pitch']+g; q['toe']=-min(45,max(0,l['pitch'])); return q
def suave(t,T,V,D):
    """Curva em ciclo por (instante, valor); tuplas andam componente a componente."""
    if isinstance(V[0],tuple): return tuple(suave(t,T,[v[i] for v in V],D) for i in range(len(V[0])))
    k=[(a-D,b) for a,b in zip(T,V)]+list(zip(T,V))+[(a+D,b) for a,b in zip(T,V)]; return curva(t,k)
NUM=('side','lean','chest','look','twist','face','torce','tomba','hy','hr','cab','shrug')
def preenche(K):
    """Quem não aparece em uma pose repete a anterior."""
    ult={}
    for _ in range(2):
        for _,p in K:
            for k in list(ult):
                if k not in p: p[k]=ult[k]
            ult.update(p)
    return K
def encaixa(p,r,n,hn,pal):
    """Giro da palma e dobra do punho que mais aproximam a mão da orientação pedida, dentro do que um punho faz."""
    q='l' if n=='l' else 'r'; x=1 if n=='l' else -1; o=B((.4,0,-1),(0,.3,-1)); r0=dict(r,pron=0,bend=0,desv=0); OS.solve({**p,'hand':r0 if n=='l' else o,'hand2':r0 if n=='r' else o}); f0,k0=np.array(OS.dedos[q]),np.array(OS.eixo[q]); hn,pal=n1(hn),n1(pal)
    def nota(pr,be,de):
        k=k0*np.cos(np.radians(-pr*x))[...,None]+np.cross(f0,k0)*np.sin(np.radians(-pr*x))[...,None]; h=np.broadcast_to(f0,k.shape); pa=np.cross(h,k)*x; cb,sb=np.cos(np.radians(be))[...,None],np.sin(np.radians(be))[...,None]; h,pa=h*cb+pa*sb,pa*cb-h*sb; cd,sd=np.cos(np.radians(de))[...,None],np.sin(np.radians(de))[...,None]; h=h*cd+k*sd
        return 1.4*(1-pa@pal)+(1-h@hn)+.00004*(be*be*.25+de*de)+.00001*np.maximum(0,np.abs(pr-10)-70)**2+9*((np.abs(be)>78)|(np.abs(de)>32)|(pr<-92)|(pr>106))
    c=(0,0,0)
    for i,passo in enumerate((15,5,1.5)):
        V=[np.arange(-90,106,15.),np.arange(-75,76,15.),np.arange(-30,31,15.)] if i==0 else [c[j]+passo*np.arange(-(2 if i==1 else 3),(2 if i==1 else 3)+1) for j in range(3)]
        g=np.meshgrid(*V,indexing='ij'); e=nota(*g); j=np.unravel_index(e.argmin(),e.shape); c=tuple(float(w[j]) for w in g); best=(float(e[j]),*c)
    return dict(r,pron=float(best[1]),bend=float(best[2]),desv=float(best[3]),nota=best[0])
RAIO=dict(bas=.12,han=.095)
class Gesto:
    def __init__(self,D,K,bola=None,raio=.12,cabo=30,chao=True):
        self.D=D; self.chao=chao; self.bola=bola; self.raio=raio; self.cabo=cabo; self.K=preenche([(t,dict(p)) for t,p in K]); self.T=[t for t,_ in K]; ks=[p for _,p in self.K]
        self.corpo={k:[p.get(k,0) for p in ks] for k in ('hip',)+NUM if any(k in p for p in ks)}
        if 'chest' not in self.corpo: self.corpo['chest']=self.corpo['lean']
        if 'look' not in self.corpo: self.corpo['look']=[c*.5 for c in self.corpo['chest']]
        self.per={}
        for n,x in(('L',1),('R',-1)): self.per[n]=[(p[n],p[n] if 'th' in p[n] else angulos(p,p[n],x)) for p in ks]
        self.bra={}
        for n,x in(('l',1),('r',-1)): self.bra[n]=[(p[n],self.pronto(self.base(t),p[n],n,t)) for (t,p) in self.K]
    def pronto(self,p,a,n,t):
        """Uma pose de braço em ângulos: resolve o ponto pedido, a bola ou a raquete."""
        x=1 if n=='l' else -1; w=lambda v:np.array([v[0]*x,-v[1],v[2]])
        if 'ub' in a:
            c=np.array(self.bola(t)); u=np.array(a['ub'])*[x,1,1]; d=np.array(a['dedos'])*[x,1,1]; pu=c+u*(self.raio+.022)-d*.085; r=self.alcanca(p,dict(a,m=tuple(pu*[x,1,1])),n); return encaixa(p,{k:v for k,v in r.items() if k not in('ub','dedos')},n,w(a['dedos']),-w(a['ub']))
        r=a if 'ua' in a else self.alcanca(p,a,n)
        if 'rq' in a:
            d,m=[n1(np.array([v[0],-v[1],v[2]],float)) for v in a['rq']]; m=n1(m-d*(m@d)); e=np.cross(d,m)*x; return encaixa(p,{k:v for k,v in r.items() if k!='rq'},n,d*S(self.cabo)+e*Cs(self.cabo),m)
        return r
    def base(self,t):
        t%=self.D; p={k:suave(t,self.T,v,self.D) for k,v in self.corpo.items()}
        for n,x,nome in(('L',1,'foot'),('R',-1,'foot2')): p[nome]=self.pe(p,t,n,x)
        p.setdefault('face',p.get('twist',0)*.0); return p
    def seg(self,t):
        i=max([j for j in range(len(self.T)) if self.T[j]<=t+1e-9] or [len(self.T)-1]); j=(i+1)%len(self.T); a=self.T[i]; b=self.T[j] if j else self.D+self.T[0]
        if t<a: t+=self.D
        return i,j,(t-a)/(b-a)
    def pe(self,p,t,n,x):
        W=self.per[n]; i,j,u=self.seg(t); a,b=W[i][0],W[j][0]
        if a.get('cola'):
            z=lambda k:suave(t,self.T,[w[0].get(k,0) for w in W],self.D); at=z('at'); pi,o,nx=z('pitch'),z('out'),z('nx'); fo=np.array([S(o)*Cs(pi),Cs(o)*Cs(pi),-S(pi)]); ri=np.array([Cs(nx),0,S(nx)]); up=n1(np.array([S(o)*S(pi),Cs(o)*S(pi),Cs(pi)])*Cs(nx)+np.array([-S(nx),0,0])*1.); jo=z('jo')
            return dict(at=at,out=o,pitch=pi,toe=-min(45,max(0,pi-10)),up=(up[0]*x,-up[1],up[2]),pole=(S(o+4+jo),Cs(o+4+jo),.0))
        if 'at' in a and 'at' in b:
            u=u*u*(3-2*u); z=lambda k:a.get(k,0)+(b.get(k,0)-a.get(k,0))*u; at=tuple(q+(w-q)*u for q,w in zip(a['at'],b['at'])); o,pi=z('out'),z('pitch')
            d=math.dist(a['at'][:2],b['at'][:2]); at=(at[0],at[1],at[2]+(.35*d*4*u*(1-u) if d>.02 else 0)) # um passo levanta o pé
            r=dict(at=at,out=o,pitch=pi,toe=-min(45,max(0,pi))); up=np.array([S(o)*S(pi),Cs(o)*S(pi),Cs(pi)]); nx=z('nx')
            if nx: up=up+np.array([S(nx)*x,0,0])
            r['up']=(up[0]*x,-up[1],up[2]); pa,pb=a.get('polo'),b.get('polo')
            r['pole']=(S(o+4+z('rot')),Cs(o+4+z('rot')),0) if not(pa or pb) else tuple(q+(w-q)*u for q,w in zip(pa or pb,pb or pa))
            return r
        l={k:suave(t,self.T,[w[1].get(k,0) for w in W],self.D) for k in('th','k','ab','pf','rot','toe')}; at,co,ca,fr=perna_ar(p,l,x)
        if self.chao: # ponta e calcanhar acima do chão: o joelho dobra o que faltar
            fr=fr*Cs(l['k'])+co*S(l['k']) # o pé se mede pela canela: pela coxa, com o joelho dobrado, a ponta sobe e a sola aparece
            c,s=Cs(l['pf']),S(l['pf']); fd=fr*c+ca*s; up=-ca*c+fr*s; to=Cs(l['toe']); baixo=min((at+fd*.135-up*.075)[2],(at+fd*(.135+.055*to)-up*(.072+.055*S(l['toe'])))[2],(at-fd*.05-up*.075)[2]); at=at+np.array([0,0,max(0,.004+.024*max(0,-fd[2])-baixo)])
            return dict(at=(at[0]*x,at[1],at[2]),pitch=-math.degrees(math.asin(max(-1,min(1,fd[2])))),out=math.degrees(math.atan2(fd[0]*x,fd[1])),up=(up[0],-up[1],up[2]),toe=l['toe'],pole=(fr[0]*x,fr[1],fr[2]))
        return dict(at=(at[0]*x,at[1],at[2]),free=l['pf'],toe=l['toe'],pole=(fr[0]*x,fr[1],fr[2]))
    def alcanca(self,p,m,n):
        """O punho no ponto pedido: acha a direção do braço e do antebraço, com o ombro onde a pose o põe."""
        x,q=(1,'l') if n=='l' else (-1,'r'); po=np.array([m['polo'][0]*x,-m['polo'][1],m['polo'][2]]); r=B((.3,.5,-.8),(0,.8,.2),curl=ABERTA['curl']); r.update({k:v for k,v in m.items() if k not in('m','polo','cabeca')}); nome='hand' if n=='l' else 'hand2'; outro='hand2' if n=='l' else 'hand'
        ch=repr(sorted((k,v) for k,v in p.items() if k in('hip',)+NUM))
        if self.__dict__.get('_tr',(0,))[0]!=ch: # o tronco é o mesmo para os dois braços: uma conta só
            OS.solve({**p,'hand':B((.4,0,-1),(0,.3,-1)),'hand2':B((.4,0,-1),(0,.3,-1))}); self._tr=(ch,OS.R['spine_03'].copy(),OS.X['spine_03'].copy(),OS.X['head'].copy())
        _,Rc,Xc,Xh=self._tr; alvo=np.array([m['m'][0]*x,-m['m'][1],m['m'][2]])+(Xh if m.get('cabeca') else 0); H=OS.head; Lu=np.linalg.norm(H['lowerarm_'+q]-H['upperarm_'+q]); Ll=np.linalg.norm(H['hand_'+q]-H['lowerarm_'+q]); par=OS.parent['clavicle_'+q]
        for _ in range(7):
            v=Rc.T@n1(np.array([r['ua'][0]*x,-r['ua'][1],r['ua'][2]])); lift=p.get('shrug',0)+max(0,v[2]+.15)*27; fwd=float(np.clip(-v[1],-1,1))*10
            Rk=Rc@Rm('Y',-lift*x)@Rm('Z',-fwd*x); S0=Xc+Rc@(H['clavicle_'+q]-H['spine_03'])+Rk@(H['upperarm_'+q]-H['clavicle_'+q])
            d=alvo-S0; D=min(np.linalg.norm(d),(Lu+Ll)*.998); dn=n1(d); a=(D*D+Lu*Lu-Ll*Ll)/(2*D); h=math.sqrt(max(0,Lu*Lu-a*a)); pn=n1(po-dn*(po@dn)); E=S0+dn*a+pn*h; W=S0+dn*D; v=n1(E-S0),n1(W-E); r['ua'],r['fa']=[(w[0]*x,-w[1],w[2]) for w in v]
        r['falta']=float(np.linalg.norm(W-alvo)); return r
    def braco(self,p,t,n):
        W=self.bra[n]; i,j,u=self.seg(t); a,b=W[i][0],W[j][0]; x=1 if n=='l' else -1
        mao={k:suave(t,self.T,[w[1].get(k,0) for w in W],self.D) for k in('pron','bend','desv')}; mao['para']=tuple(n1(suave(t,self.T,[w[1]['para'] for w in W],self.D)))
        g=lambda k,d:tuple(q+(w-q)*u for q,w in zip(a.get(k,d),b.get(k,d))); mao['curl']=g('curl',ABERTA['curl']); mao['off']=.03
        fi=(a.get('fist',0),b.get('fist',0))
        if any(fi) and (u<.5 and fi[0] or u>=.5 and fi[1]): mao['fist']=1
        else: mao['thumb']=g('thumb',(0,0,0))
        if 'ub' in a and 'ub' in b:
            g3=lambda k:tuple(n1([q+(w-q)*u for q,w in zip(a[k],b[k])])); return dict(mao,**{k:v for k,v in self.pronto(p,dict(a,ub=g3('ub'),dedos=g3('dedos'),polo=tuple(q+(w-q)*u for q,w in zip(a['polo'],b['polo']))),n,t).items() if k in('ua','fa','pron','bend','desv')})
        if 'm' in a and 'm' in b: return self.alcanca(p,dict(mao,cabeca=a.get('cabeca'),m=suave(t,self.T,[w[0].get('m') or self.punho(k,n,a.get('cabeca')) for k,w in enumerate(W)],self.D),polo=tuple(q+(w-q)*u for q,w in zip(a['polo'],b['polo']))),n)
        return dict(mao,ua=tuple(n1(suave(t,self.T,[w[1]['ua'] for w in W],self.D))),fa=tuple(n1(suave(t,self.T,[w[1]['fa'] for w in W],self.D))))
    def punho(self,k,n,cab=None):
        if not hasattr(self,'_p'): self._p={}
        if (k,n) not in self._p:
            q='l' if n=='l' else 'r'; x=1 if n=='l' else -1; p=self.base(self.T[k]); r=self.bra[n][k][1]; o=B((.4,0,-1),(0,.3,-1)); OS.solve({**p,'hand':r if n=='l' else o,'hand2':r if n=='r' else o}); w=OS.X['hand_'+q]-(OS.X['head'] if cab else 0); self._p[k,n]=(float(w[0]*x),float(-w[1]),float(w[2]))
        return self._p[k,n]
    def __call__(self,t):
        t=(t%1)*self.D; p=self.base(t); p['hand']=self.braco(p,t,'l'); p['hand2']=self.braco(p,t,'r'); return p
def pontos(p):
    OS.solve(p); return np.array([OS.X[b] for b in('hand_l','hand_r','head','spine_03')]+[OS.elbow['l'],OS.elbow['r'],OS.knee['l'],OS.knee['r'],OS.ank['l'],OS.ank['r']])
def instantes(f,D,Q,w=.72,N=140,fim=None):
    """Q instantes do ciclo: mais quadros onde o corpo anda rápido. `fim`: o trecho em que uma cena se desfaz na outra também leva quadros. Devolve os instantes (0 a 1) e o quadro de cada passo do relógio (60 por segundo)."""
    X=[pontos(f(i/N)) for i in range(N)]; v=np.array([np.linalg.norm(X[(i+1)%N]-X[i],axis=1).max() for i in range(N)]); v=np.array([np.mean([v[(i+j)%N] for j in range(-2,3)]) for i in range(N)]); v=np.where([bool(fim) and fim[0]<=i*D/N<fim[1] for i in range(N)],v.mean()*1.1,v); c=np.r_[0,np.cumsum(w*v/v.sum()+(1-w)/N)]
    ts=[float(np.interp(k/Q,c,np.arange(N+1)/N)) for k in range(Q)]; n=round(D*60); meio=[(a+b)/2 for a,b in zip(ts,ts[1:]+[1.])]; return ts,[int(sum(m<=(i+.5)/n for m in meio))%Q for i in range(n)]

# ---- bolas, raquetes e o resto
def ico():
    q=(1+5**.5)/2; return [Vector(p).normalized() for a in(-1,1) for b in(-q,q) for p in((0,a,b),(a,b,0),(b,0,a))]
def gira(ang,eixo): return Matrix.Rotation(ang,3,Vector(eixo))
FORA=Vector((0,0,-50))
def bola(g,c,r,t,k=1,R=None):
    """Some quando k chega a zero: a malha é a mesma, só muda a escala."""
    c=Vector(c); R=R or Matrix.Identity(3); k=max(k,.001); esc=lambda o:setattr(o,'matrix_world',Matrix.Translation(c)@Matrix.Scale(k,4)@Matrix.Translation(-c)@o.matrix_world)
    T=Matrix.Identity(3); oo=[]
    if t=='fut': oo.append(g.ball(c,r,'branco')); R=R@gira(.5,(1,0,0))@gira(.4,(0,0,1)); oo+=[g.ball(c+R@n*r*.24,r*.775,'rubber') for n in ico()]
    if t=='ten': oo.append(g.ball(c,r,'branco'))
    aro=lambda f,m,e,fecha=True,n=40:oo.append(g.tube([R@Vector(f(2*math.pi*i/n)) for i in range(n if fecha else n+1)],e,m,fecha))
    if t in('bas','han','vol'):
        oo.append(g.ball(c,r,dict(bas='couro',han='branco',vol='branco')[t])); q=r*.996; R=R@gira(.5,(1,0,0))@gira(.5,(0,0,1))
        if t=='bas':
            aro(lambda a:(q*math.cos(a),q*math.sin(a),0),'rubber',r*.03); aro(lambda a:(q*math.cos(a),0,q*math.sin(a)),'rubber',r*.03)
            for s in(-1,1): aro(lambda a:tuple(Vector((s*(.5+.3*abs(math.cos(a))),math.cos(a),math.sin(a))).normalized()*q),'rubber',r*.03)
        else:
            for e in range(3):
                for s in(-1,1):
                    for d in((-.33,.33) if t=='vol' else (0,)):
                        def pt(i):
                            x=-.75+1.5*i/12; v=[0,0,0]; v[e]=s; v[(e+1)%3]=x; v[(e+2)%3]=d; return R@(Vector(v).normalized()*q)
                        oo.append(g.tube([pt(i) for i in range(13)],r*(.024 if t=='vol' else .03),'frame' if t=='vol' else 'rubber'))
    for o in oo:
        if o.type=='CURVE': o.matrix_world=Matrix.Translation(c)@Matrix.Scale(k,4)
        else: esc(o)
def raquete(g,p,d,n,k=1.,cabo=.13):
    p=Vector(p); d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); e=d.cross(n); g.cyl(p-d*.07,p+d*cabo,.0155,'rubber'); c=p+d*(cabo+.34*k); a_,b_=.175*k,.135*k; O=lambda a:c+d*a_*math.cos(a)+e*b_*math.sin(a)
    [g.tube([p+d*(cabo-.01),p+d*(cabo+.07*k)+e*s*.012,O(math.pi-s*.55)],.009,'aco') for s in(-1,1)]; g.tube([O(2*math.pi*i/36) for i in range(36)],.011,'aco',True)
    for i in range(-6,7): x=i/7*a_; w=b_*math.sqrt(1-(i/7)**2); g.cyl(c+d*x-e*w,c+d*x+e*w,.0016,'wire'); y=i/7*b_; h=a_*math.sqrt(1-(i/7)**2); g.cyl(c+e*y-d*h,c+e*y+d*h,.0016,'wire')
    return c
def raq_bad(g,p,d,n):
    p=Vector(p); d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); e=d.cross(n); g.cyl(p-d*.07,p+d*.10,.0135,'rubber'); g.cyl(p+d*.10,p+d*.34,.0045,'aco'); c=p+d*.465; a_,b_=.125,.10; O=lambda a:c+d*a_*math.cos(a)+e*b_*math.sin(a); g.tube([O(2*math.pi*i/36) for i in range(36)],.0075,'aco',True)
    for i in range(-6,7): x=i/7*a_; w=b_*math.sqrt(1-(i/7)**2); g.cyl(c+d*x-e*w,c+d*x+e*w,.0013,'wire'); y=i/7*b_; h=a_*math.sqrt(1-(i/7)**2); g.cyl(c+e*y-d*h,c+e*y+d*h,.0013,'wire')
    return c
def raq_mesa(g,p,d,n):
    p=Vector(p); d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); g.cyl(p-d*.05,p+d*.07,.0135,'couro'); c=p+d*.135; g.cyl(c-n*.007,c+n*.007,.078,'couro'); g.cyl(c+n*.007,c+n*.010,.0765,'rubber'); g.cyl(c-n*.010,c-n*.007,.0765,'rubber'); return c
def segura(m,q,ang=30):
    """Eixo do cabo na mão fechada: do lado do indicador, tombado para a frente. E o lado da palma."""
    k=Vector(m.eixo[q]); h=Vector(m.dedos[q]); return k*Cs(ang)+h*S(ang),Vector(m.palma[q])
def peteca(g,c,d,k=1):
    c=Vector(c); d=Vector(d).normalized(); k=max(k,.001); oo=[g.ball(c,.022,'branco'),g.cyl(c+d*.01,c+d*.08,.018,'branco',r2=.044)]
    for o in oo: o.matrix_world=Matrix.Translation(c)@Matrix.Scale(k,4)@Matrix.Translation(-c)@o.matrix_world
def luvas(g,m,punho=.10):
    for q in 'lr':
        W=Vector(m.X['hand_'+q]); h=Vector(m.dedos[q]); n=Vector(m.palma[q]); k=Vector(m.eixo[q]); R=Matrix((k,n,h)).transposed(); c=W+h*.075+n*.012
        g.ball(c,.1,'luva',(.60,.66,.92),R); g.ball(c+h*.012+n*.030,.1,'luva',(.58,.46,.60),R); g.ball(c+k*.048-h*.012+n*.045,.1,'luva',(.27,.30,.52),R@gira(.35,(0,1,0)))
        f=(W-Vector(m.elbow[q])).normalized(); g.cyl(W-f*punho,W+h*.02,.050,'couro',r2=.054,bev=.012)
def faixa(g,m):
    """Faixa do quimono, presa na cintura: acompanha o tronco. As pontas caem pela frente."""
    R=Matrix(m.R['spine_01'].tolist()); c=Vector(m.X['spine_01'])+R@Vector((0,-.075,.055)); el=lambda a,k=1:c+R@Vector((.163*k*math.cos(a),.126*k*math.sin(a)-.002,0))
    for d in(-.016,0,.016): g.tube([el(2*math.pi*i/36)+R@Vector((0,0,d)) for i in range(36)],.012,'rubber',True)
    k=el(-math.pi/2)+R@Vector((0,-.012,0)); g.ball(k,.028,'rubber')
    for s in(-1,1): a=k+R@Vector((s*.045,-.014,-.05)); g.tube([k,a,Vector((a.x+s*.02*R[0][0],a.y-s*.0-.004,a.z-.15))],.013,'rubber')
def fase(t,D,a,b): # quanto do trecho a→b já passou, com a volta do ciclo
    x=(t*D-a)%D; return x/((b-a)%D) if x<=(b-a)%D else None
E={}
def quantos(D):
    """Quadros de uma volta de D segundos, em folhas de 16. Com menos de uns 25 por segundo, o gesto parece travar."""
    return 48 if D<1.5 else 64 if D<2.6 else 80 if D<4 else 96
def es(n,D,K,musc,gr=None,az=35,el=6,**k): 
    Q=quantos(D)
    f=Gesto(D,K,**k); E[n]=dict(p=musc[0],s=musc[1:],D=D,Q=Q); ex(n,f,gr,az,el); moves.M[n].update(ciclo=Q,fino=24); E[n]['f']=f
