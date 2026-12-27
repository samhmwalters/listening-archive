# Shared bits of shop: walls, counters, signs, sleeves, and the light that ties them together.
from kit import *
SL = .315
class Set:
    """one scene: things in it, places the site fills in, and the cameras it is seen from"""
    def __init__(s, name, w=2400, h=1200, spp=140, **k):
        s.name = name; s.slots = {}; s.cams = {}; s.cats = None; s.extra = {}; s.after = None; s.draft = float(os.environ.get('DRAFT', 1)); s.size = (w, h); s.sc = reset(int(w * s.draft), int(h * s.draft), int(spp if s.draft > .7 else 48), **k)
    def slot(s, key, o, w, h, z=0., up=(0, 0, 0)):
        """remember a flat rectangle on an object: the site puts a cover or a sign there"""
        bpy.context.view_layer.update(); M = o.matrix_world; s.slots[key] = [tuple(M @ Vector((x * w / 2 + up[0], y * h / 2 + up[1], z + up[2]))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    def front(s, key, z, dist, lens, mid, x=0, size=None, wall=.42, **k):
        """a level camera with the lens shifted down, as in architectural photographs: uprights stay upright and the wall stays square"""
        s.cam(key, (x, wall - dist, z), None, lens, size, (0, -(z - mid) / dist * lens / 36), **k)
    def cam(s, key, at, to, lens, size=None, shift=(0, 0), fstop=None, focus=None): s.cams[key] = (at, to, lens, size or s.size, shift, fstop, focus)
    def go(s):
        only = os.environ.get('CAM'); data = {}
        for k, (at, to, lens, size, shift, fs, fo) in s.cams.items():
            if only and k != only: continue
            c = camera(at, to or (at[0], at[1] + 1, at[2]), lens, shift=shift, fstop=fs, focus=fo); c.data.sensor_fit = 'HORIZONTAL'; r = s.sc.render; r.resolution_x, r.resolution_y = int(size[0] * s.draft), int(size[1] * s.draft)
            d = data[k] = {'size': size, 'slots': {n: project(q) for n, q in s.slots.items()}, 'cam': {'at': at, 'lens': lens, 'shift': shift}, **s.extra}
            if os.environ.get('MAIN', '1') == '1': render(f'{s.name}-{k}')
            if s.cats and os.environ.get('CATS'): d['cat'] = s.cat_poses(k)
            if s.after and os.environ.get('AFTER'): s.after(k, d)
            json.dump(d, open(f'{OUT}/{s.name}-{k}.json', 'w'))
            if os.environ.get('MASK'): s.mask(k)
    def mask(s, cam):
        """white where the site puts something, black where a lamp or a cat is in front of it"""
        for m in bpy.data.materials:
            if not m.use_nodes: continue
            n = m.node_tree; o = next((x for x in n.nodes if x.type == 'OUTPUT_MATERIAL'), None)
            if o: e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); n.links.new(e.outputs[0], o.inputs['Surface'])
        w = bpy.data.materials.new('lit'); w.use_nodes = True; n = w.node_tree; e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 1, 1, 1); n.links.new(e.outputs[0], n.nodes['Material Output'].inputs['Surface'])
        for key, q in s.slots.items():
            if key in ('arm', 'record', 'stop', 'panel') or key.startswith(('box', 'tag')): continue
            a = [Vector(p) for p in q]; no = (a[1] - a[0]).cross(a[3] - a[0]).normalized(); no = no if no.dot(s.sc.camera.location - a[0]) > 0 else -no; me = bpy.data.meshes.new('m'); me.from_pydata([p + no * .0012 for p in a], [], [(0, 1, 2, 3)]); me.materials.append(w); bpy.context.collection.objects.link(bpy.data.objects.new('m', me))
        for l in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l)
        world(color=(0, 0, 0)); s.sc.cycles.samples = 24; s.sc.cycles.use_denoising = False; s.sc.view_settings.view_transform = 'Raw'; s.sc.view_settings.look = 'None'; s.sc.view_settings.exposure = 0; s.sc.render.film_transparent = False; render(f'{s.name}-{cam}-mask')
    def put_cat(s, at, **k):
        from cat import cat; s.cats = (at, k); s.catobj = cat(at, **k); return s.catobj
    def cat_poses(s, cam):
        """the same spot again with the cat looking about and blinking: small crops laid over the room"""
        from cat import cat; at, k = s.cats; objs = lambda e: [o for o in e.children_recursive]; lo, hi = bounds([o for o in objs(s.catobj) if o.type == 'MESH']); lo = [v - .03 for v in lo]; hi = [v + .03 for v in hi]; P = project([(x, y, z) for x in (lo[0] - .02, hi[0] + .02) for y in (lo[1], hi[1]) for z in (lo[2] + .13, hi[2])]); W, H = s.sc.render.resolution_x, s.sc.render.resolution_y
        px = lambda v, n, up: (math.ceil if up else math.floor)(max(0, min(1, v)) * n) / n; reg = (px(min(p[0] for p in P), W, 0), px(min(p[1] for p in P), H, 0), px(max(p[0] for p in P), W, 1), px(max(p[1] for p in P), H, 1))
        for tag, q in (('shut', dict(blink=1.)), ('left', dict(yaw=-.42)), ('right', dict(yaw=.42)), ('down', dict(nod=.26)), ('ear', dict(ear=1., yaw=.12))):
            for o in objs(s.catobj) + [s.catobj]: bpy.data.objects.remove(o)
            s.catobj = cat(at, **{**k, **q}); render(f'{s.name}-{cam}-cat-{tag}', reg)
        return reg

def wallpaper(name, w=4.2, h=2.6, y=.42, z=1.0, cell=.125, x=0, rough=.62):
    m = mat('paper-' + name, rough=rough, coat=.05); n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{PH}/paper/{name}.png', check_existing=True); tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / (cell * 6),) * 3; n.links.new(tc.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs[0]); n.links.new(t.outputs[0], bsdf(m).inputs['Base Color'])
    b = n.nodes.new('ShaderNodeTexNoise'); b.inputs['Scale'].default_value = 420; bp = n.nodes.new('ShaderNodeBump'); bp.inputs[0].default_value = .18; bp.inputs['Distance'].default_value = .0006; n.links.new(tc.outputs['Object'], b.inputs['Vector']); n.links.new(b.outputs[0], bp.inputs['Height'])
    big = n.nodes.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = 3; b2 = n.nodes.new('ShaderNodeBump'); b2.inputs[0].default_value = .25; b2.inputs['Distance'].default_value = .01; n.links.new(tc.outputs['Object'], big.inputs['Vector']); n.links.new(big.outputs[0], b2.inputs['Height']); n.links.new(bp.outputs[0], b2.inputs['Normal']); n.links.new(b2.outputs[0], bsdf(m).inputs['Normal'])
    return plane(w, h, m, (x, y, z), (90, 0, 0), 'wall')
def wall(color, w=4.2, h=2.6, y=.42, z=1., set_=None):
    m = tex('wallp', set_, scale=.6, tint=color, axis=(R(90), 0, 0)) if set_ else noise_bump(mat('wallp', color, rough=.75), 30, .3, .002); return plane(w, h, m, (0, y, z), (90, 0, 0), 'wall')
def counter(w=4, d=.86, y=-.01, m=None, front=.9, lip=.045, z=0):
    top = m or tex('counter', 'walnut_veneer_02', scale=1.15, coat=.28, coat_rough=.25, rough=(.38, .6), val=.62, sat=1.1, bump=.5); o = box((w, d, lip), top, (0, y, z - lip / 2), bev=.007, seg=4); fr = tex('front', 'natural_walnut_veneer', scale=1.2, rot=90, coat=.15, rough=(.45, .7), val=.42, axis=(0, R(90), 0)); box((w, .03, front), fr, (0, y - d / 2 + .035, z - lip - front / 2), bev=.002); return o
CARD = lambda: noise_bump(mat('card', (.80, .79, .77), rough=.55, coat=.12, coat_rough=.3), 700, .1, .0003)
def sleeve(s, key, at, rot=(0, 0, 0), m=None, size=SL, th=.0042):
    """an LP standing up, face to the front. `at` is the middle of its bottom edge."""
    e = bpy.data.objects.new('slv', None); bpy.context.collection.objects.link(e); o = box((size, size, th), m or CARD(), (0, size / 2, 0), bev=.0008, seg=2); o.parent = e; e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2]))
    if key: s.slot(key, o, size - .001, size - .001, th / 2)
    return e
def ledge(w, at, m=None, d=.055):
    m = m or tex('ledge', 'walnut_veneer', scale=1.5, coat=.2, rough=(.4, .6), val=.62); x, y, z = at; return [box((w, d, .016), m, (x, y - d / 2, z), bev=.002), box((w, .008, .034), m, (x, y - d + .002, z + .009), bev=.002)]
def board(s, key, w, h, at, rot=(0, 0, 0), face='#EFE3C8', edge='#2B1A12', chain=.5, line=True):
    """a painted shop sign on two chains, left blank for the site to letter"""
    e = bpy.data.objects.new('sign', None); bpy.context.collection.objects.link(e); em = tex('signedge', 'natural_walnut_veneer', scale=1.4, coat=.3, val=.5, rough=(.35, .55)); pm = noise_bump(mat('signpaint', face, rough=.38, coat=.35, coat_rough=.2), 90, .12, .0006, stretch=(.25, 1, 1)); P = []
    P += [slab(w, h, .02, .012, em, (0, 0, 0), .003), slab(w - .024, h - .024, .003, .007, pm, (0, 0, .0112), .001)]; br = mat('brass', (.78, .56, .25), rough=.24, metal=1)
    for x in (-1, 1):
        P += [lathe([(0, 0), (.007, 0), (.0072, .0015), (.005, .003), (0, .0034)], br, (x * (w / 2 - .026), h / 2 - .026, .0125)), lathe([(0, 0), (.007, 0), (.0072, .0015), (.005, .003), (0, .0034)], br, (x * (w / 2 - .026), -h / 2 + .026, .0125))]
        if chain:
            tor = bpy.data.meshes.new('link'); bm = bmesh.new(); 
            for i in range(20):
                a0 = 2 * math.pi * i / 20
                for j in range(8): b0 = 2 * math.pi * j / 8; r = .0055 + .0013 * math.cos(b0); bm.verts.new((r * math.cos(a0), r * 1.5 * math.sin(a0), .0013 * math.sin(b0)))
            bm.verts.ensure_lookup_table(); [bm.faces.new([bm.verts[(i * 8 + j) % 160], bm.verts[((i + 1) % 20) * 8 + j], bm.verts[((i + 1) % 20) * 8 + (j + 1) % 8], bm.verts[i * 8 + (j + 1) % 8]]) for i in range(20) for j in range(8)]; bm.to_mesh(tor); bm.free(); tor.materials.append(br); tor.polygons.foreach_set('use_smooth', [True] * len(tor.polygons))
            for k in range(int(chain / .0132)): o = bpy.data.objects.new('link', tor); bpy.context.collection.objects.link(o); o.location = (x * (w / 2 - .09), h / 2 + .004 + k * .0132, 0); o.rotation_euler = (0, R(90 * (k % 2) + 20), 0); P.append(o)
    for o in P: o.parent = e
    e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2])); s.slot(key, e, w - .07, h - .07, .0128); return e
def window(at, to, power=9, size=(1.1, 1.3), slats=7, color=(1, .86, .66), soft=.012):
    """low sun through a blind, off camera: puts soft bars across the wall"""
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = color; l.angle = soft; o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.location = at; aim(o, to); d = (Vector(to) - Vector(at)); L = d.length; q = d.to_track_quat('-Z', 'Y'); bk = mat('blk', (0, 0, 0), rough=1); W, H = size
    def bar(w, h, x, y, a=0): b = box((w, h, .002), bk, bev=0); b.matrix_world = Matrix.Translation(Vector(at) + d * .3) @ q.to_matrix().to_4x4() @ Matrix.Translation((x, y, 0)); b.visible_camera = False; b.visible_glossy = False
    for i in range(slats): bar(W, H / slats * .36, 0, -H / 2 + (i + .5) * H / slats)
    bar(W * .03, H, 0, 0); F = 6
    for x, y, w, h in ((-W / 2 - F / 2, 0, F, F), (W / 2 + F / 2, 0, F, F), (0, H / 2 + F / 2, W, F), (0, -H / 2 - F / 2, W, F)): bar(w, h, x, y)
    return o
def rig(key=20, fill=5, rim=8, warm=(1, .9, .77), x=0): area((-1.5 + x, -1.3, 1.7), (x, .1, .25), .8, key, warm); area((1.7 + x, -1.2, 1.0), (x, .1, .2), 1., fill, (.8, .88, 1)); area((x, -.1, 1.75), (x, .1, 0), 1.6, rim, (1, .95, .88), size_y=.3)
def anglepoise(at, ry=0, s=1.): e, n = asset('desk_lamp_arm_01', at, (0, 0, ry), s); return e, n
