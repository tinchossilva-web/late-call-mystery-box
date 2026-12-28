"""Modela y renderiza la valija con Blender (paquete `bpy`, motor Cycles).

  python render/case.py still <comun|raro|epico|secreto> salida.png [muestras]
  python render/case.py hero <carpeta> <desde> <hasta> [muestras] [ancho]
"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
from PIL import Image
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, '..', 'src', 'wordmark-blanco.png')
FRAMES = 30
W, D, H1, H2, R = 4.4, 3.0, 1.25, 0.72, 0.34

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mat(name, color, rough, metal=0.0, coat=0.0, trans=0.0, grain=0.0, grain_scale=260.0, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.08
    p.inputs['Transmission Weight'].default_value = trans
    if emit:
        p.inputs['Emission Color'].default_value = (*color, 1)
        p.inputs['Emission Strength'].default_value = emit
    co = n.new('ShaderNodeTexCoord')
    if grain:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = grain_scale; t.inputs['Detail'].default_value = 3
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = grain; b.inputs['Distance'].default_value = 0.01
        l.new(co.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])
    # Manchas de brillo muy leves: nada fabricado es perfectamente parejo.
    s = n.new('ShaderNodeTexNoise'); s.inputs['Scale'].default_value = 2.3; s.inputs['Detail'].default_value = 8
    r = n.new('ShaderNodeMapRange')
    r.inputs['To Min'].default_value = max(0.02, rough * 0.86); r.inputs['To Max'].default_value = min(1, rough * 1.16)
    l.new(co.outputs['Object'], s.inputs['Vector']); l.new(s.outputs[0], r.inputs['Value']); l.new(r.outputs[0], p.inputs['Roughness'])
    return m


def add(mesh_fn, name, material, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.03, solid=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new(); mesh_fn(bm); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    me.materials.append(material); me.shade_smooth()
    o.location, o.rotation_euler, o.parent = loc, rot, parent
    if solid:
        s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = -1; s.use_even_offset = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = True
    return o


def rbox(w, d, h, r, open_face=None, axis='z'):
    """Prisma de esquinas redondeadas; open_face saca la tapa ('top' o 'bottom')."""
    def build(bm):
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        i = 'xyz'.index(axis)
        es = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co)[i]) > 1e-4 and all(abs((e.verts[0].co - e.verts[1].co)[j]) < 1e-4 for j in range(3) if j != i)]
        if r: bmesh.ops.bevel(bm, geom=es, offset=r, segments=10, profile=0.5, affect='EDGES')
        if open_face:
            z = h / 2 if open_face == 'top' else -h / 2
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(abs(v.co.z - z) < 1e-5 for v in f.verts)], context='FACES')
    return build


def cyl(r, h):
    return lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=r, radius2=r, depth=h)


def logo(width, material, parent, loc, rot, depth=0.012):
    a = np.asarray(Image.open(LOGO).convert('RGBA'))[:, :, 3].astype(float) / 255
    h, w = a.shape
    a = np.pad(a, 2)
    cu = bpy.data.curves.new('logo', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth; cu.bevel_depth = 0.003
    for c in measure.find_contours(a, 0.5):
        c = measure.approximate_polygon(c, 0.35)[:-1]
        if len(c) < 4: continue
        s = cu.splines.new('POLY'); s.points.add(len(c) - 1); s.use_cyclic_u = True
        for p, (y, x) in zip(s.points, c):
            p.co = ((x - w / 2) / w * width, -(y - h / 2) / w * width, 0, 1)
    o = bpy.data.objects.new('logo', cu); scene.collection.objects.link(o)
    cu.materials.append(material); o.location, o.rotation_euler, o.parent = loc, rot, parent
    return o


def label(w, h, parent, loc, rot):
    """Etiqueta de papel con código de barras, apenas despegada de la superficie."""
    m = mat('paper', (1, 1, 1), 0.62)
    n, l = m.node_tree.nodes, m.node_tree.links
    img = n.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(os.path.join(HERE, 'etiqueta.png'))
    l.new(img.outputs['Color'], next(x for x in n if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    def build(bm):
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        bmesh.ops.scale(bm, vec=(w, h, 1), verts=bm.verts)
        uv = bm.loops.layers.uv.new()
        for f in bm.faces:
            for loop in f.loops: loop[uv].uv = (loop.vert.co.x / w + 0.5, loop.vert.co.y / h + 0.5)
    add(build, 'label', m, parent, loc, rot, bevel=0, solid=0.006)


def handle(material, parent):
    cu = bpy.data.curves.new('handle', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.085; cu.bevel_resolution = 8
    s = cu.splines.new('POLY'); pts = []
    hw, out, r = 0.62, 0.46, 0.2
    pts.append((-hw, 0, 0))
    for k in range(9):
        a = math.pi / 2 * k / 8; pts.append((-hw + r - r * math.cos(a), -out + r - r * math.sin(a), 0))
    for k in range(9):
        a = math.pi / 2 * k / 8; pts.append((hw - r + r * math.sin(a), -out + r - r * math.cos(a), 0))
    pts.append((hw, 0, 0))
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('handle', cu); scene.collection.objects.link(o); cu.materials.append(material)
    o.location, o.rotation_euler, o.parent = (0, -D / 2 - 0.02, H1 * 0.60), (math.radians(28), 0, 0), parent


def build_case(shell, hard, ink, inside):
    root = bpy.data.objects.new('case', None); scene.collection.objects.link(root)
    hinge = bpy.data.objects.new('hinge', None); scene.collection.objects.link(hinge)
    hinge.parent = root; hinge.location = (0, D / 2, H1)
    lid = bpy.data.objects.new('lid', None); scene.collection.objects.link(lid)
    lid.parent = hinge; lid.location = (0, -D / 2, 0)

    add(rbox(W, D, H1, R, 'top'), 'body', shell, root, (0, 0, H1 / 2), bevel=0.07, solid=0.13)
    add(rbox(W, D, H2, R, 'bottom'), 'top', shell, lid, (0, 0, H2 / 2 + 0.012), bevel=0.09, solid=0.13)
    # Labio donde cierran las dos mitades
    for parent, z in ((root, H1 - 0.075), (lid, 0.087)):
        def ring(bm):
            rbox(W + 0.13, D + 0.13, 0.13, R + 0.05)(bm)
            z0 = 0.065
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(sum(v.co.z for v in f.verts) / len(f.verts)) > z0 * 0.9], context='FACES')
        add(ring, 'lip', shell, parent, (0, 0, z), bevel=0.018, solid=0.16)
    add(rbox(W - 0.3, D - 0.3, 0.1, R * 0.7), 'foam', inside, root, (0, 0, H1 - 0.62), bevel=0.02)
    # Nervaduras de refuerzo
    for x in (-1.92, -1.72, 1.72, 1.92):
        add(rbox(0.1, 0.12, H1 - 0.34, 0.03), 'rib', shell, root, (x * 0.965, -D / 2, (H1 - 0.2) / 2), bevel=0.03)
        add(rbox(0.1, 0.12, H2 - 0.3, 0.03), 'rib', shell, lid, (x * 0.965, -D / 2, 0.37), bevel=0.03)
    for y in (-0.95, -0.6, 0.6, 0.95):
        for sx in (-1, 1):
            add(rbox(0.12, 0.13, H1 - 0.34, 0.03), 'rib', shell, root, (sx * W / 2, y, (H1 - 0.2) / 2), bevel=0.03)
            add(rbox(0.12, 0.13, H2 - 0.3, 0.03), 'rib', shell, lid, (sx * W / 2, y, 0.37), bevel=0.03)
    # Tapa: panel elevado con canaletas
    top = H2 + 0.012
    add(rbox(W - 0.95, D - 0.95, 0.09, 0.2), 'panel', shell, lid, (0, 0, top + 0.02), bevel=0.035)
    for x in (-1.93, 1.93):
        add(rbox(0.16, D - 1.05, 0.08, 0.07), 'rail', shell, lid, (x, 0, top + 0.02), bevel=0.03)
    # Trabas
    for x in (-1.22, 1.22):
        add(rbox(0.62, 0.16, 0.30, 0.05, axis='y'), 'latch-base', hard, root, (x, -D / 2 - 0.09, H1 - 0.30), bevel=0.025)
        add(rbox(0.52, 0.10, 0.62, 0.08, axis='y'), 'latch', hard, lid, (x, -D / 2 - 0.17, -0.02), bevel=0.03)
        add(rbox(0.34, 0.05, 0.10, 0.03, axis='y'), 'latch-grip', hard, lid, (x, -D / 2 - 0.235, -0.2), bevel=0.015)
        add(cyl(0.05, 0.62), 'pin', hard, lid, (x, -D / 2 - 0.15, 0.27), (0, math.pi / 2, 0), bevel=0.01)
    for x in (-0.62, 0.62):
        add(rbox(0.26, 0.2, 0.34, 0.06, axis='y'), 'handle-base', hard, root, (x, -D / 2 - 0.06, H1 * 0.60), bevel=0.03)
    handle(hard, root)
    add(cyl(0.1, 0.06), 'valve', hard, root, (0, -D / 2 - 0.02, 0.24), (math.pi / 2, 0, 0), bevel=0.015)
    for x in (-1.6, 1.6):
        for y in (-1, 1):
            add(cyl(0.17, 0.08), 'foot', hard, root, (x, y, -0.03), bevel=0.02)
    label(1.02, 0.44, lid, (0, -D / 2 - 0.012, 0.42), (math.pi / 2, 0, 0))
    logo(2.55, ink, lid, (0, 0, top + 0.07), (0, 0, 0))
    return root, hinge


def light(size, power, loc, target=(0, 0, 0.9), color=(1, 1, 1), size_y=None):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.color = color; d.size = size
    if size_y: d.shape = 'RECTANGLE'; d.size_y = size_y
    o = bpy.data.objects.new('l', d); scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def camera(loc, target, lens):
    c = bpy.data.cameras.new('c'); c.lens = lens
    o = bpy.data.objects.new('c', c); scene.collection.objects.link(o); scene.camera = o
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def world(color, strength):
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
    b = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND')
    b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = strength


def setup(w, h, samples):
    scene.render.engine = 'CYCLES'
    c = scene.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 8; c.caustics_reflective = False; c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'


ICE = (0.279, 0.527, 0.939)  # #90c0f8 en lineal
FINISH = {
    # shell, hard, ink
    'comun': (dict(color=(0.012, 0.013, 0.015), rough=0.46, grain=0.35), dict(color=(0.02, 0.021, 0.024), rough=0.3), dict(color=(0.11, 0.12, 0.13), rough=0.4)),
    'raro': (dict(color=(0.74, 0.76, 0.79), rough=0.38, grain=0.22), dict(color=(0.02, 0.021, 0.024), rough=0.32), dict(color=(0.012, 0.013, 0.015), rough=0.4)),
    'epico': (dict(color=(0.83, 0.85, 0.88), rough=0.075, metal=1.0), dict(color=(0.5, 0.52, 0.55), rough=0.2, metal=1.0), dict(color=(0.01, 0.01, 0.012), rough=0.3)),
    'secreto': (dict(color=(0.22, 0.47, 0.93), rough=0.2, metal=0.9, coat=0.4), dict(color=(0.83, 0.85, 0.88), rough=0.1, metal=1.0), dict(color=(0.012, 0.013, 0.015), rough=0.3)),
}


def materials(tier):
    shell, hard, ink = FINISH[tier]
    return mat('shell', **shell), mat('hard', **hard), mat('ink', **ink)


def still(tier, path, samples):
    setup(880, 760, samples)
    root, _ = build_case(*materials(tier), mat('in', (0.01, 0.01, 0.01), 0.9))
    root.rotation_euler.z = math.radians(-32)
    scene.render.film_transparent = True
    world((0.93, 0.96, 1.0), 0.32)
    floor = add(lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30), 'floor', mat('f', (0.8, 0.8, 0.8), 0.9), loc=(0, 0, -0.07), bevel=0)
    floor.is_shadow_catcher = True
    light(3.4, 700, (-6.5, -3.2, 6.5))
    light(2.2, 260, (6.5, -2.5, 3.5), size_y=5)
    light(3, 170, (3.5, 5, 7.5))
    # Banderas negras: le dan borde a los metales sobre fondo blanco
    k = mat('flag', (0, 0, 0), 1)
    for loc, rot in (((-6.5, 0.5, 2), (0, math.pi / 2, 0)), ((3, -8.5, 0.6), (math.pi / 2, 0, 0.3)), ((0.5, 5.5, 5.5), (math.radians(50), 0, 0))):
        f = add(lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=2.4), 'flag', k, loc=loc, rot=rot, bevel=0)
        f.visible_camera = False; f.visible_shadow = False; f.visible_diffuse = False
    camera((0, -13.2, 6.6), (0, -0.05, 0.78), 78)
    scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = path; bpy.ops.render.render(write_still=True)


def hero(folder, a, b, samples, width):
    setup(width, round(width * 9 / 16 / 2) * 2, samples)
    glow = mat('glow', (0.72, 0.86, 1.0), 0.6, emit=1.0)
    p = next(x for x in glow.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    root, hinge = build_case(*materials('comun'), glow)
    next(o for o in scene.objects if o.name.startswith('logo')).data.materials[0] = mat('white', (0.75, 0.78, 0.82), 0.45)
    root.rotation_euler.z = math.radians(-24)
    world((0.5, 0.65, 1.0), 0.004)
    # Piso de cemento oscuro, húmedo por partes
    f = mat('concrete', (0.028, 0.030, 0.033), 0.4, grain=0.5, grain_scale=9)
    n, l = f.node_tree.nodes, f.node_tree.links
    p2 = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 0.42; t.inputs['Detail'].default_value = 9
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.42; r.inputs['From Max'].default_value = 0.6; r.inputs['To Min'].default_value = 0.07; r.inputs['To Max'].default_value = 0.55
    co = n.new('ShaderNodeTexCoord'); l.new(co.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs['Value']); l.new(r.outputs[0], p2.inputs['Roughness'])
    add(lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=40), 'floor', f, loc=(0, 0, -0.07), bevel=0)
    light(1.0, 330, (-5.5, 4.2, 4.6), color=(0.80, 0.89, 1.0), size_y=5)
    light(0.7, 230, (6.2, 3.0, 3.2), color=(0.86, 0.93, 1.0), size_y=5)
    light(4.5, 110, (-1.5, -2.5, 8.0))
    # Tira larga al frente: dibuja trabas, manija y etiqueta
    light(0.6, 340, (-5.2, -8.0, 2.6), color=(0.93, 0.96, 1.0), size_y=7)
    light(2.0, 220, (4.5, -9.0, 5.0))
    inner = light(2.4, 0, (0, 0, 1.0), target=(0, 0, 5), color=(0.72, 0.86, 1.0)); inner.parent = root
    cam = camera((0, -15.6, 5.2), (0, 0, 1.55), 42)
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 14.6; cam.data.dof.aperture_fstop = 1.1
    scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'
    for i in range(a, b):
        x = i / (FRAMES - 1)
        # Las trabas ceden, la tapa salta y se asienta
        lift = 1 - (1 - x) ** 3.2
        hinge.rotation_euler.x = math.radians(-33 * lift)
        g = min(1, x * 3)
        p.inputs['Emission Strength'].default_value = 5.5 * g
        inner.data.energy = 330 * g
        cam.location = (0, -15.6 + 0.9 * lift, 5.2)
        scene.render.filepath = f'{folder}/{i:03d}.png'; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'still': still(a[2], a[3], int(a[4]) if len(a) > 4 else 160)
    else: hero(a[2], int(a[3]), int(a[4]), int(a[5]) if len(a) > 5 else 96, int(a[6]) if len(a) > 6 else 1600)
