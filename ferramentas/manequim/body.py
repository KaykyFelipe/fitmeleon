"""O corpo em pé: volta de frente para costas e a máscara de cada músculo nos dois lados."""
import sys,os; sys.path.insert(0,'.'); from frame import *; import gear; from bake import Baked
os.makedirs('out/_body',exist_ok=True); clear(); m=Man(); sc=studio(600,24); sc.render.resolution_y=1200; m.ob.data.materials.append(gear.MATS['body']); rig=Rig(); SAMPLES[0]=24
sc.render.threads_mode='FIXED'; sc.render.threads=1
m.solve(dict(hip=(0,1.056),lean=0,chest=0,look=0,foot=dict(at=(.15,0,.08),out=14),hand=dict(at=(.42,.03,.98),axis=(0,1,0),pole=(.3,-1,0),flip=1,curl=(16,20,14),thumb=(4,8,8))))
B=Baked(m); PELE.corpo(); B.pose(); T=13; w=sys.argv[1] if len(sys.argv)>1 else 'giro'
def cam(az): rig.aim(az,3,(0,0,.955),1.98); rig.c.data.sensor_fit='VERTICAL'
if w=='giro':
    for i in range(T): cam(180*i/(T-1)); shot(os.path.abspath(f'out/_body/b{i:02}.png'))
else:
    sc.render.use_persistent_data=False # sem isso, o músculo aceso não troca de uma imagem para a outra
    for side,az in(('front',0),('back',180)):
        cam(az)
        for k in MUSCLES: B.light([k],[]); shot(os.path.abspath(f'out/_body/{side}-{k}.png'),True)
