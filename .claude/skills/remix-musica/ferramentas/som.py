"""Trilha e efeitos sintetizados, sem música de terceiros. Uso em trilha.py:

    from som import *
    iniciar(dur=60, bpm=120)          # sempre primeiro
    groove(4, 2)                      # compasso 4, intensidade 2
    F(whoosh(), 7.9, .5)              # efeito aos 7,9 s, volume .5
    finalizar('trilha.wav', silencio=(55.6, 56.95))

Buses: S.drums (percussão), S.mus (harmonia, abaixa com o bumbo), S.bassb (baixo), S.fx (efeitos), S.wet (eco).
"""
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; rng=np.random.default_rng(7)
class S: pass   # estado da trilha
def tt(d): return np.arange(int(d*SR))/SR
def flt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def noise(d): return rng.uniform(-1,1,int(d*SR))
def m(n): return 440*2**((n-69)/12)
class Bus:
    def __init__(s): s.b=np.zeros((2,S.N+SR*4))
    def add(s,x,t,g=1,pan=0):
        i=int(round(t*SR)); 
        if i<0: x=x[-i:]; i=0
        n=min(len(x),s.b.shape[1]-i)
        if n<=0: return
        a=(pan+1)*np.pi/4; s.b[0,i:i+n]+=x[:n]*g*np.cos(a)*1.414; s.b[1,i:i+n]+=x[:n]*g*np.sin(a)*1.414
# ---------- instrumentos
def kick(p=1): 
    t=tt(.34); f=46+130*np.exp(-t*34); return np.tanh(1.7*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9.5))*p+flt(noise(.34),'high',2500)*np.exp(-t*420)*.25
def clap():
    t=tt(.26); e=sum(np.exp(-np.maximum(t-o,0)*(170 if o<.02 else 21))*(t>=o) for o in(0,.009,.018,.026)); return flt(noise(.26),'band',[900,5200])*e*.5
def hat(d=.05,f=7500): t=tt(d*3); return flt(noise(d*3),'high',f)*np.exp(-t/d*2.2)*.5
def conga(n,d=.22): t=tt(d); f=m(n)*(1+.35*np.exp(-t*60)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*17)+flt(noise(d),'band',[1200,4000])*np.exp(-t*140)*.25
def marimba(n,d=.7,v=1): 
    t=tt(d); f=m(n); return (np.sin(2*np.pi*f*t)*np.exp(-t*6.5)+.38*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*17)+.13*np.sin(2*np.pi*f*9.9*t)*np.exp(-t*38)+flt(noise(d),'band',[1500,5000])*np.exp(-t*300)*.18)*v*np.minimum(1,t*900)
def bell(n,d=1.8,v=1): t=tt(d); f=m(n); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in((1,1,2.6),(2.76,.55,4.2),(5.4,.33,7),(8.93,.16,11)))*v*.5
def saw(f,d,ph=0): 
    t=tt(d); x=np.zeros_like(t); k=1
    while k*f<9000 and k<40: x+=np.sin(2*np.pi*k*f*t+ph*k)/k; k+=1
    return x*.55
def bass(n,d,bright=700): 
    x=saw(m(n),d)*.7+np.sin(2*np.pi*m(n)*tt(d))*.8; t=tt(d); return np.tanh(flt(x,'low',bright)*1.3)*np.minimum(1,t*300)*np.minimum(1,(d-t)*90)*np.exp(-t*1.6)
def pad(ns,d,cut=1500): 
    t=tt(d); x=sum(saw(m(n)*(1+c),d,i*1.7+c*900) for i,n in enumerate(ns) for c in(-.004,.004)); return flt(x,'low',cut)*np.minimum(1,t*9)*np.minimum(1,(d-t)*9)/len(ns)*.55
def stab(ns,d=.34,cut=2600): t=tt(d); return flt(sum(saw(m(n),d,i) for i,n in enumerate(ns)),'low',cut)*np.exp(-t*9)*np.minimum(1,t*500)/len(ns)
# ---------- efeitos
def sweep(d,f0,f1,q=.5,peak=.7):
    x=noise(d); n=len(x); out=np.zeros(n); H=1024; w=np.hanning(H*2); xp=np.concatenate([x,np.zeros(H*2)])
    out=np.zeros(n+H*2)
    for i in range(0,n,H):
        c=f0*(f1/f0)**(i/n); seg=xp[i:i+2*H]*w; F=np.fft.rfft(seg); fr=np.fft.rfftfreq(2*H,1/SR); F*=np.exp(-(np.log2(np.maximum(fr,1)/c)/q)**2); out[i:i+2*H]+=np.fft.irfft(F)
    e=np.arange(n)/n; env=np.where(e<peak,(e/peak)**2,((1-e)/(1-peak))**1.2); return out[:n]*env*2.4
whoosh=lambda d=.45:sweep(d,300,4200)
def pop(f=520,d=.1): t=tt(d); return np.sin(2*np.pi*np.cumsum(f*(1+1.1*t/d))/SR)*np.exp(-t*38)*np.minimum(1,t*900)
def click(): t=tt(.05); return (np.sin(2*np.pi*1900*t)*np.exp(-t*190)+flt(noise(.05),'high',3000)*np.exp(-t*300)*.6)*.7
def clank(v=1): 
    t=tt(.9); return (sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*k) for i,(f,a,k) in enumerate(((410,.6,8),(1130,.5,10),(1730,.42,12),(2890,.32,15),(4310,.24,20))))+flt(noise(.9),'high',2000)*np.exp(-t*90)*.6)*.5*v+np.pad(kick(.9),(0,len(t)-len(kick())))
def impact(): t=tt(1.2); return np.sin(2*np.pi*np.cumsum(34+70*np.exp(-t*12))/SR)*np.exp(-t*4)+flt(noise(1.2),'low',1400)*np.exp(-t*9)*.5
def splat(): t=tt(.3); return flt(noise(.3),'band',[260,1700])*np.exp(-t*20)*1.1+np.sin(2*np.pi*np.cumsum(260*np.exp(-t*12)+70)/SR)*np.exp(-t*15)*.7
def crunch(): 
    o=np.zeros(int(.2*SR))
    for _ in range(9): i=rng.integers(0,int(.11*SR)); g=flt(noise(.03),'band',[900,6500])*np.exp(-tt(.03)*150); o[i:i+len(g)]+=g*rng.uniform(.5,1.1)
    return o+np.pad(splat()[:int(.12*SR)]*.4,(0,int(.2*SR)-int(.12*SR)))
def boing(f=190): t=tt(.36); return np.sin(2*np.pi*np.cumsum(f*(1+1.5*t/.36+.09*np.sin(2*np.pi*17*t)))/SR)*np.exp(-t*7)*np.minimum(1,t*200)
def paper(): t=tt(.13); return flt(noise(.13),'band',[1700,9000])*np.sin(np.pi*t/.13)**.6*(.6+.4*np.sin(2*np.pi*70*t))*.6
def scratch(d): t=tt(d); return flt(noise(d),'band',[2200,7000])*(np.abs(np.sin(2*np.pi*7.3*t))**.7)*(.5+.5*np.abs(np.sin(2*np.pi*3.1*t)))*.34*np.minimum(1,t*40)*np.minimum(1,(d-t)*40)
def fire(d=1.0): t=tt(d); return flt(noise(d),'low',900)*(np.exp(-t*3.2)*np.minimum(1,t*30))*1.3+sweep(d,500,2600,.8,.25)*.6
def riser(d): return sweep(d,250,7000,.7,.97)*.8+np.sin(2*np.pi*np.cumsum(110*(4**(tt(d)/d)))/SR)*(tt(d)/d)**2*.12
def bubble(d): 
    t=tt(d); o=np.zeros(len(t))
    for i in range(int(d*17)): a=i/17; g=pop(260+520*a/d+rng.uniform(-60,60),.09)*.5; j=int(a*SR); o[j:j+len(g)]+=g[:len(o)-j]
    return o
# ---------- partitura
# Padrão: Lá menor, Fá, Dó, Sol. Cada acorde: (notas MIDI, nota do baixo).
ACORDES=[([57,60,64,67],33),([57,60,65,69],29),([55,60,64,67],36),([55,59,62,67],31)]
# Uma melodia por acorde: (posição em batidas, nota).
MELODIA=[[(0,76),(1,79),(1.5,81),(2.5,79),(3,76)],[(0,77),(1,81),(2,79),(2.5,77),(3,72)],[(0,76),(.5,79),(1.5,84),(2.5,79),(3.5,76)],[(0,74),(1,79),(1.5,74),(2.5,71),(3,74),(3.5,76)]]
def iniciar(dur,bpm=120,acordes=None,melodia=None,bar0=0,semente=7,lead=None):
    """bar0: compasso em que a sequência de acordes começa. lead: função (nota, duração) do instrumento da melodia."""
    global rng
    rng=np.random.default_rng(semente); S.dur=dur; S.N=int(dur*SR); S.bt=60/bpm; S.ch=acordes or ACORDES; S.mel=melodia or MELODIA; S.bar0=bar0; S.lead=lead or (lambda n,d=.7:marimba(n,d)); S.kicks=[]; S.vozes=[]
    for b in("drums","mus","bassb","fx","wet"): setattr(S,b,Bus())
def chord(bar): return S.ch[(bar-S.bar0)%len(S.ch)]
def K(t,v=1):
    """Bumbo em t segundos. A harmonia e o baixo abaixam junto."""
    S.kicks.append((t,v)); S.drums.add(kick(),t,.95*v)
def F(x,t,g=1,p=0,w=0):
    """Efeito x em t segundos, volume g, lado p (-1 a 1), eco w (0 a 1)."""
    S.fx.add(x,t,g,p)
    if w: S.wet.add(x,t,g*w,p)
def groove(bar,level=2,mel=True,kk=True,half=False,beats=4):
    """Um compasso inteiro. Cada compasso só pode ser chamado UMA vez, ou o bumbo dobra. beats=2 toca só a primeira metade."""
    q=S.bt; T=bar*4*q; ns,b=chord(bar); e=q/.5; mm=S.mel[(bar-S.bar0)%len(S.mel)]
    for i in range(beats):
        if kk and not(half and i%2): K(T+i*q)
        if level>=1 and i%2 and not half: S.drums.add(clap(),T+i*q,.55)
        if half and i==2: S.drums.add(clap(),T+2*q,.6)
        S.drums.add(hat(),T+(i+.5)*q,.42,.25)
    if level>=2:
        for i in range(beats*4): S.drums.add(hat(.02,9000),T+i*q/4,.13+.08*(i%4==2),-.35)
        for o,n in((.75,62),(1.5,57),(2.25,62),(2.75,64),(3.5,57)): o<beats and S.drums.add(conga(n),T+o*q,.3,.4 if n>60 else -.4)
    pat=((0,.3,0),(.75,.22,0),(1.5,.22,12),(2,.3,0),(2.75,.2,7),(3.25,.3,12)) if not half else((0,.9,0),(2,.5,7))
    for o,d,u in pat: o<beats and S.bassb.add(bass(b+u,d*e,900 if level>2 else 650),T+o*q,.62)
    S.mus.add(pad(list(ns),beats*q,1300+500*level),T,.34)
    if level>=2:
        for o in(.5,1.5,2.5,3.5): o<beats and S.mus.add(stab([n+12 for n in ns[1:]]),T+o*q,.24,-.2)
    if mel:
        for o,n in mm:
            if o<beats: S.mus.add(S.lead(n),T+o*q,.42,.18); S.wet.add(S.lead(n),T+o*q,.16,-.3)
        if level>=3:
            for i in range(beats*2): S.mus.add(marimba(ns[i%4]+24,.3),T+(i*.5+.25)*q,.13,-.45)
def arquivo(caminho):
    """Lê qualquer áudio (voz, música do cliente) como mono 48 kHz, para usar com F() ou voz()."""
    r=subprocess.run(["ffmpeg","-v","error","-i",caminho,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True); return np.frombuffer(r.stdout,np.float32).astype(float)
def voz(caminho,t,g=1.0):
    """Narração em t segundos. A música abaixa enquanto ela fala. Devolve o segundo em que termina."""
    x=arquivo(caminho); r=np.sqrt((x**2).mean())+1e-9; S.vozes.append((x*(.11/r)*g,t)); return t+len(x)/SR
def finalizar(saida="trilha.wav",silencio=None,fade=.35):
    """Mixa e grava. silencio=(a,b): a música abafa e some em a, e volta em b; os efeitos continuam."""
    N=S.N; mus,bassb,drums,fx,wet=S.mus,S.bassb,S.drums,S.fx,S.wet
    duck=np.ones(N+SR*4)
    for t0,v in S.kicks:
        i=int(t0*SR); n=int(.26*SR); e=1-.62*v*np.exp(-np.arange(n)/SR*15); n=min(n,len(duck)-i); duck[i:i+n]=np.minimum(duck[i:i+n],e[:n])
    ir_t=tt(1.5); ir=np.stack([flt(rng.normal(size=len(ir_t)),'band',[350,6500])*np.exp(-ir_t*4.2) for _ in range(2)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    rev=np.stack([fftconvolve(wet.b[c]+mus.b[c]*.10+drums.b[c]*.02,ir[c])[:N+SR*4] for c in(0,1)])
    music=(mus.b*duck*1.45+bassb.b*duck*.40)+drums.b*.52
    if silencio:
        a,b=silencio; i0,i1,i2=int(a*SR),int((a+.45)*SR),int(b*SR); g=np.ones(N+SR*4); g[i0:i1]=np.linspace(1,0,i1-i0)**1.6; g[i1:i2]=0
        mf=np.stack([flt(music[c],'low',500) for c in(0,1)]); xf=np.zeros(N+SR*4); a0=int((a-.05)*SR); r=int(.2*SR); xf[a0:a0+r]=np.linspace(0,1,r); xf[a0+r:i2]=1
        music=(music*(1-xf)+mf*xf*1.3)*g
    fxg=1.0; vb=np.zeros(N+SR*4)
    if S.vozes:
        env=np.zeros(N+SR*4)
        for x,t in S.vozes: i=int(t*SR); n=min(len(x),len(vb)-i); vb[i:i+n]+=x[:n]; env[max(0,i-int(.12*SR)):i+n+int(.25*SR)]=1
        k=int(.18*SR); env=np.convolve(env,np.ones(k)/k,'same') if len(env)<3e6 else fftconvolve(env,np.ones(k)/k,'same'); music=music*(1-.68*env); rev=rev*(1-.55*env); fxg=1-.45*env
    mix=music*.82+fx.b*fxg*.62+rev*.55+vb*1.5
    mix=np.stack([flt(mix[c],'high',34) for c in(0,1)])[:,:N]
    mix=mix-.30*np.stack([flt(mix[c],'low',110,1) for c in(0,1)])+.45*np.stack([flt(mix[c],'high',3500,1) for c in(0,1)])
    mix=np.tanh(mix*1.05)
    f=int(fade*SR); mix[:,-f:]*=np.linspace(1,0,f)**1.5; mix[:,:200]*=np.linspace(0,1,200)
    mix*=.93/np.abs(mix).max(); wavfile.write(saida,SR,(mix.T*32767).astype(np.int16))
    db=lambda x:round(float(10*np.log10((x**2).mean()+1e-12)),1); faixa=lambda a,b:db(np.stack([flt(mix[c],'band',[a,b]) for c in(0,1)]))
    print(f"{saida}: {S.dur} s | graves {faixa(30,150)} · médios-graves {faixa(150,600)} · médios {faixa(600,3000)} · agudos {faixa(3000,14000)} dB")
    passo=max(1,round(S.dur/30)); print("volume por trecho:",[f"{a}s {db(mix[:,a*SR:(a+passo)*SR])}" for a in range(0,int(S.dur),passo)])
    ks=sorted(t for t,_ in S.kicks); dup=[round(b,2) for a,b in zip(ks,ks[1:]) if b-a<.02]
    if dup: print("ATENÇÃO: bumbo dobrado em",dup,"(compasso chamado duas vezes?)")
