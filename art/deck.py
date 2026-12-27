# The record player. Everything measured roughly like a real 1970s direct-drive deck.
from kit import *
def deck(record=True, arm=True, arm_angle=0, arm_lift=-.6, label=(.93, .9, .84)):
    walnut = tex('walnut', 'walnut_veneer', scale=1.6, rot=90, coat=.35, coat_rough=.22, rough=(.35, .6), val=.8, sat=1.1)
    alu = mat('alu', (.62, .61, .59), rough=.3, metal=1, aniso=.6); noise_bump(alu, 900, .05, .0002, stretch=(.02, 1, 1))
    chrome = mat('chrome', (.86, .86, .87), rough=.07, metal=1); dark = mat('dark', (.018, .018, .02), rough=.42); rubber = mat('rubber', (.012, .012, .013), rough=.75); noise_bump(rubber, 2500, .12, .0002)
    red = mat('red', '#C4231B', rough=.3, coat=.6); white = mat('white', '#EDE7DA', rough=.35, coat=.3); ink = mat('ink', '#24211F', rough=.6); amber = mat('amber', '#ff7a2a', emit='#ff6a1a', estr=6)
    G = []; T = .105                                    # height of the top plate
    G += [slab(.47, .365, .082, .012, walnut, (0, 0, .055), .002), slab(.452, .347, .009, .008, alu, (0, 0, .1005), .0012)]
    for x in (-.19, .19):
        for y in (-.14, .14): G.append(lathe([(0, 0), (.02, 0), (.022, .003), (.02, .012), (.016, .016), (0, .016)], rubber, (x, y, 0)))
    px, py = -.052, .012                                # platter centre
    G.append(lathe([(0, .0), (.171, 0), (.171, .001), (.1685, .003), (0, .003)], dark, (px, py, T - .001)))
    G.append(lathe([(0, .002), (.162, .002), (.1655, .004), (.166, .0065), (.166, .0145), (.1645, .0175), (.158, .019), (0, .019)], mat('platter', (.7, .69, .67), rough=.22, metal=1), (px, py, T)))
    dot = mat('dot', (.05, .05, .05), rough=.5)          # strobe dots round the rim
    bm = bmesh.new()
    for ring, (z, n) in enumerate(((.0083, 180), (.0125, 168))):
        for i in range(n):
            a = 2 * math.pi * i / n; m4 = Matrix.Translation((.1661 * math.cos(a), .1661 * math.sin(a), z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Diagonal((.0006, .0032, .0024, 1)); bmesh.ops.create_cube(bm, size=1, matrix=m4)
    me = bpy.data.meshes.new('dots'); bm.to_mesh(me); bm.free(); G.append(obj('dots', me, dot, (px, py, T), smooth=False))
    mz = T + .019; prof = [(0, 0), (.152, 0), (.1535, .001), (.1535, .0022)]
    for r in [.15 - .0052 * i for i in range(20)]: prof += [(r + .0006, .0026), (r - .0006, .0026), (r - .0012, .0018), (r - .0038, .0018)]
    prof += [(.045, .0026), (0, .0026)]; G.append(lathe(prof, rubber, (px, py, mz)))
    rz = mz + .0027
    if record: G += disc((px, py, rz), label)
    G.append(lathe([(0, 0), (.0036, 0), (.0036, .0105), (.0028, .0125), (.0012, .0135), (0, .0137)], chrome, (px, py, rz)))
    # tonearm: base, gimbal, tube, weight, shell
    ax, ay = .168, .108; az = T + .031
    G.append(lathe([(0, 0), (.034, 0), (.036, .0015), (.036, .006), (.034, .008), (.029, .009), (.027, .02), (.0245, .0225), (0, .0225)], mat('base', (.42, .42, .42), rough=.28, metal=1), (ax, ay, T)))
    G.append(lathe([(.0295, .009), (.0295, .0125), (.0275, .0128)], ink, (ax, ay, T)))
    G += [box((.03, .006, .02), chrome, (ax, ay + .0135, az), bev=.0015), box((.03, .006, .02), chrome, (ax, ay - .0135, az), bev=.0015)]
    lift = [(ax + .028, ay - .012, T + .008), (ax + .031, ay - .015, T + .022), (ax + .042, ay - .026, T + .03)]
    G += [tube(lift, .0014, chrome), lathe([(0, 0), (.0032, .0005), (.0034, .008), (.002, .0098), (0, .01)], red, lift[-1], (60, 0, 45))]
    rest = (.166, -.045, T); G += [lathe([(0, 0), (.0045, 0), (.0045, .021), (0, .021)], chrome, rest), box((.017, .007, .009), dark, (rest[0], rest[1], T + .025), bev=.002)]
    armp = []
    if arm:
        A = lambda *q: q                                 # in arm space: pivot at 0, arm runs to -y
        L = .23; armp += [tube([A(0, .03, 0), A(0, -.02, 0), A(0, -.075, 0), A(.004, -.11, 0), A(.022, -.145, 0), A(.017, -.182, -.0005), A(.003, -.203, -.001), A(-.004, -.212, -.0015)], .0045, chrome)]
        armp += [lathe([(0, -.012), (.0095, -.012), (.0105, -.01), (.0105, .01), (.0095, .012), (0, .012)], chrome, (0, 0, 0), (90, 0, 0)), tube([A(0, .028, 0), A(0, .072, 0)], .0036, chrome, smooth_=False)]
        armp += [lathe([(0, 0), (.0145, 0), (.0155, .0012), (.0155, .011), (.0145, .012), (.0145, .0135), (.0162, .0145), (.0162, .03), (.0148, .0315), (0, .0315)], mat('weight', (.3, .3, .31), rough=.3, metal=1), (0, .042, 0), (-90, 0, 0)), lathe([(.01565, 0), (.01565, .008), (.0154, .008)], white, (0, .0445, 0), (-90, 0, 0))]
        d = Vector((-.33, -1, 0)).normalized(); s0 = Vector((-.004, -.212, -.0015)); sh = math.degrees(math.atan2(d.x, -d.y))
        at = lambda t, z=0: tuple(s0 + d * t + Vector((0, 0, z)))
        armp += [lathe([(0, 0), (.0062, 0), (.0066, .001), (.0066, .01), (.006, .011), (0, .011)], mat('collar', (.2, .2, .2), rough=.3, metal=1), at(-.004), (90, 0, sh))]
        pr = [(-.0055, .006), (.0055, .006), (.0088, -.012), (.0088, -.043), (.0062, -.049), (-.0062, -.049), (-.0088, -.043), (-.0088, -.012)]
        armp += [prism(pr, .0028, white, at(0, .001), .0008, (0, 0, sh)), tube([at(.034, .0012), tuple(Vector(at(.036, .0016)) + Vector((d.y, -d.x, 0)) * -.013), tuple(Vector(at(.044, .004)) + Vector((d.y, -d.x, 0)) * -.02)], .0011, chrome)]
        armp += [box((.0145, .021, .0085), dark, at(.034, -.0052), (0, 0, sh), .001), box((.0135, .012, .006), red, at(.045, -.0075), (-14, 0, sh), .0008), tube([at(.0475, -.0085), at(.051, -.0148)], .00035, chrome, smooth_=False)]
        e = join_to(armp, 'arm'); e.location = (ax, ay, az); e.rotation_euler = (R(-arm_lift), 0, R(arm_angle))
    # controls
    G += [slab(.036, .036, .005, .003, mat('btn', (.55, .55, .54), rough=.25, metal=1), (-.2, -.148, T + .0025), .0012), text('start · stop', .0066, ink, (-.2, -.1225, T + .0002))]
    for i, t in enumerate(('33', '45')): G += [slab(.021, .0125, .004, .002, mat('btn2', (.5, .5, .49), rough=.25, metal=1), (-.158 + i * .028, -.1595, T + .002), .001), text(t, .0068, ink, (-.158 + i * .028, -.1462, T + .0002))]
    G += [lathe([(0, 0), (.0125, 0), (.0135, .001), (.0135, .0135), (.012, .0155), (0, .0155)], mat('pow', (.35, .35, .35), rough=.3, metal=1), (-.2, .142, T)), lathe([(0, 0), (.0022, 0), (.0022, .0008), (0, .001)], amber, (-.2, .142 - .021, T))]
    fx, fy = .196, -.098; G += [box((.021, .096, .0012), dark, (fx, fy, T + .0002), bev=.0003), box((.0022, .086, .0016), mat('slot', (.002, .002, .002), rough=1), (fx, fy, T + .0004), bev=0), box((.0175, .0105, .0075), mat('fad', (.6, .6, .59), rough=.25, metal=1), (fx, fy + .006, T + .0048), bev=.0012), box((.0178, .001, .0002), ink, (fx, fy + .006, T + .0087), bev=0)]
    for i in range(13): G.append(box((.003 if i % 3 else .005, .0005, .0002), white, (fx - .0072, fy - .041 + i * .00683, T + .00095), bev=0))
    G.append(text('The Listening Archive', .0098, ink, (.054, -.1625, T + .0002), align='LEFT', font=os.environ.get('FONT')))
    return {'all': G, 'arm': armp, 'centre': (px, py, rz), 'pivot': (ax, ay, az), 'top': T}

def disc(at, label=(.93, .9, .84), r=.1505, bands=(.143, .124, .108, .092, .076, .0605)):
    """a 12-inch record: real groove shading, gaps between the tracks, a paper label"""
    m = mat('vinyl', (.004, .004, .0045), rough=.2, spec=.55, aniso=.85); n = m.node_tree; L = n.links; b = bsdf(m); tc = n.nodes.new('ShaderNodeTexCoord'); sx = n.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sx.inputs[0])
    def math_(op, a, b_=None, c=None):
        q = n.nodes.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, b_, c)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    rad = math_('SQRT', math_('ADD', math_('POWER', sx.outputs[0], 2), math_('POWER', sx.outputs[1], 2)))
    fine = math_('SINE', math_('MULTIPLY', rad, 2 * math.pi / .00045)); wob = n.nodes.new('ShaderNodeTexNoise'); wob.noise_dimensions = '1D'; wob.inputs['Scale'].default_value = 900; L.new(rad, wob.inputs['W']); hgt = math_('ADD', math_('MULTIPLY', fine, .5), math_('MULTIPLY', wob.outputs[0], 1.6))
    gap = None
    for x in bands: g = math_('LESS_THAN', math_('ABSOLUTE', math_('SUBTRACT', rad, x)), .00055); gap = g if gap is None else math_('MAXIMUM', gap, g)
    hgt = math_('MULTIPLY', hgt, math_('SUBTRACT', 1, gap)); bp = n.nodes.new('ShaderNodeBump'); bp.inputs[0].default_value = .22; bp.inputs['Distance'].default_value = .00012; L.new(hgt, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    L.new(math_('ADD', math_('MULTIPLY', gap, -.1), math_('ADD', .19, math_('MULTIPLY', wob.outputs[0], .1))), b.inputs['Roughness'])
    tg = n.nodes.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'Z'; L.new(tg.outputs[0], b.inputs['Tangent'])
    v = lathe([(.0037, 0), (.1495, 0), (r, .0006), (r, .0012), (.1495, .0019), (.147, .00155), (.0545, .00155), (.0535, .0019), (.0037, .0019)], m, at, seg=360, name='vinyl')
    p = mat('label', label, rough=.62, coat=.12, coat_rough=.35); noise_bump(p, 1500, .08, .0001)
    l = lathe([(.0037, .00195), (.0498, .00195), (.05, .0018)], p, at, seg=200, name='label'); return [v, l]
