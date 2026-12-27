# Things that live in the shop, made or borrowed.
from room import *
from deck import disc
def steel(): return mat('steel', (.62, .62, .61), rough=.25, metal=1)
def black(r=.4): return mat('blk', (.02, .02, .021), rough=r, coat=.2)
def paperm(c=(.86, .84, .79)): return noise_bump(mat('paper', c, rough=.85), 800, .12, .0002)
def calendar(s, key, at, w=.34, h=.38):
    """a tear-off day calendar on a tin back"""
    x, y, z = at; tin = mat('tin', '#A92A1B', rough=.35, coat=.6, coat_rough=.12); box((w + .05, .004, h + .16), tin, (x, y, z + .028), bev=.0015); P = paperm()
    rng = __import__('random'); rng.seed(2)
    for i in range(14): box((w - .001 * (i % 3), .0022, h - .0016 * i + .0008 * (i % 2)), P, (x + rng.uniform(-.0006, .0006), y - .004 - i * .0024, z - .0003 * i), bev=.0002, seg=1)
    o = plane(w, h - .022, P, (x, y - .0392, z - .0004), (90, 0, 0)); s.slot(key, o, w - .004, h - .026, .0002); box((w + .012, .046, .022), steel(), (x, y - .021, z + h / 2 + .004), bev=.004)
    for k in (-1, 1): lathe([(0, 0), (.006, 0), (.0062, .002), (0, .003)], steel(), (x + k * (w / 2 - .03), y - .044, z + h / 2 + .004), (90, 0, 0), 24)
    s.slots[key + 'head'] = [(x - w / 2, y - .0022, z + h / 2 + .092), (x + w / 2, y - .0022, z + h / 2 + .092), (x + w / 2, y - .0022, z + h / 2 + .026), (x - w / 2, y - .0022, z + h / 2 + .026)]
def cassette(s, key, at, rot=(0, 0, 0), k=1., body='#EDE6D6'):
    e = bpy.data.objects.new('tape', None); bpy.context.collection.objects.link(e); b = mat('tapebody', body, rough=.32, coat=.35); d = black(.35); W, H, D = .1004, .0638, .0087; P = [slab(W, H, D, .003, b, (0, 0, 0), .0007), prism([(-.036, -H / 2 + .0002), (.036, -H / 2 + .0002), (.032, -H / 2 + .0145), (-.032, -H / 2 + .0145)], .0118, b, (0, 0, 0), .0005)]
    P += [slab(.088, .0405, .0004, .0016, paperm(), (0, .0068, D / 2 + .0001), 0), slab(.046, .0125, .0008, .0055, d, (0, .0045, D / 2 + .0004), .0003)]
    for x in (-.0212, .0212):
        P.append(lathe([(.0072, 0), (.0072, .0014), (.0056, .0014), (.0056, 0)], b, (x, .0045, D / 2 + .0002), seg=48)); P.append(lathe([(0, 0), (.0056, 0)], d, (x, .0045, D / 2 + .0008), seg=32))
        for i in range(6): a = i * math.pi / 3; P.append(box((.0021, .0011, .0012), b, (x + .0046 * math.cos(a), .0045 + .0046 * math.sin(a), D / 2 + .0012), (0, 0, math.degrees(a)), bev=0))
    for x, y in ((-.046, .028), (.046, .028), (-.046, -.028), (.046, -.028), (0, -.0245)): P.append(lathe([(0, 0), (.0016, 0), (.0015, .0006), (0, .0007)], steel(), (x, y, D / 2 if y > 0 or x else .0059), seg=20))
    for o in P: o.parent = e
    e.scale = (k,) * 3; e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2]))
    if key: s.slot(key, e, .088, .0405, D / 2 + .0004, (0, .0068, 0))
    return e
def poster(s, key, w, h, at, rot=0, tape=True, curl=.012, m=None):
    """thin paper on the wall, corners lifting a little"""
    n = 24; bm = bmesh.new(); V = [[bm.verts.new(((i / n - .5) * w, (j / n - .5) * h, curl * ((abs(i / n - .5) * 2) ** 5 * (abs(j / n - .5) * 2) ** 4) + .0012 * math.sin(i * .9 + j * .5) * .6)) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('poster'); bm.to_mesh(me); bm.free(); o = obj('poster', me, m or paperm(), at, (90, 0, 0)); o.rotation_euler = (R(90), R(rot), 0); s.slot(key, o, w, h, .001)
    if tape:
        t = mat('tape', '#D9C48E', rough=.5, alpha=.82)
        for a, b_ in ((-1, 1), (1, 1), (1, -1), (-1, -1)): q = plane(.075, .024, t, (0, 0, 0)); q.parent = o; q.location = (a * w / 2 * .985, b_ * h / 2 * .985, curl + .002); q.rotation_euler = (0, 0, R(-45 * a * b_))
    return o
def frame(s, key, w, h, at, m=None, d=.022, b=.026, mount=.0):
    m = m or tex('frame', 'natural_walnut_veneer', scale=1.6, coat=.3, val=.5); x, y, z = at
    for a in (-1, 1): box((w + 2 * b, d, b), m, (x, y - d / 2, z + a * (h / 2 + b / 2)), bev=.002); box((b, d, h), m, (x + a * (w / 2 + b / 2), y - d / 2, z), bev=.002)
    o = plane(w, h, paperm(), (x, y - .004, z), (90, 0, 0)); s.slot(key, o, w, h, .0003); return o
def bell(at, k=1.): x, y, z = at; lathe([(0, 0), (.042 * k, 0), (.043 * k, .004 * k), (.04 * k, .009 * k), (0, .009 * k)], black(), at); return [lathe([(.036 * k, .014 * k), (.037 * k, .016 * k), (.033 * k, .028 * k), (.022 * k, .038 * k), (.006 * k, .041 * k), (0, .0412 * k)], mat('bell', (.8, .6, .3), rough=.12, metal=1), at), lathe([(0, .04 * k), (.0035 * k, .04 * k), (.0035 * k, .047 * k), (.007 * k, .049 * k), (.006 * k, .053 * k), (0, .054 * k)], steel(), at)]
def cans(at, ry=0, k=1.):
    """headphones lying on the counter"""
    e = bpy.data.objects.new('cans', None); bpy.context.collection.objects.link(e); d = black(.45); lea = mat('pad', (.03, .024, .02), rough=.6); noise_bump(lea, 1200, .3, .0004); P = [tube([(-.075, 0, .0), (-.082, 0, .06), (-.055, 0, .118), (0, 0, .137), (.055, 0, .118), (.082, 0, .06), (.075, 0, 0)], .006, lea), tube([(-.079, 0, -.01), (-.088, 0, .06), (-.058, 0, .126), (0, 0, .146), (.058, 0, .126), (.088, 0, .06), (.079, 0, -.01)], .0018, steel())]
    for x in (-1, 1): P += [lathe([(0, 0), (.034, 0), (.037, .004), (.036, .014), (.03, .018), (0, .019)], d, (x * .078, 0, -.012), (0, 90 * x, 0)), lathe([(.02, 0), (.038, -.002), (.041, -.01), (.037, -.018), (.024, -.019), (.02, -.012)], lea, (x * .078, 0, -.012), (0, 90 * x, 0)), lathe([(0, 0), (.02, 0), (.019, .002), (0, .0025)], steel(), (x * .097, 0, -.012), (0, 90 * x, 0))]
    for o in P: o.parent = e
    e.scale = (k,) * 3; e.location = at; e.rotation_euler = (R(-78), 0, R(ry)); return e
def cubbies(s, cols, rows, at, cw=.355, ch=.345, d=.34, full=True, seed=7):
    """walnut shelving, each box packed with sleeves seen from the spine. The site colours the spines."""
    import random; rn = random.Random(seed); m = tex('unit', 'natural_walnut_veneer', scale=1.2, coat=.22, coat_rough=.25, rough=(.4, .6), val=.62); th = .02; W, H = cols * cw + (cols + 1) * th, rows * ch + (rows + 1) * th; x0, y1, z0 = at[0] - W / 2, at[1], at[2]; card = noise_bump(mat('spines', (.80, .79, .77), rough=.6), 500, .1, .0003); s.spines = []
    for i in range(cols + 1): box((th, d, H), m, (x0 + th / 2 + i * (cw + th), y1 - d / 2, z0 + H / 2), bev=.0015)
    for j in range(rows + 1): box((W, d - .001, th), m, (x0 + W / 2, y1 - d / 2, z0 + th / 2 + j * (ch + th)), bev=.0015)
    box((W, .008, H), tex('back', 'natural_walnut_veneer', scale=1.2, val=.35), (x0 + W / 2, y1 - .004, z0 + H / 2), bev=0)
    for j in range(rows):
        for i in range(cols):
            bx, bz = x0 + th + i * (cw + th), z0 + th + (rows - 1 - j) * (ch + th); q = i + j * cols; x = bx + .001; L = []; s.slots[f'box{q}'] = [(bx, y1 - d, bz + ch), (bx + cw, y1 - d, bz + ch), (bx + cw, y1 - d, bz), (bx, y1 - d, bz)]; s.slots[f'tag{q}'] = [(bx + cw / 2 + a * .062, y1 - d - .0032, bz + b) for a, b in ((-1, -.0005), (1, -.0005), (1, -.0195), (-1, -.0195))]
            box((.128, .003, .021), mat('tag', '#EDE6D6', rough=.5), (bx + cw / 2, y1 - d - .0015, bz - .01), bev=.0006)
            while full and x < bx + cw - .006:
                t = rn.choice((.0032, .0036, .0036, .004, .0046, .0062)); 
                if x + t > bx + cw - .001: break
                hh = SL - rn.choice((0, 0, 0, .001, .002)); dy = rn.uniform(0, .007) + (rn.random() < .06) * -.012; box((t - .0002, SL, hh), card, (x + t / 2, y1 - d + .012 + dy + SL / 2, bz + hh / 2), bev=.0006, seg=1); s.spines.append((q, [(x, y1 - d + .012 + dy, bz + hh), (x + t, y1 - d + .012 + dy, bz)])); x += t + rn.uniform(0, .0003)
    return W, H
def neon(t, size, at, color, font, r=.0042, power=14):
    c = bpy.data.curves.new('neon', 'FONT'); c.body = t; c.size = size; c.font = bpy.data.fonts.load(font, check_existing=True); c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.fill_mode = 'NONE'; c.bevel_depth = r; c.bevel_resolution = 6; c.offset = -.004; o = bpy.data.objects.new('neon', c); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (R(90), 0, 0); c.materials.append(mat('neon' + color, color, emit=color, estr=power)); return o

def kraft(c='#B4814C', crumple=.55, name='kraft'):
    """brown parcel paper: fibres close up, soft crumples from further off"""
    m = mat(name, c, rough=.72, coat=.06, coat_rough=.4); n = m.node_tree; L = n.links; tc = n.nodes.new('ShaderNodeTexCoord'); v = n.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'F1'; v.distance = 'EUCLIDEAN'; v.inputs['Scale'].default_value = 9; w = n.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 5; w.inputs['Detail'].default_value = 5
    mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'VECTOR'; mx.inputs[0].default_value = .22; L.new(tc.outputs['Object'], mx.inputs[4]); L.new(tc.outputs['Object'], w.inputs['Vector']); L.new(w.outputs['Color'], mx.inputs[5]); L.new(mx.outputs[1], v.inputs['Vector'])
    b1 = n.nodes.new('ShaderNodeBump'); b1.inputs[0].default_value = crumple; b1.inputs['Distance'].default_value = .012; L.new(v.outputs['Distance'], b1.inputs['Height']); f = n.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 600; mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .12, 1); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], f.inputs['Vector'])
    b2 = n.nodes.new('ShaderNodeBump'); b2.inputs[0].default_value = .16; b2.inputs['Distance'].default_value = .0004; L.new(f.outputs[0], b2.inputs['Height']); L.new(b1.outputs[0], b2.inputs['Normal']); L.new(b2.outputs[0], bsdf(m).inputs['Normal'])
    cr = n.nodes.new('ShaderNodeMix'); cr.data_type = 'RGBA'; k = lin(c); cr.inputs[6].default_value = (*[x * .86 for x in k], 1); cr.inputs[7].default_value = (*[min(1, x * 1.14) for x in k], 1); L.new(f.outputs[0], cr.inputs[0]); L.new(cr.outputs[2], bsdf(m).inputs['Base Color']); return m
def twine(pts, r=.0022, at=(0, 0, 0), cols=('#C8301F', '#F3E8D2')):
    """two-colour bakers' string: a couple of strands wound round each other"""
    P = [Vector(p) for p in pts]; out = []; seg = []; 
    for a, b in zip(P, P[1:]): n = max(2, int((b - a).length / (r * .9))); seg += [a.lerp(b, i / n) for i in range(n)]
    seg.append(P[-1])
    for q, c in enumerate(cols):
        S = []
        for i, p in enumerate(seg):
            t = ((seg[min(i + 1, len(seg) - 1)] - seg[max(i - 1, 0)]).normalized() if len(seg) > 1 else Vector((1, 0, 0))); u = t.cross(Vector((.13, .2, .97))).normalized(); w = t.cross(u); a = i * .62 + q * math.pi; S.append(tuple(p + (u * math.cos(a) + w * math.sin(a)) * r * .55))
        out.append(tube(S, r * .62, mat('tw' + c, c, rough=.8, sheen=.3), at, smooth_=False, bres=3))
    return out
def parcel(s, key, at, rot=(0, 0, 0), size=.42, string=True, wrap=True, tag=True):
    """an LP in brown paper, tied up with string. Built lying flat, face up, then stood on its bottom edge"""
    e = bpy.data.objects.new('parcel', None); bpy.context.collection.objects.link(e); K = kraft(); h = .013; O = []; c = (0, size / 2, 0)
    if wrap:
        bm = bmesh.new(); n = 70; V = []
        for j in range(n + 1):
            for i in range(n + 1):
                x, y = (i / n - .5), (j / n - .5); d = min(.5 - abs(x), .5 - abs(y)); z = h * .5 * (1 - max(0, 1 - d / .02) ** 2.4) + .0011 * math.sin(x * 31 + 3 * math.sin(y * 13)) * math.sin(y * 23 + 2) * min(1, d / .06); V.append(bm.verts.new((x * size, y * size, z)))
        for j in range(n):
            for i in range(n): a = j * (n + 1) + i; bm.faces.new((V[a], V[a + 1], V[a + n + 2], V[a + n + 1]))
        me = bpy.data.meshes.new('wrap'); bm.to_mesh(me); bm.free(); O.append(obj('wrap', me, K, c)); O.append(box((size * .996, size * .996, h), K, (0, size / 2, -h * .06), bev=.003))
        # the folded-over flap: one long join and a strip of gummed tape
        f = kraft('#BC8A54', .4, 'flap'); O.append(box((size * .985, .0014, .0004), f, (0, size * .70, h * .52), bev=0)); O[-1].rotation_euler = (0, 0, R(1.1))
    if string:
        q = h * .5 + .0026; o = .034 * size / .42
        for off in (0, .0052): O += twine([(-size / 2 - .001, size * .47 + off, -h * .3), (-size / 2 - .0012, size * .47 + off, q), (0, size * .465 + off, q + .0012), (size / 2 + .0012, size * .468 + off, q), (size / 2 + .001, size * .468 + off, -h * .3)]); O += twine([(.012 + off, -.001, -h * .3), (.012 + off, -.0012, q), (.004 + off, size * .465, q + .0022), (.010 + off, size + .0012, q), (.010 + off, size + .001, -h * .3)])
        for sx in (-1, 1):                                  # a bow, and two loose ends
            L_ = [(0, 0, .004)] + [(sx * (.012 + .046 * math.sin(math.pi * t)) , .034 * math.sin(2 * math.pi * t) * .9 + .018 * math.sin(math.pi * t), .004 + .013 * math.sin(math.pi * t)) for t in [i / 22 for i in range(1, 22)]] + [(0, 0, .006)]; O += twine([(x + .006, y + size * .467, z + q) for x, y, z in L_], .0021)
            O += twine([(.006, size * .467, q + .006), (sx * .02 + .006, size * .467 - .022, q + .004), (sx * .044 + .006, size * .467 - .046, q + .001), (sx * .05 + .006, size * .467 - .085, q)], .0021)
        O.append(lathe([(0, -.003), (.004, -.002), (.0052, .001), (.0042, .004), (0, .005)], mat('knot', '#D9563F', rough=.8), (.006, size * .467, q + .004), seg=24))
    if tag:
        T = noise_bump(mat('luggage', '#EAD9B0', rough=.7), 700, .12, .0003); t = prism([(-.05, -.03), (.05, -.03), (.05, .03), (-.05, .03), (-.066, .016), (-.066, -.016)], .0012, T, (size * .25, size * .25, h * .5 + .006), .0002, (0, -3, -14)); O.append(t); s.slot('tag', t, .092, .052, .0008, (.003, 0, 0)); O += twine([(size * .25 - .058, size * .25 + .014, h * .5 + .0072), (size * .12, size * .36, h * .5 + .008), (.008, size * .462, h * .5 + .006)], .0013, cols=('#7a5a36', '#c9a877'))
    for o in O: o.parent = e
    e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2])); bpy.context.view_layer.update(); M = e.matrix_world
    if key: s.slots[key] = [tuple(M @ Vector(p)) for p in ((-size / 2, size, h * .55), (size / 2, size, h * .55), (size / 2, 0, h * .55), (-size / 2, 0, h * .55))]
    if tag: s.slot('tag', t, .092, .052, .0008, (.003, 0, 0))
    return e
def bag(s, key, at, ry=0, w=.34, h=.40, d=.11, c='#F2E7CF'):
    """a paper carrier, standing open, with twisted handles"""
    e = bpy.data.objects.new('bag', None); bpy.context.collection.objects.link(e); P = kraft(c, .28, 'bagpaper'); t = .0009; O = []
    def sheet(a, b, c_, d_, n=14, bulge=0.):
        bm = bmesh.new(); A, B, C, D = map(Vector, (a, b, c_, d_)); no = (B - A).cross(D - A).normalized(); V = [[bm.verts.new((A.lerp(B, i / n)).lerp(D.lerp(C, i / n), j / n) + no * bulge * math.sin(math.pi * i / n) * math.sin(math.pi * j / n)) for i in range(n + 1)] for j in range(n + 1)]
        for j in range(n):
            for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
        me = bpy.data.meshes.new('sheet'); bm.to_mesh(me); bm.free(); o = obj('sheet', me, P); so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = t; O.append(o)
    W, D = w / 2, d / 2; sheet((-W, -D, 0), (W, -D, 0), (W, -D * .9, h), (-W, -D * .9, h), bulge=.004); sheet((W, D, 0), (-W, D, 0), (-W, D * .9, h), (W, D * .9, h), bulge=.004)
    for q in (-1, 1): sheet((q * W, -D * q, 0), (q * (W - .0), 0, 0), (q * (W - .022), 0, h), (q * W, -D * .9 * q, h)); sheet((q * W, 0, 0), (q * W, D * q, 0), (q * W, D * .9 * q, h), (q * (W - .022), 0, h))
    O.append(box((w, d, .001), P, (0, 0, .001), bev=0)); O.append(box((w * .998, .0012, .036), kraft('#E9DCC0', .1, 'hem'), (0, -D * .9 + .002, h - .018), bev=0))
    for q in (-1, 1): O += twine([(-.065, q * D * .88, h - .03), (-.066, q * D * .88, h + .03), (-.05, q * D * .86, h + .082), (-.02, q * D * .84, h + .102), (.02, q * D * .84, h + .102), (.05, q * D * .86, h + .082), (.066, q * D * .88, h + .03), (.065, q * D * .88, h - .03)], .0034, cols=('#C8301F', '#D9563F'))
    for o in O: o.parent = e
    e.location = at; e.rotation_euler = (0, 0, R(ry)); bpy.context.view_layer.update(); M = e.matrix_world; g = .014; s.slots[key] = [tuple(M @ Vector(p)) for p in ((-W + g, -D * .92 - .003, h - .045), (W - g, -D * .92 - .003, h - .045), (W - g, -D - .003, g), (-W + g, -D - .003, g))]; return e
def cardboard(c='#B58655'): return kraft(c, .12, 'board' + c)
def openbox(at, ry=0, w=.36, d=.30, h=.17, flap=.13, angles=(118, 128, 122, 112)):
    """a delivery box with its flaps folded back, for something to sit in"""
    e = bpy.data.objects.new('obox', None); bpy.context.collection.objects.link(e); m = cardboard(); i_ = cardboard('#A37547'); t = .004; O = [box((w, d, t), i_, (0, 0, t / 2), bev=0)]
    for q in (-1, 1): O.append(box((w, t, h), m, (0, q * (d / 2 - t / 2), h / 2), bev=.0008)); O.append(box((t, d - 2 * t, h), m, (q * (w / 2 - t / 2), 0, h / 2), bev=.0008))
    def fl(size, hinge, ax, a):
        p = bpy.data.objects.new('h', None); bpy.context.collection.objects.link(p); p.location = hinge; p.rotation_euler = ax(R(a)); b = box(size, m, (0, 0, size[2] / 2), bev=.0008); b.parent = p; O.append(p)
    fl((w - .004, t, flap), (0, -d / 2 + t / 2, h), lambda a: (a, 0, 0), angles[0]); fl((w - .004, t, flap), (0, d / 2 - t / 2, h), lambda a: (-a, 0, 0), angles[1] - 40); fl((t, d - .008, flap), (-w / 2 + t / 2, 0, h), lambda a: (0, -a, 0), angles[2]); fl((t, d - .008, flap), (w / 2 - t / 2, 0, h), lambda a: (0, a, 0), angles[3])
    O.append(box((.05, .0006, h), mat('ptape', '#C9A063', rough=.25, coat=.6, alpha=.9), (0, -d / 2 - .0004, h / 2), bev=0))
    for o in O: o.parent = e
    e.location = at; e.rotation_euler = (0, 0, R(ry)); return e
def shutbox(s, key, at, ry=0, w=.42, d=.32, h=.30, lw=.24, lh=.15, lz=0.):
    """a taped-up delivery box with a blank label on the front"""
    e = bpy.data.objects.new('sbox', None); bpy.context.collection.objects.link(e); m = cardboard('#B98B5A'); tp = mat('ptape', '#C9A063', rough=.25, coat=.6, alpha=.92); O = [box((w, d, h), m, (0, 0, h / 2), bev=.004), box((.05, d + .001, .0006), tp, (0, 0, h + .0002), bev=0), box((.05, .0006, .07), tp, (0, -d / 2 - .0004, h - .035), bev=0), box((w * .998, .0012, .0008), mat('seam', '#6d4b2a', rough=.9), (0, 0, h + .0003), bev=0)]
    if key: O.append(box((lw, .0006, lh), paperm((.9, .885, .85)), (0, -d / 2 - .0008, h * .44 + lz), bev=0))
    for o in O: o.parent = e
    e.location = at; e.rotation_euler = (0, 0, R(ry)); bpy.context.view_layer.update(); M = e.matrix_world
    if key: s.slots[key] = [tuple(M @ Vector((x * lw / 2, -d / 2 - .0014, h * .44 + lz + z * lh / 2))) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    return e
def clipboard(s, key, at, rot=(-14, 0, 0), w=.25, h=.345):
    e = bpy.data.objects.new('clip', None); bpy.context.collection.objects.link(e); m = tex('hard', 'oak_veneer_05', scale=1.4, coat=.2, val=.62, sat=1.2, rough=(.4, .6)); O = [slab(w, h, .004, .012, m, (0, h / 2, 0), .0008), box((w - .026, h - .05, .0008), paperm(), (0, h / 2 - .012, .0026), bev=0), slab(.11, .03, .006, .006, steel(), (0, h - .02, .006), .002), tube([(-.036, h - .008, .008), (-.03, h + .006, .012), (.03, h + .006, .012), (.036, h - .008, .008)], .0032, steel())]
    for o in O: o.parent = e
    e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2])); s.slot(key, O[1], w - .03, h - .056, .0008); return e
def card(s, key, at, rot=(0, 0, 0), w=.19, h=.115, th=.0012):
    """a stiff card propped up"""
    e = bpy.data.objects.new('card', None); bpy.context.collection.objects.link(e); o = slab(w, h, th, .006, CARD(), (0, h / 2, 0), .0003); o.parent = e; e.location = at; e.rotation_euler = (R(90 + rot[0]), R(rot[1]), R(rot[2])); s.slot(key, o, w - .001, h - .001, th / 2 + .0002); return e
