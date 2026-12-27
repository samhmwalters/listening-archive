# Small modelling, material and render kit for the shop's props. Runs inside Blender (free, blender.org).
# 1 unit = 1 metre. Poly Haven assets (public domain) are read from $PH.
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Matrix
PH = os.environ.get('PH', ''); OUT = os.environ.get('OUT', '/tmp')
R = math.radians

def reset(w=1600, h=900, spp=96, transparent=False, look='AgX - Medium High Contrast', exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    c.device = 'GPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces = 8; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.render.film_transparent = transparent; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = exposure
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s

def world(hdr=None, strength=1., rot=0., color=(.05, .05, .05)):
    n = bpy.context.scene.world.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputWorld'); b = n.nodes.new('ShaderNodeBackground'); n.links.new(b.outputs[0], o.inputs[0]); b.inputs[1].default_value = strength
    if hdr:
        e = n.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{PH}/hdri/{hdr}.hdr'); m = n.nodes.new('ShaderNodeMapping'); t = n.nodes.new('ShaderNodeTexCoord')
        m.inputs['Rotation'].default_value[2] = R(rot); n.links.new(t.outputs['Generated'], m.inputs[0]); n.links.new(m.outputs[0], e.inputs[0]); n.links.new(e.outputs[0], b.inputs[0])
    else: b.inputs[0].default_value = (*color, 1)

def area(at, to, size, power, color=(1, 1, 1), shape='RECTANGLE', size_y=None, spread=180):
    l = bpy.data.lights.new('area', 'AREA'); l.shape = shape; l.size = size; l.size_y = size_y or size; l.energy = power; l.color = color; l.spread = R(spread)
    o = bpy.data.objects.new('area', l); bpy.context.collection.objects.link(o); o.location = at; aim(o, to); return o
def point(at, power, color=(1, .75, .45), r=.02):
    l = bpy.data.lights.new('pt', 'POINT'); l.energy = power; l.color = color; l.shadow_soft_size = r; o = bpy.data.objects.new('pt', l); bpy.context.collection.objects.link(o); o.location = at; return o
def spot(at, to, power, angle=50, blend=.6, r=.03, color=(1, .85, .65)):
    l = bpy.data.lights.new('sp', 'SPOT'); l.energy = power; l.color = color; l.spot_size = R(angle); l.spot_blend = blend; l.shadow_soft_size = r; o = bpy.data.objects.new('sp', l); bpy.context.collection.objects.link(o); o.location = at; aim(o, to); return o
def aim(o, to): o.rotation_euler = (Vector(to) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
def camera(at, to, lens=60, ortho=None, fstop=None, focus=None, shift=(0, 0)):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.collection.objects.link(o); o.location = at; aim(o, to); c.lens = lens; c.clip_start = .01; c.shift_x, c.shift_y = shift
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (Vector(to) - Vector(at)).length
    bpy.context.scene.camera = o; return o

# ---------- materials
def mat(name, color=(.8, .8, .8), rough=.5, metal=0., coat=0., coat_rough=.1, spec=.5, aniso=0., sheen=0., emit=None, estr=1., alpha=1., trans=0., ior=1.5, sss=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = (*lin(color), 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = coat_rough
    I['Specular IOR Level'].default_value = spec; I['Anisotropic'].default_value = aniso; I['Sheen Weight'].default_value = sheen; I['Alpha'].default_value = alpha; I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior; I['Subsurface Weight'].default_value = sss
    if emit: I['Emission Color'].default_value = (*lin(emit), 1); I['Emission Strength'].default_value = estr
    return m
def lin(c):
    if isinstance(c, str): c = tuple(int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)); return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
    return tuple(c)
def bsdf(m): return m.node_tree.nodes['Principled BSDF']
def tex(name, set_, scale=1., rot=0., tint=None, rough=(None, None), bump=1., coat=0., coat_rough=.15, box=True, axis=None, sat=1., val=1.):
    """a scanned material, laid on in real-world size"""
    m = mat(name, coat=coat, coat_rough=coat_rough); n = m.node_tree; L = n.links; b = bsdf(m); tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
    mp.inputs['Rotation'].default_value = axis or (0, 0, R(rot)); L.new(tc.outputs['Object' if box else 'UV'], mp.inputs[0])
    def im(k, cs):
        f = next((f'{PH}/tex/{set_}_{k}.{e}' for e in ('jpg', 'png') if os.path.exists(f'{PH}/tex/{set_}_{k}.{e}')), None)
        if not f: return None
        t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); t.image.colorspace_settings.name = cs
        if box: t.projection = 'BOX'; t.projection_blend = .15
        L.new(mp.outputs[0], t.inputs[0]); return t
    d = im('Diffuse', 'sRGB'); h = n.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; L.new(d.outputs[0], h.inputs['Color']); out = h.outputs[0]
    if tint:
        mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; L.new(out, mx.inputs[6]); mx.inputs[7].default_value = (*lin(tint), 1); out = mx.outputs[2]
    L.new(out, b.inputs['Base Color'])
    r = im('Rough', 'Non-Color')
    if r:
        if rough[0] is not None: mr = n.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value, mr.inputs[4].default_value = rough; L.new(r.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Roughness'])
        else: L.new(r.outputs[0], b.inputs['Roughness'])
    q = im('nor_gl', 'Non-Color')
    if q and not box: nm = n.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = bump; L.new(q.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
    elif im('Displacement', 'Non-Color') and bump: bp = n.nodes.new('ShaderNodeBump'); bp.inputs[0].default_value = .35 * bump; bp.inputs['Distance'].default_value = .002; L.new(n.nodes[-1 if False else [x.name for x in n.nodes if x.type == 'TEX_IMAGE'][-1]].outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def noise_bump(m, scale=300, strength=.1, dist=.0005, detail=4, stretch=(1, 1, 1)):
    n = m.node_tree; L = n.links; t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
    L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs['Vector']); bp = n.nodes.new('ShaderNodeBump'); bp.inputs[0].default_value = strength; bp.inputs['Distance'].default_value = dist; L.new(t.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], bsdf(m).inputs['Normal']); return m
def image_mat(name, path, rough=.6, coat=0., alpha=False, emit=0., uv=True, bump=True):
    m = mat(name, rough=rough, coat=coat); n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); n.links.new(t.outputs[0], bsdf(m).inputs['Base Color'])
    if alpha: n.links.new(t.outputs[1], bsdf(m).inputs['Alpha'])
    if emit: n.links.new(t.outputs[0], bsdf(m).inputs['Emission Color']); bsdf(m).inputs['Emission Strength'].default_value = emit
    return m

# ---------- shapes
def obj(name, me, m=None, at=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = [R(a) for a in rot]
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    return o
def bevel(o, w=.001, seg=3, angle=30):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = R(angle); b.harden_normals = True; return o
def box(size, m=None, at=(0, 0, 0), rot=(0, 0, 0), bev=.001, seg=3, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))) for v in bm.verts]; me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = obj(name, me, m, at, rot); 
    if bev: bevel(o, bev, seg)
    return o
def slab(w, d, h, r, m=None, at=(0, 0, 0), bev=.002, seg=8, rot=(0, 0, 0), name='slab'):
    """box with rounded corners in plan"""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(seg + 1): a = R(a0 + 90 * i / seg); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return prism(pts, h, m, at, bev, rot, name)
def prism(pts, h, m=None, at=(0, 0, 0), bev=0, rot=(0, 0, 0), name='prism'):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -h / 2)) for x, y in pts]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = obj(name, me, m, at, rot)
    if bev: bevel(o, bev)
    return o
def lathe(profile, m=None, at=(0, 0, 0), rot=(0, 0, 0), seg=128, name='lathe', angle=30):
    """profile = [(radius, height)…] turned round z"""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        if r < 1e-6: rings.append([bm.verts.new((0, 0, z))])
        else: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = obj(name, me, m, at, rot); smooth(o, angle); return o
def smooth(o, angle=30):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for e in bm.edges: e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > R(angle))
    bm.to_mesh(o.data); bm.free()
def tube(pts, r, m=None, at=(0, 0, 0), smooth_=True, name='tube', res=24, bres=10):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = bres; c.resolution_u = res; c.use_fill_caps = True
    s = c.splines.new('NURBS' if smooth_ else 'POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    if smooth_: s.use_endpoint_u = True; s.order_u = 4
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.location = at
    if m: c.materials.append(m)
    return o
def text(s, size, m, at, rot=(0, 0, 0), font=None, ext=.0001, align='CENTER', name='text'):
    c = bpy.data.curves.new(name, 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.align_x = align; c.align_y = 'CENTER'
    if font: c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = [R(a) for a in rot]; c.materials.append(m); return o
def plane(w, h, m=None, at=(0, 0, 0), rot=(0, 0, 0), name='plane'):
    bm = bmesh.new(); v = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(v); uv = bm.loops.layers.uv.new('uv')
    for l, q in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = q
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name, me, m, at, rot, False)
def join_to(objs, name='grp'):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    return e
def asset(name, at=(0, 0, 0), rot=(0, 0, 0), s=1.):
    """bring in a Poly Haven model"""
    before = set(bpy.data.objects); p = f'{PH}/{name}/{name}.blend'
    with bpy.data.libraries.load(p) as (a, b): b.objects = [x for x in a.objects if not x.lower().startswith(('text', 'readme', 'note', 'sync', 'wdg', 'wgt'))]
    new = [o for o in bpy.data.objects if o not in before]
    for o in [o for o in new if o.type in ('FONT', 'LIGHT', 'CAMERA') or o.name.lower().startswith(('wdg', 'wgt'))]: new.remove(o); bpy.data.objects.remove(o)
    for o in new: bpy.context.collection.objects.link(o) if o.name not in bpy.context.collection.objects else None
    for im in bpy.data.images:
        if im.filepath and not os.path.exists(bpy.path.abspath(im.filepath)):
            f = f"{PH}/{name}/textures/{os.path.basename(im.filepath.replace(chr(92), '/'))}"
            if os.path.exists(f): im.filepath = f; im.reload()
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    for o in new:
        if o.parent is None: o.parent = e
    e.location = at; e.rotation_euler = [R(a) for a in rot]; e.scale = (s,) * 3; return e, new
def bounds(objs):
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in objs if o.type in ('MESH', 'CURVE', 'FONT') for c in o.bound_box]; return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]

# ---------- output
def render(name, region=None):
    """region = (x0, y0, x1, y1) as fractions from the top left: render only that part and crop to it"""
    s = bpy.context.scene; r = s.render; r.use_border = r.use_crop_to_border = bool(region)
    if region: r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = region[0], region[2], 1 - region[3], 1 - region[1]
    r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('SAVED', name, flush=True)
def project(pts):
    """where points land in the picture, 0..1 from top left"""
    from bpy_extras.object_utils import world_to_camera_view as w; s = bpy.context.scene; bpy.context.view_layer.update(); out = []
    for p in pts: v = w(s, s.camera, Vector(p)); out.append((round(v.x, 6), round(1 - v.y, 6)))
    return out
def note(name, d): json.dump(d, open(f'{OUT}/{name}.json', 'w'))
