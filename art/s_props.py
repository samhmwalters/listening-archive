# Loose things, cut out on their own: Blender -b -P s_props.py -- <name>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *; from deck import disc
which = sys.argv[-1]; D = float(os.environ.get('DRAFT', 1))
def studio(w, h, scale, x=0, z=0, power=1., spp=128):
    """square-on, flat perspective, clear background"""
    reset(int(w * D), int(h * D), spp, transparent=True); world('photo_studio_01', .5, rot=40); camera((x, -4, z), (x, 0, z), ortho=scale); k = scale; area((-1.2 * k, -1.6 * k, 1.5 * k), (0, 0, 0), 1.1 * k, 34 * k * k * power, (1, .94, .85)); area((1.5 * k, -1.2 * k, .3 * k), (0, 0, 0), 1. * k, 9 * k * k * power, (.85, .92, 1)); area((0, .2 * k, 1.7 * k), (0, 0, 0), 1.2 * k, 12 * k * k * power)
class Dummy:
    def __init__(s): s.slots = {}
    def slot(s, key, o, w, h, z=0., up=(0, 0, 0)): bpy.context.view_layer.update(); M = o.matrix_world; s.slots[key] = [tuple(M @ Vector((x * w / 2 + up[0], y * h / 2 + up[1], z + up[2]))) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
def tapes():
    for n, c in (('cream', '#EFE6D2'), ('red', '#D8432B'), ('ink', '#26252B'), ('mustard', '#E7A92F'), ('teal', '#1E7A74')):
        studio(900, 580, .108); s = Dummy(); cassette(s, 'l', (0, 0, 0), body=c); render('tape-' + n)
    note('tape', project(s.slots['l']))
def pins():
    for n, c in (('red', '#D6301F'), ('yellow', '#F2B632'), ('blue', '#2D62C9')):
        studio(200, 200, .034); m = mat('pin', c, rough=.18, coat=.7, coat_rough=.05); rot = (68, 14, 0); lathe([(0, .0002), (.0062, .0002), (.0074, .001), (.0074, .0024), (.0062, .0034), (.0042, .0062), (.004, .0098), (.0056, .0126), (.0074, .0134), (.0078, .0146), (.007, .016), (0, .0164)], m, (0, 0, -.001), rot); render('pin-' + n)
def vinyl():
    studio(1100, 1100, .306, power=.8); [area((x, -1.0, z), (0, 0, 0), .12, 9, size_y=.5) for x, z in ((-.42, .55), (.42, -.55))]; o = disc((0, 0, 0)); print('SAVED disc', o)
    P = o if isinstance(o, (list, tuple)) else [o]; e = bpy.data.objects.new('v', None); bpy.context.collection.objects.link(e)
    for q in P: q.parent = e
    e.rotation_euler = (R(90), 0, 0); render('vinyl')
def clock():
    studio(900, 900, .34, power=.7); e, n = asset('wall_clock', (0, 0, 0)); bpy.context.view_layer.update(); lo, hi = bounds(n); cz = (lo[2] + hi[2]) / 2; print('SAVED clock', lo, hi, [(o.name, tuple(o.location)) for o in n]); H = {k: next(o for o in n if k in o.name) for k in ('second', 'minute', 'hours')}; body = [o for o in n if not any(k in o.name for k in ('second', 'minute', 'hours'))]
    for o in H.values(): o.hide_render = True
    render('clock-face')
    for o in body: o.hide_render = True
    for k, o in H.items():
        V = [q.co for q in o.data.vertices]; far = max(c.x * c.x + c.z * c.z for c in V); V = [c for c in V if c.x * c.x + c.z * c.z > far * .86]; v = sum(V, Vector((0, 0, 0))) / len(V); a = math.atan2(v.x, v.z); print('SAVED hand', k, round(math.degrees(a), 1)); o.hide_render = False; o.rotation_mode = 'XYZ'; o.rotation_euler = (o.rotation_euler[0], o.rotation_euler[1] - a, o.rotation_euler[2]); render('clock-' + k); o.hide_render = True
def tv():
    studio(1500, 1200, .64, z=.23, power=.8); e, n = asset('Television_01', (0, .1, 0)); render('tv')
def devices():
    al = lambda: mat('al', (.68, .69, .70), rough=.32, metal=1); dk = lambda: mat('dk', (.03, .03, .034), rough=.34, coat=.4); gl = lambda: mat('gl', (.008, .009, .012), rough=.06, coat=1, coat_rough=.03)
    def phone(body): slab(.0715, .1465, .0078, .011, body, (0, 0, 0), .0018); slab(.0675, .1425, .0006, .0095, gl(), (0, 0, .0040), .0002); slab(.019, .0055, .0004, .0027, dk(), (0, .0635, .0044), 0)
    def up(): 
        e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
        for o in list(bpy.context.scene.objects):
            if o.type == 'MESH' and not o.parent: o.parent = e
        return e
    def go(k, sc, f, z=0, rot=(90, 0, 0)): studio(640, 560, sc, z=z); f(); e = up(); e.rotation_euler = tuple(R(v) for v in rot); render(f'dev-{k}')
    go(0, .2, lambda: phone(al()), rot=(86, 0, -24)); go(2, .2, lambda: phone(mat('gr', '#2C4A3E', rough=.35, metal=.6)), rot=(86, 0, 24))
    def lap(m, k): slab(.31, .215, .009, .012, m, (0, 0, 0), .002); [slab(.0155, .0145, .0012, .002, dk(), (-.122 + i * .0188, .066 - j * .0185, .0052), .0004) for i in range(14) for j in range(5)]; slab(.11, .066, .0005, .004, m, (0, -.062, .0048), .0002); q = slab(.31, .205, .006, .012, m, (0, .108 + math.sin(R(18)) * .1, .1 * math.cos(R(18)) + .004), .0015); q.rotation_euler = (R(72), 0, 0); g = slab(.298, .19, .0008, .006, gl(), (0, .108 + math.sin(R(18)) * .1 - .0032, .1 * math.cos(R(18)) + .005), .0002); g.rotation_euler = (R(72), 0, 0)
    go(1, .38, lambda: lap(al(), 1), z=.07, rot=(9, 0, -16)); go(3, .38, lambda: lap(mat('w', '#22242A', rough=.4, metal=.5), 3), z=.07, rot=(9, 0, 16)); go(8, .38, lambda: lap(mat('b', '#C9553A', rough=.4, coat=.4), 8), z=.07, rot=(9, 0, -10))
    def spk(): fab = mat('fab', '#33353B', rough=.95, sheen=.6); noise_bump(fab, 900, .9, .0012); lathe([(0, 0), (.044, 0), (.049, .004), (.0495, .13), (.047, .1375), (.043, .139)], fab, (0, 0, 0), seg=96); lathe([(0, .1385), (.043, .1385), (.0435, .140), (.041, .1412), (0, .1412)], dk(), (0, 0, 0), seg=96); lathe([(.0375, .1413), (.0405, .1413), (.0405, .1417), (.0375, .1417)], mat('ring', '#4FC3F7', emit='#4FC3F7', estr=6), (0, 0, 0), seg=96)
    go(4, .2, spk, z=.068, rot=(12, 0, 0))
    def con(c, tall): slab(.104 if not tall else .15, .39 if not tall else .3, .09 if not tall else .15, .02 if not tall else .012, c, (0, 0, 0), .01); slab(.02, .36 if not tall else .02, .092 if not tall else .151, .008, dk(), (0, 0 if not tall else .11, 0), .001)
    go(5, .46, lambda: con(mat('wh', '#EDEEF0', rough=.3, coat=.5), False), rot=(90, 0, -28)); go(6, .40, lambda: con(mat('bk', '#17181B', rough=.45), True), rot=(90, 0, -28))
    studio(640, 560, .72, z=.23, power=.8); asset('Television_01', (0, .1, 0), (0, 0, -14)); render('dev-7'); studio(640, 560, .84, z=.21, power=.8); asset('boombox', (0, .1, 0), (0, 0, -12)); render('dev-9')
def parcels():
    """the daily parcel, close up: the paper on its own, then the string on its own so it can come undone"""
    for n, k in (('kraft', dict(string=False, tag=False)), ('string', dict(wrap=False, tag=False))):
        studio(1200, 1200, .452 if n == 'string' else .4185, z=.21, power=.9); s = Dummy(); parcel(s, 'p', (0, 0, 0), size=.42, **k); render('parcel-' + n)
def cats():
    """the shop cat on its own, for the pictures people share"""
    from cat import cat
    studio(1100, 1400, .50, z=.215, power=1.1, spp=192); cat((0, 0, 0), ry=8, look=(0, 0), strands=int(150000 * min(1, D * 1.2))); render('cat-cut')
if __name__ == '__main__': globals()[which]()
