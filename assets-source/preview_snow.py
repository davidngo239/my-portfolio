"""Render a local Snow evaluation preview without modifying the source blend."""
import os
import bpy
from mathutils import Vector

scene = bpy.context.scene
slots = {
    'body': ['skin'],
    'head': ['skin', 'skin_darker', 'skin_upper_lip', 'skin_lower_lip'],
    'shirt': ['shirt'],
    'pants': ['pants'],
    'shoes_base': ['shoe'],
    'shoes_parts': ['shoe'],
    'shoes_bottom': ['shoe'],
}
for suffix, names in slots.items():
    obj = bpy.data.objects.get('GEO-snow_' + suffix)
    assert obj is not None, suffix
    for i, name in enumerate(names):
        if i < len(obj.data.materials) and obj.data.materials[i] is None:
            obj.data.materials[i] = bpy.data.materials['snow.' + name]

for obj in scene.objects:
    if obj.type == 'LIGHT':
        obj.hide_render = True
    if obj.type == 'MESH' and ('helper' in obj.name or 'deformer' in obj.name):
        obj.hide_render = True
    for modifier in obj.modifiers:
        if modifier.type == 'SUBSURF':
            modifier.render_levels = min(modifier.render_levels, 2)

camera_data = bpy.data.cameras.new('Evaluation Camera')
camera = bpy.data.objects.new('Evaluation Camera', camera_data)
scene.collection.objects.link(camera)
camera.location = (2.1, -5, 2.1)
target = Vector((0, 0, 1.1))
camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera_data.type = 'ORTHO'
camera_data.ortho_scale = 2.25
scene.camera = camera
for name, position, power, color in [
    ('Key', (2, -3, 4), 450, (1, 0.88, 0.8)),
    ('Fill', (-2, -2, 2), 250, (0.7, 0.8, 1)),
    ('Rim', (0, 2, 3), 500, (0.8, 0.7, 1)),
]:
    light_data = bpy.data.lights.new(name, 'AREA')
    light_data.energy = power
    light_data.color = color
    light_data.shape = 'DISK'
    light_data.size = 3
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = position
    light.rotation_euler = (target - light.location).to_track_quat('-Z', 'Y').to_euler()
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.resolution_x = 720
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.world.color = (0.15, 0.15, 0.15)
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = os.path.join(os.path.dirname(bpy.data.filepath), 'preview.png')
bpy.ops.render.render(write_still=True)
assert os.path.isfile(scene.render.filepath), 'Preview was not written'
