import bpy, json, os
from mathutils import Vector
result = []
for o in bpy.data.objects:
    if o.type in ('MESH', 'ARMATURE'):
        result.append({'name': o.name, 'type': o.type, 'hidden': o.hide_render, 'bounds': list(o.dimensions), 'materials': [m.name if m else None for m in o.data.materials] if o.type=='MESH' else [], 'bones': [b.name for b in o.pose.bones] if o.type=='ARMATURE' else [], 'keys': [k.name for k in o.data.shape_keys.key_blocks] if o.type=='MESH' and o.data.shape_keys else []})
with open(os.path.join(os.path.dirname(bpy.data.filepath),'inspection.json'),'w') as f: json.dump(result,f,indent=2)
print('INSPECTION_COMPLETE')
