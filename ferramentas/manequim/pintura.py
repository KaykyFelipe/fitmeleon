"""O que não é músculo: cabelo raspado, sobrancelha, lábios, pálpebra e o short."""
import numpy as np
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def sdf(P,poly):
    a=np.array(poly,float); d=np.full(len(P),9.); ins=np.zeros(len(P),bool)
    for _ in range(3): r=np.roll(a,-1,0); a=np.stack([a*.8+r*.2,a*.2+r*.8],1).reshape(-1,2)
    for (x0,y0),(x1,y1) in zip(a,np.roll(a,-1,0)):
        e=np.array([x1-x0,y1-y0]); v=P-[x0,y0]; t=np.clip((v@e)/(e@e+1e-15),0,1); d=np.minimum(d,np.hypot(v[:,0]-t*e[0],v[:,1]-t*e[1])); ins^=((y0>P[:,1])!=(y1>P[:,1]))&(P[:,0]<(x1-x0)*(P[:,1]-y0)/(y1-y0+1e-15)+x0)
    return np.where(ins,d,-d)
# contorno do cabelo visto de lado (y,z); vale para os dois lados
LINHA=[(-.30,1.062),(-.134,1.066),(-.112,1.070),(-.098,1.050),(-.092,1.022),(-.086,1.000),(-.080,.978),(-.069,.976),(-.068,.998),(-.058,1.008),(-.042,1.004),(-.030,.985),(-.023,.958),(.000,.940),(.08,.930),(.20,1.0),(.10,1.30),(-.30,1.30)]
def cabelo(x,y,z):
    k=z>.90; d=np.full(len(x),-9.); d[k]=sdf(np.stack([y[k],z[k]],1),LINHA); d=np.where(np.abs(x)>.0815,np.minimum(d,np.where((y<-.025)&(z<1.012),-1,d)),d); return ss(-.001,.007,d)
def short(P,H,T,n=None):
    """Positivo dentro do short, em metros até a borda."""
    ax=np.abs(P[:,0]); z=P[:,2]; h,k=np.asarray(H['thigh_l']),np.asarray(T['thigh_l']); d=k-h; L=np.linalg.norm(d); Q=np.stack([ax,P[:,1],z],1)-h; t=(Q@d)/L
    waist=.300+.010*np.cos(ax*18)-z; hem=.170-t; return np.where(ax<.33,np.minimum(waist,np.where(z<.26,hem,1.)),-1.)
def pinta(X,N,cor,alt,wide):
    x,y,z=X.T; ax=np.abs(x); M=np.load('corpo/malha.npz',allow_pickle=True); B=list(M['bones']); H=dict(zip(B,M['head'])); T=dict(zip(B,M['tail'])); rng=np.random.default_rng(3)
    R=rng.random((256,256)).astype(np.float32)
    def noise(a,b):
        ia,ib=np.floor(a).astype(int),np.floor(b).astype(int); fa,fb=a-ia,b-ib; g=lambda i,j:R[i%256,j%256]; return (g(ia,ib)*(1-fa)+g(ia+1,ib)*fa)*(1-fb)+(g(ia,ib+1)*(1-fa)+g(ia+1,ib+1)*fa)*fb
    k=np.flatnonzero(z>.86); xx,yy,zz,a=x[k],y[k],z[k],ax[k]; c=cor[k].copy(); h=alt[k].copy()
    # lábios
    mz=.918+.0022*np.exp(-(a/.006)**2)-.03*a; top=.0085*np.sqrt(np.clip(1-(a/.0265)**2,0,1))*(1-.18*np.exp(-(a/.0035)**2)); bot=.0115*np.sqrt(np.clip(1-(a/.0245)**2,0,1)); lip=np.where(zz>mz,ss(-.0012,.0012,top-(zz-mz)),ss(-.0014,.0014,bot-(mz-zz)))*(yy<-.12)*(a<.028); c=c*(1-lip)+.36*lip
    # sobrancelhas: fios inclinados
    cz=np.interp(a,[.010,.020,.036,.047,.056],[1.0075,1.0115,1.0170,1.0150,1.0085]); th=np.interp(a,[.010,.016,.036,.056],[.0030,.0040,.0032,.0008]); fio=noise((a*1.0+zz*.9)/.0011,(zz-a*.35)/.006); br=ss(-.0010,.0012,th-np.abs(zz-cz)+(fio-.5)*.0024)*(a>.009)*(a<.058)*(yy<-.09); c=c*(1-.88*br)+.045*.88*br; h=h+br*fio*.0006
    # borda da pálpebra e cílios
    for ex,ey,ez,er in M['eyes']:
        d=np.sqrt((xx-ex)**2+(yy-ey)**2+(zz-ez)**2)-er; lid=(1-ss(.0004,.0022,d))*(yy<ey+.004); c=c*(1-.92*lid*np.where(zz>ez-.001,1,.55)); 
        d2=np.hypot((xx-ex)/1.35,zz-ez-.004); c=c*(1-.20*(1-ss(.010,.021,d2))*(yy<-.10))
    # maçã do rosto e queixo com sombra leve; cabelo raspado, mais curto dos lados
    hb=cabelo(xx,yy,zz); g=noise(xx/.0016+yy/.0021,zz/.0016)*.6+noise(xx/.0007,zz/.0008+yy/.0007)*.4; lado=ss(.975,1.055,zz+.25*np.clip(yy+.02,0,1)); den=np.clip(hb*(.62+.38*lado)+(g-.5)*.55*hb*(1-hb*.75),0,1); c=c*(1-den)+(.030+.035*g)*den; h=h+hb*g*.0011
    cor=cor.copy(); alt=alt.copy(); cor[k]=c; alt[k]=h
    # short: malha fina e escura, com o músculo aparecendo por baixo
    s=short(X,H,T); s=np.where(X[:,2]>.5,-1,s); p=ss(-.0008,.0008,s); cos=np.exp(-((s-.012)/.0011)**2)*.35+np.exp(-((s-.0)/.0016)**2)*.5; pano=(cor*.45+.27)*.125*(1-cos)+.004
    return cor*(1-p)+pano*p, alt*(1-.55*p)+p*.0006, p
