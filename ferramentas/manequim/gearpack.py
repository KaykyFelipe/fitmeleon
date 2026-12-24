import os; from PIL import Image
A='../../assets/gear'; os.makedirs(A,exist_ok=True); t=0
for n in ['barra','halteres','polia','maquina','smith','kettlebell','elastico','outros','corpo']:
    p=f'out/_equip/{n}.png'
    if n=='corpo':
        i=Image.open('out/_body/b02.png').convert('RGBA') if not os.path.exists('out/flexao/ok') else Image.open('out/flexao/b11.png').convert('RGBA')
        b=i.getchannel('A').getbbox(); i=i.crop(b); s=max(i.size); q=Image.new('RGBA',(s,s)); q.paste(i,((s-i.width)//2,(s-i.height)//2)); i=q
    else: i=Image.open(p).convert('RGBA')
    if n=='elastico':  # claro demais no fundo branco
        import numpy as np; a=np.array(i,float); a[...,:3]=(a[...,:3]/255)**1.25*255*.74; i=Image.fromarray(a.astype('uint8'),'RGBA')
    f=f'{A}/{n}.webp'; i.resize((264,264),Image.LANCZOS).save(f,'WEBP',quality=80,alpha_quality=85,method=6); t+=os.path.getsize(f)
print(t//1024,'KB')
