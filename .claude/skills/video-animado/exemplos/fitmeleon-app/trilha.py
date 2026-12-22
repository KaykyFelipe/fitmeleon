# Trilha do vídeo Fitmeleon (60 s, 120 BPM). Cada som está preso a um evento da tela.
from som import *
iniciar(dur=60, bpm=120, bar0=4)
# ---------- 0–2 olho
S.mus.add(pad([33,45,52],2.1,500),0,.5); F(pop(330),.14,.5,0,.5)
for i in range(20): F(marimba([69,72,76,79,81][i%5]+(12 if i>9 else 0),.3),.33+i*.036,.13,(i-10)/14,.4)
F(whoosh(.2),.45,.25,-.6); F(whoosh(.24),.76,.28,.6); F(click(),.98,.3); F(whoosh(.2),1.26,.2); F(pop(420,.14),1.5,.55,0,.3); F(riser(.62),1.4,.7)
# ---------- 2–6 verbos
VC=[([57,64,69],33),([53,60,65],29),([60,64,67],36),([55,62,67],31)]
for i,(ns,b) in enumerate(VC):
    T=2+i; K(T); K(T+.5); S.drums.add(clap(),T+.5,.6); F(impact(),T,.5,0,.15); S.mus.add(stab([n+12 for n in ns],.6,3400),T,.75); S.bassb.add(bass(b,.45,1000),T,.7); S.bassb.add(bass(b+12,.3,1000),T+.5,.6)
    for j in range(8): S.drums.add(hat(.025,8500),T+j*.125,.2+.12*(j%2),(-1)**j*.3)
F(whoosh(.4),1.95,.55,-.5)
for j in range(8): F(conga(50+(j%2)*5,.12),2.05+j*.115,.35,(-1)**j*.5)
F(whoosh(.3),2.78,.5,.6)
t=tt(.3); F(np.sin(2*np.pi*np.cumsum(90+260*(t/.3)**2)/SR)*.6*np.sin(np.pi*t/.3),3.4,.6); F(clank(),3.67,.6,0,.3)
F(boing(180),4.03,.6); F(boing(215),4.53,.6); F(whoosh(.3),4.1,.25,-.5); F(whoosh(.3),4.6,.25,.5)
for a,p in((5.2,.5),(5.45,-.5),(5.7,.5)): F(crunch(),a,.95,p*.6)
# ---------- 6–8 logo
K(6); F(whoosh(.35),5.86,.7,0); F(impact(),6,.5); F(whoosh(.3),6.22,.5)
for a,n in((6.5,69),(6.55,76)): F(marimba(n),a,.6,0,.4)
F(whoosh(.28),6.74,.6); F(clank(1.1),7.0,.85,0,.45); K(7.0); S.mus.add(pad([45,57,64,69],1.0,2600),7,.5)
for a,n in((7.0,81),(7.12,84),(7.25,88),(7.5,93)): F(marimba(n),a,.4,.2,.4)
for i in range(12): S.drums.add(clap(),7.25+i*.0625,.12+.03*i)
F(riser(1.0),7.0,.55); F(whoosh(.45),7.72,.6)
# ---------- 8–14 hoje
for b in(4,5,6): groove(b,2)
F(impact(),8.05,.4)
for i in range(7): F(conga(55+(i%2)*4,.1),8.42+i*.12,.4,(-1)**i*.5)
for i in range(26): u=i/26; F(pop(300+520*u,.05),9.35+1.4*(u if u<.5 else u)**.9,.17+.1*u,(-1)**i*.5)
F(impact(),10.98,.6); F(clap(),10.98,.8)
for i,n in enumerate((76,79,84,88)): F(bell(n,1.0),10.82+i*.06,.32,(i-1.5)/3,.5)
F(click(),12.0,.8); F(whoosh(.45),11.98,.6); F(fire(.8),12.25,.35); F(bubble(1.15),12.6,.55,0,.2); F(bell(81,1.2),13.75,.4,0,.5)
# ---------- 14–22 fichas
groove(7,2); F(whoosh(.45),13.95,.5)
for i in range(4): F(paper(),14.62+i*.09,.7,(i-1.5)/3); F(conga(50+i*3,.14),14.78+i*.09,.4)
F(click(),16.0,.9); F(whoosh(.4),16.05,.45); F(whoosh(.45),16.22,.5)
K(16); S.mus.add(pad([57,60,64,67],1.0,900),16,.4); S.bassb.add(bass(33,.8,500),16,.6)
F(paper(),16.7,.9); F(sweep(.45,300,1500,.6,.5),16.68,.7); 
for i in range(4): F(paper(),16.86+i*.075,1.0,(i-1.5)/2); F(marimba([72,76,79,84][i]),16.9+i*.075,.55,(i-1.5)/2,.35)
F(riser(.5),16.5,.35); K(17); S.drums.add(clap(),17.5,.55); K(17.5)
S.mus.add(pad([57,60,65,69],1.0,1900),17,.4); 
for o,u in((0,0),(.375,0),(.625,12)): S.bassb.add(bass(29+u,.28,800),17+o,.62)
groove(9,2); groove(10,3)
for i in range(4): F(paper(),18.25+i*.09,.8,(-1)**i*.5); F(conga(57,.12),18.6+i*.09,.45)
F(whoosh(.4),18.3,.35); F(pop(420,.14),19.35,.6,0,.3); F(click(),21.0,.9); F(whoosh(.6),21.15,.65); F(riser(1.0),21.0,.6)
# ---------- 22–24 contagem
for i in range(3): F(clank(1),22+i*.5,.85,(-1)**i*.15,.35); K(22+i*.5); F(marimba(57+i*5,.6),22+i*.5,.5,0,.3); S.bassb.add(bass(33,.3,500),22+i*.5,.6)
F(impact(),23.5,.95,0,.3); K(23.5); S.mus.add(stab([57,64,69,72,76],.6,4200),23.5,1.0); F(whoosh(.4),23.68,.55)
for i in range(4): S.drums.add(clap(),23.75+i*.0625,.3+.08*i)
# ---------- 24–28 treino
groove(12,3,False)
for i,n in enumerate((76,79,81,84)): F(marimba(n,.8),24.5+i*.5,.75,0,.4); F(clank(.35),24.5+i*.5,.25)
ns,b=chord(13); K(26); S.mus.add(pad(ns,1.0,1800),26,.4); S.drums.add(clap(),26.5,.6); K(26.5)
for o,u in((0,0),(.375,0),(.625,12)): S.bassb.add(bass(b+u,.28,900),26+o,.62)
F(click(),26.5,.9); F(impact(),26.8,.4)
for i,n in enumerate((72,76,79,84,88)): F(bell(n,1.0),26.72+i*.06,.4,(i-2)/3,.5)
F(whoosh(.35),26.95,.4); S.mus.add(pad([53,57,60,64],1.1,600),27,.6); S.bassb.add(bass(29,1.0,300),27,.5)
for i in range(8): F(click(),27.2+i*.11,.16+.02*i)
t=tt(.42); F(np.sin(2*np.pi*np.cumsum(330-90*np.sin(np.pi*t/.42))/SR)*np.sin(np.pi*t/.42)*.25,27.12,.5,.3,.4); F(marimba(88,.4),28.06,.35)
# ---------- 28–31 corpo
F(whoosh(.4),27.98,.4); F(scratch(1.1),28.35,.35)
for i,(n,ns,b) in enumerate(((69,[57,60,64],33),(72,[53,57,60],29),(76,[60,64,67],36),(79,[55,59,62],31),(81,[57,64,69],33))):
    T=28.5+i*.5; K(T); F(splat(),T,.85,(-1)**i*.3,.15); S.mus.add(stab([x+12 for x in ns],.45,2400+400*i),T,.6); F(marimba(n+12),T,.5,(-1)**i*.3,.35); S.bassb.add(bass(b,.4,700),T,.65); S.drums.add(hat(),T+.25,.45); 
    for j in range(4): S.drums.add(hat(.02,9000),T+j*.125,.18,-.3)
K(28); 
# ---------- 31–35 sequência
F(whoosh(.45),30.95,.55); K(31); F(riser(.6),31.02,.4); S.mus.add(pad([53,57,60,65],1.0,1400),31,.35); S.bassb.add(bass(29,.6,500),31,.5); S.drums.add(clap(),31.25,.0)
F(fire(1.3),31.6,1.0,0,.2); F(impact(),31.65,.6); K(31.65)
groove(16,3); 
for i in range(21): F(marimba([69,72,74,76,79,81,84][i%7]+(12 if i>13 else 0),.2),32+i*.05,.22,(i%7-3)/5,.3)
groove(17,3,beats=2)
F(fire(.9),33.48,.9); F(bell(84,1.4),33.5,.5,0,.5); F(bell(91,1.4),33.56,.35,0,.5); S.mus.add(stab([69,72,77,81],.6,3600),33.5,.8)
# ---------- 35–39 medalhas
F(whoosh(.45),34.95,.5); S.mus.add(pad([57,60,64,71],1.0,1200),35,.45); S.bassb.add(bass(33,.9,400),35,.5); K(35); F(whoosh(.5),35.12,.35,.6); F(pop(300,.16),35.38,.6,-.5,.2)
for i in range(4): F(bell(88+(i%2)*3,.5),35.2+i*.18,.14,.6-.2*i,.5)
t=tt(.16); F(np.sin(2*np.pi*np.cumsum(300+1500*(t/.16))/SR)*np.sin(np.pi*t/.16)*.7,35.95,.75,0,.1); F(splat(),36.07,.7); F(clank(.8),36.08,.5,.2,.4); t=tt(.3); F(np.sin(2*np.pi*np.cumsum(1300-1000*(t/.3))/SR)*np.sin(np.pi*t/.3)*.4,36.1,.5)
F(impact(),36.42,.6); K(36.42)
for i,n in enumerate((81,84,88,93)): F(bell(n,2.0),36.5+i*.07,.42,(i-1.5)/3,.7)
S.mus.add(pad([53,60,65,69],1.0,2600),36.5,.4); S.bassb.add(bass(29,.5,500),36.5,.55)
for i in range(11): F(pop(420+45*i,.08),37.3+i*.035,.3,(i%3-1)/2); F(bell([76,79,81,84,88][i%5],.5),37.33+i*.035,.12,(i%3-1)/2,.5)
groove(18,1,False); 
for b in(19,): groove(b,2,True)
for i in range(6): F(bell(84+[0,3,5,7,10,12][i],.7),38.05+i*.09,.2,(i-2.5)/3,.6)
F(whoosh(.7),37.95,.3)
# ---------- 39–43 evolução
F(whoosh(.45),38.95,.5); groove(20,3)
for i in range(7): F(marimba(60+[0,2,4,7,9,12,14][i],.4),39.45+i*.07,.42,(i-3)/4,.3)
for i in range(12): F(pop(330+38*i,.07),39.85+i*.085,.28,(i-6)/8)
F(click(),41.0,.9); F(whoosh(.4),41.02,.5)
for i in range(12): F(pop(360+45*i,.06),41.12+i*.055,.28,(i-6)/8)
groove(21,2,True)
for i in range(7): F(conga(50+i*2,.16),42.12+i*.05,.45,(i-3)/4); F(marimba(69+[0,3,5,7,10,12,15][i],.3),42.14+i*.05,.3,(i-3)/4)
# ---------- 43–46 prato
F(whoosh(.45),42.95,.5); 
for b in(22,): groove(b,2,False)
for i,(a,n) in enumerate(((43.75,69),(44.0,72),(44.25,76),(44.5,79),(44.75,81))): F(splat(),a,.7,(-1)**i*.4); F(pop(240+40*i,.12),a,.7,(-1)**i*.4,.2); F(marimba(n),a,.5,0,.3)
F(bell(84,1.2),45.3,.4,0,.5); F(riser(.5),45.5,.3)
# ---------- 46–50 nova ficha
F(whoosh(.4),45.95,.4); K(46); S.mus.add(pad([57,60,64,67],2.0,900),46,.35); S.bassb.add(bass(33,.5,450),46,.55); F(pop(380,.14),46.2,.5); F(scratch(.8),46.25,.9,-.3); F(click(),46.72,.9); F(whoosh(.4),46.85,.4)
K(47); S.drums.add(clap(),47.5,.5); K(47.5); S.bassb.add(bass(29,.4,500),47,.55); F(scratch(.55),47.2,.9,.2)
for i in range(4): F(pop(360+60*i,.09),47.05+i*.05,.35,(i-1.5)/2); F(paper(),47.35+i*.05,.5,(i-1.5)/2); S.drums.add(hat(),46.25+i*.5,.35)
F(click(),47.8,.9); F(bubble(.35),47.85,.5); F(whoosh(.4),47.84,.45)
groove(24,3)
for i in range(4): F(whoosh(.22),48.27+i*.25,.3,(-1)**i*.5); F(paper(),48.6+i*.25,.8); F(conga(50+i*3,.18),48.62+i*.25,.75); F(marimba([69,72,76,79][i]),48.62+i*.25,.45,0,.3)
F(paper(),49.55,1.0); F(clap(),49.6,.5); F(impact(),49.72,.55); F(clank(.4),49.72,.3)
for i,n in enumerate((76,81,88)): F(bell(n,.9),49.72+i*.05,.33,0,.5)
# ---------- 50–54 perfil
F(whoosh(.45),49.95,.5); F(whoosh(.6),50.2,.4)
for b in(25,26): groove(b,3)
for i in range(24): F(marimba([69,72,76,79,81,84,88,91][i%8],.18),50.78+i*.027,.17,np.sin(i*2.4)*.7,.35)
F(sweep(.9,1500,7000,.5,.5),51.1,.18)
for i in range(16): F(paper(),52.08+i*.05,.32,(i-8)/9); F(pop(400+30*i,.05),52.1+i*.05,.16,(i-8)/9)
for i in range(4): F(marimba([72,76,79,84][i]),52.4+i*.08,.45,(i-1.5)/2,.3)
# ---------- 54–57 configurações
F(whoosh(.4),53.96,.5); groove(27,2,False)
F(click(),53.86,.9)
for a,n in((54.72,76),(55.0,81),(55.52,69)): F(click(),a,1.0); F(pop(420,.1),a+.03,.5); F(marimba(n),a+.03,.5,0,.3)
F(sweep(.75,5000,180,.7,.3),55.58,.75,0,.3); 
t=tt(.7); F(np.sin(2*np.pi*np.cumsum(420*np.exp(-t*2.6))/SR)*np.exp(-t*4)*.4,55.6,.5,0,.4)
for i,n in enumerate((69,72,76)): F(marimba(n+12,.6),56.0+i*.18,.16,.4-.3*i,.9)
F(pop(300,.08),56.72,.35,0,.6); F(riser(.45),56.55,.4)
# ---------- 57–60 assinatura
F(pop(420,.16),57.0,.8,0,.4); F(marimba(69),57.0,.6,0,.4); F(marimba(76),57.25,.6,0,.4); F(whoosh(.26),57.26,.6); F(clank(1.1),57.5,.95,0,.5); F(impact(),57.5,.7); K(57.0,.8); K(57.5)
fin=pad([45,57,60,64,69,72],2.6,2300)*np.exp(-tt(2.6)*.55); S.mus.add(fin,57.5,1.0); S.bassb.add(bass(33,1.6,420),57.5,.8)
for i,n in enumerate((76,79,81,84)): F(marimba(n,1.0),57.62+i*.125,.7,(i-1.5)/3,.5)
F(scratch(.5),58.25,.7,.1); 
for i,n in enumerate((81,84,88,91,93)): F(marimba(n,.6),58.72+i*.085,.38,(i-2)/3,.6)
F(bell(93,1.4),59.16,.4,0,.7); F(marimba(69,1.0),59.16,.5,0,.4); K(59.16,.7)
finalizar('trilha.wav', silencio=(55.6, 56.95))
