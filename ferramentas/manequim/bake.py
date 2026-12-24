"""Corpo já na pose, sem modificadores: o render não refaz a deformação a cada imagem."""
from look import *
class Baked:
    def __init__(self,m):
        self.m=m; m.ob.modifiers['s'].levels=0; m.ob.modifiers['s'].render_levels=0
        me=m.ob.data.copy(); o=bpy.data.objects.new('pronto',me); bpy.context.scene.collection.objects.link(o); self.o=o; m.ob.hide_render=True
        self.buf=np.empty(len(me.vertices)*3,np.float32)
    def light(self,p,s):
        self.m.light(p,s)
        for k in('lit','lit2'):
            v=np.empty(len(self.o.data.vertices),np.float32); self.m.ob.data.attributes[k].data.foreach_get('value',v); self.o.data.attributes[k].data.foreach_set('value',v)
        self.o.data.update()
    def pose(self):
        bpy.context.view_layer.update(); e=self.m.ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); e.data.vertices.foreach_get('co',self.buf); self.o.data.vertices.foreach_set('co',self.buf); self.o.data.update()
