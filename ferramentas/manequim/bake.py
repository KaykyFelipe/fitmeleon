"""Corpo já na pose, sem modificadores: o render não refaz a deformação a cada imagem."""
from look import *
class Baked:
    def __init__(self,m):
        self.m=m;
        me=m.ob.data.copy(); o=bpy.data.objects.new('pronto',me); bpy.context.scene.collection.objects.link(o); self.o=o; m.ob.hide_render=True
        self.buf=np.empty(len(me.vertices)*3,np.float32)
    def light(self,p,s): PELE.light(p,s)
    def pose(self):
        bpy.context.view_layer.update(); e=self.m.ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); e.data.vertices.foreach_get('co',self.buf); self.o.data.vertices.foreach_set('co',self.buf); self.o.data.update()
