# Every room in the shop. Run: Blender -b -P sets.py -- <room>   (CAM=wide|tall, DRAFT=.35 for a quick look)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *; from deck import deck
name = sys.argv[-1]; T = os.environ.get('CAM', 'wide') == 'tall'; FONT = os.environ.get('SIGNFONT')
FUR = lambda s: 150000 if s.draft > .7 else 50000
def put_deck(s, dx, dy, k, arm=True, angle=-9):
    D = deck(arm=arm, arm_angle=angle); s.arm = D['arm'][0].parent; g = join_to(D['all'] + [s.arm], 'deck'); g.location = (dx, dy, 0); g.scale = (k,) * 3; bpy.context.view_layer.update()
    at = lambda p, r, z=0: [(dx + k * (p[0] + x * r), dy + k * (p[1] + y * r), k * (p[2] + z)) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    s.slots.update(label=at(D['centre'], .05, .0021), record=at(D['centre'], .1505, .0019), arm=at(D['pivot'], .3, -.008), stop=[(dx + k * (-.2 + x * .02), dy + k * (-.148 + y * .02), k * .11) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))]); return D
def finish(s, wide=(.92, 2.35, 34, .27), tall=(1.0, 2.6, 74, .36), x=0): (s.front('tall', *tall, size=(1100, 1500)) if T else s.front('wide', *wide, x=x)); s.go()
ARM = [(-9, -.6), (-15, 4.2), (-22, 4.4), (-28.7, 4.2), (-28.7, 1.96), (-33, 1.96), (-37, 1.96), (-41, 1.96), (-45, 1.96), (-49, 1.96)]
def arm_frames(s, dx, dy, k):
    """the tonearm at rest, lifting across, and tracking in: crops of the same picture"""
    def go(cam, d):
        P = project([(dx + k * x, dy + k * y, k * z) for x in (-.11, .235) for y in (-.18, .2) for z in (.1, .2)]); W, H = s.sc.render.resolution_x, s.sc.render.resolution_y; f = lambda v, n, up: (math.ceil if up else math.floor)(max(0, min(1, v)) * n) / n
        reg = (f(min(p[0] for p in P), W, 0), f(min(p[1] for p in P), H, 0), f(max(p[0] for p in P), W, 1), f(max(p[1] for p in P), H, 1)); d['armbox'] = reg; e = s.arm
        for i, (a, l) in enumerate(ARM): e.rotation_euler = (R(-l), 0, R(a)); render(f'{s.name}-{cam}-arm-{i}', reg)
    return go
def overview():
    s = Set('overview'); world('brown_photostudio_02', .55, rot=120); wallpaper('overview'); counter()
    board(s, 'sign', 1.06, .36, (0 if T else -.52, .385, .74 if T else .64)); dk = (.16 if T else .37, -.16 if T else -.13, 1.2); put_deck(s, *dk); s.after = arm_frames(s, *dk); s.put_cat((-.36 if T else -.17, .12, 0), ry=16 if T else 12, blink=.17, strands=FUR(s))
    if T: sleeve(s, 'now', (.42, .33, 0), (-9, 0, 3)); sleeve(s, 'near', (.0, .35, 0), (-7, 0, -2))
    else:
        sleeve(s, 'now', (.90, .33, 0), (-9, 0, 3)); sleeve(s, 'near', (-.62, .335, 0), (-9, 0, -2)); sleeve(s, 'near2', (-.86, .31, 0), (-12, 0, 3)); anglepoise((.69, .24, 0), 200, .78)
        for i, x in enumerate((.36, .67, .98)): sleeve(s, f'top{i}', (x, .40, .555), (-3, 0, 0), size=.25)
        ledge(1.06, (.68, .42, .545))
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, wide=(.92, 2.35, 34, .235))
def days():
    s = Set('days'); world('brown_photostudio_02', .55, rot=60); wallpaper('days'); counter(m=tex('oak', 'oak_veneer_05', scale=1.0, coat=.25, rough=(.4, .6), val=.8))
    cx = 0 if T else .42; board(s, 'sign', 1.06, .3 if T else .36, (0 if T else -.52, .385, .92 if T else .64)); calendar(s, 'page', (cx, .415, .36 if T else .43), .36, .42)
    asset('alarm_clock_01', (-.36 if T else .82, .12, 0), (0, 0, -14 if T else 18), 1.25); asset('potted_plant_04', (.44 if T else 1.0, .2, 0), (0, 0, 40), 1.5)
    if not T:
        for i, x in enumerate((-.86, -.55, -.24)): sleeve(s, f'top{i}', (x, .34, 0), (-9, 0, (3, -1, -3)[i]))
        asset('binder_notebook', (.22, -.05, .001), (0, 0, 12), 1.4)
    rig(20, 9, 8); window((-2.4, -2.2, 2.2), (.2, .42, .5), 3); finish(s, tall=(1.0, 2.6, 74, .42))
def years():
    s = Set('years' if os.environ.get('EMPTY') is None else 'years0'); world('brown_photostudio_02', .4, rot=120); wallpaper('years', w=5, h=3.4, z=.9); cols, rows = (3, 4) if T else (6, 2); W, H = cubbies(s, cols, rows, (0, .42, -.62 if T else -.42), full=os.environ.get('EMPTY') is None)
    top = (-.62 if T else -.42) + H; board(s, 'sign', 1.02 if T else 1.3, .24 if T else .3, (0 if T else -.42, .385, top + (.30 if T else .27)), chain=.6)
    if not T:
        asset('boombox', (.62, .24, top), (0, 0, -8), 1.0); asset('potted_plant_02', (1.0, .22, top), (0, 0, 30), .8); s.put_cat((.26, .22, top), ry=8, blink=.17, strands=FUR(s))
    rig(26, 9, 8); window((-2.6, -2.4, 2.4), (-.2, .1, .5), 2.6)
    if T: s.front('tall', .55, 3.2, 86, top - .52, size=(1100, 1700))
    else: s.front('wide', .5, 3.1, 40, .10)
    s.go(); d = json.load(open(f'{OUT}/{s.name}-{"tall" if T else "wide"}.json')) if os.path.exists(f'{OUT}/{s.name}-{"tall" if T else "wide"}.json') else {}
    if s.spines: json.dump([[q, *sum(([round(v, 5) for v in p] for p in project(c)), [])] for q, c in s.spines], open(f'{OUT}/spines-{"tall" if T else "wide"}.json', 'w'))
def places():
    s = Set('places'); world('brown_photostudio_02', .55, rot=100); wallpaper('places'); counter()
    board(s, 'sign', 1.06, .28 if T else .3, (0 if T else -.55, .385, .98 if T else .67)); mw, mh = (1.02, .55) if T else (.98, .53); frame(s, 'map', mw, mh, (0 if T else .56, .42, .50 if T else .535))
    asset('vintage_suitcase', (-.80 if not T else -.34, .2, 0), (0, 0, -8), .56); s.put_cat((-.13 if not T else .36, .13, 0), ry=10, blink=.17, strands=FUR(s))
    for i, x in enumerate((.06, .33, .60, .87) if not T else (-.14, .12)): cassette(s, f'tape{i}', (x + (.0 if T else .03), -.1 if not T else -.2, .062), (-22, 0, (-4, 3, -2, 5)[i]), 1.9, ('#EDE6D6', '#D94F2B', '#2B2A28', '#E9B44C')[i])
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, tall=(1.0, 2.6, 74, .46))
def habits():
    s = Set('habits'); world('brown_photostudio_02', .55, rot=120); wallpaper('habits'); counter()
    board(s, 'sign', 1.06, .36, (0 if T else -.52, .385, .80 if T else .64)); asset('CashRegister_01', (.3 if T else .62, .1, 0), (0, 0, -10), .98); bell((-.06 if T else .27, -.16, 0), 1.15)
    e, n = asset('cardboard_box_01', (-.36 if T else -.40, .12, 0), (0, 0, 6), .8); s.put_cat((-.02 if T else -.02, .16, 0), ry=10 if T else 10, blink=.17, strands=FUR(s))
    if not T:
        for i in range(3): sleeve(s, f'top{i}', (-.94 + i * .035, .33 - i * .05, 0), (-10 - i * 2, 0, (4, 1, -4)[i]))
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, tall=(1.0, 2.6, 74, .42))
def stories():
    s = Set('stories'); world('brown_photostudio_02', .45, rot=120); wallpaper('stories', w=5); counter(z=-.25)
    if T: board(s, 'sign', 1.06, .28, (0, .385, .92)); [poster(s, f'p{i}', .46, .64, (x, .41, .36 + z), r) for i, (x, z, r) in enumerate(((-.27, 0, -1.5), (.27, .02, 1.2)))]
    else:
        board(s, 'sign', 1.0, .28, (-.58, .385, .73)); 
        for i, (x, z, r) in enumerate(((-.86, .20, -1.4), (-.33, .19, .9), (.24, .42, -1.1), (.80, .44, 1.6))): poster(s, f'p{i}', .47, .64 if i < 2 else .68, (x, .412 - .002 * i, z), r)
    asset('Megaphone_01', (.36 if T else .42, .1 if T else .2, -.25), (0, 0, 35), .7); s.put_cat((-.1 if T else .84, .06 if T else .2, -.25), ry=6 if T else -10, blink=.17, strands=FUR(s))
    rig(20, 9, 7); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, tall=(.9, 2.75, 74, .27), wide=(.8, 2.68, 34, .175))
def glass(s, e, k=1.):
    """the flat of the television's screen, in its own space"""
    bpy.context.view_layer.update(); M = e.matrix_world; s.slots['tv'] = [tuple(M @ Vector((x, -.206, z))) for x, z in ((-.247, .408), (.143, .408), (.143, .113), (-.247, .113))]
def film():
    s = Set('film', exposure=.15); world('brown_photostudio_02', .05, rot=120); wallpaper('games', cell=.14); counter(); k = 1.32 if T else 1.62; tx = 0 if T else .06; e, n = asset('Television_01', (tx, .12, .0), (0, 0, 0), k); glass(s, e)
    c = s.put_cat((-.29 if T else -.74, -.1 if not T else -.36, 0), ry=150 if T else 146, blink=0, strands=FUR(s)); s.cats = None
    if not T: asset('potted_plant_02', (.86, .25, 0), (0, 0, 30), .62); asset('VCR', (0, 0, 0)) if False else None
    area((tx - .05 * k, -.24, .26 * k), (tx - .1, -1.4, .1), .42 * k, 16, (.62, .78, 1), spread=150); area((tx - .05 * k, -.34, .5 * k), (-.5, .4, .7), .3, 1.6, (.62, .78, 1)); area((1.5, -1.1, 1.5), (.2, .2, .3), .7, 7, (1, .72, .45)); area((-1.5, .3, 1.1), (-.7, -.1, .2), .5, 16, (1, .35, .72)); area((-.2, -1.0, .9), (-.72, -.1, .2), .4, 5, (.7, .8, 1))
    if T: s.front('tall', .5, 2.5, 74, .24, size=(1100, 1500))
    else: s.front('wide', .55, 2.5, 38, .33)
    s.go()
def games():
    s = Set('games', exposure=.25); world('brown_photostudio_02', .07, rot=120); wallpaper('games'); counter()
    board(s, 'sign', 1.06, .32, (0 if T else -.52, .385, .86 if T else .65)); e, n = asset('Television_01', (.0 if T else .42, .1, 0), (0, 0, -6 if not T else 0), 1.0); lo, hi = bounds(n); glass(s, e)
    asset('boombox', (-.72, .16, 0), (0, 0, 10), .95) if not T else None; s.put_cat((-.3 if T else -.16, .0 if T else .06, 0), ry=20, blink=.17, strands=FUR(s)); asset('portable_cassette_player', (.36 if T else .86, -.08, 0), (0, 0, -20), 1.2)
    if FONT and not T: neon('PLAY', .25, (.88, .39, .70), '#FF3FA8', FONT)
    area((.5, .0, .95), (.5, .42, .6), .5, 5, (1, .25, .65)); area((-1.4, -1.0, 1.4), (-.3, .2, .3), .7, 12, (1, .82, .6)); area((1.6, -1.2, .7), (.3, 0, .2), .8, 5, (.3, .75, 1)); area((0, -.1, 1.75), (0, .1, 0), 1.6, 3, (.8, .7, 1), size_y=.3); finish(s, tall=(1.0, 2.6, 74, .40))
def bins(s, xs, y0=-.33, d=.5, w=.44, k=1.25, h=.155, live=None, seed=3):
    """browsing bins, sleeves leaning back to be flipped. The live one is left empty: the site fills it in 3D."""
    import random; rn = random.Random(seed); m = tex('bin', 'oak_veneer_01', scale=1.3, coat=.2, coat_rough=.25, rough=(.4, .6), val=.72, sat=1.1); th = .018; x0, x1 = min(xs) - w / 2 - th, max(xs) + w / 2 + th; W = x1 - x0; mid = (x0 + x1) / 2
    box((W, th, h), m, (mid, y0, h / 2), bev=.003); box((W, th, h * 1.5), m, (mid, y0 + d, h * .75), bev=.003); s.slots['panel'] = [(x0, y0 - th / 2, h), (x1, y0 - th / 2, h), (x1, y0 - th / 2, 0), (x0, y0 - th / 2, 0)]
    for x in [x0 + th / 2] + [(a + b) / 2 for a, b in zip(xs, xs[1:])] + [x1 - th / 2]: box((th, d, h * 1.02), m, (x, y0 + d / 2, h * .51), bev=.002)
    for i, x in enumerate(xs):
        t = box((.2, .004, .062), mat('bintag', '#EDE6D6', rough=.45, coat=.3), (x, y0 - th / 2 - .002, h * .5), bev=.001); s.slots[f'bin{i}'] = [(x + a * .098, y0 - th / 2 - .0045, h * .5 + b * .029) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        if i == live: s.extra['well'] = [x, y0 + th / 2, d - th, w, h, k]; continue
        n = 17
        for j in range(n): q = j / (n - 1); sleeve(s, f'front{i}' if j == 0 else (f'front{i}b' if j == 1 else None), (x + rn.uniform(-.008, .008), y0 + .10 + q * (d - .17), .004), (-19 + 2.2 * q + rn.uniform(-.5, .5), rn.uniform(-.4, .4), rn.uniform(-.5, .5)), size=SL * k, th=.005)
def music():
    s = Set('music'); world('brown_photostudio_02', .55, rot=120); wallpaper('music'); counter()
    board(s, 'sign', 1.06, .3 if T else .36, (0 if T else -.52, .385, .90 if T else .66)); 
    if T: bins(s, [-.5, 0, .5], live=1)
    else:
        bins(s, [-.94, -.47, 0, .47, .94], live=2)
        for i, x in enumerate((.36, .67, .98)): sleeve(s, f'top{i}', (x, .40, .575), (-3, 0, 0), size=.25)
        ledge(1.06, (.68, .42, .565))
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, wide=(.92, 2.6, 34, .23), tall=(1.0, 2.6, 74, .40))
def landing():
    s = Set('landing'); world('brown_photostudio_02', .6, rot=120); wallpaper('landing', w=7, h=3.6, y=.9, z=1.1, cell=.16); counter(w=7, d=1.1, y=.3)
    if T: board(s, 'sign', 1.5, .62, (0, .86, 1.34), chain=.5); L = ((.69, (-.48, 0, .48)),); 
    else: board(s, 'sign', 1.72, .60, (-.93, .86, 1.19), chain=.6); L = ((1.22, (.28, .66, 1.04, 1.42, 1.80)), (.80, (.28, .66, 1.04, 1.42, 1.80)))
    n = 0
    for z, xs in L:
        for x in xs: sleeve(s, f'top{n}', (x, .875, z), (-3, 0, 0), size=.31); n += 1
        ledge(xs[-1] - xs[0] + .42, ((xs[0] + xs[-1]) / 2, .9, z - .01))
    if T: put_deck(s, .26, .12, 1.2); s.put_cat((-.3, .3, 0), ry=14, blink=.17, strands=FUR(s)); sleeve(s, 'near', (-.62, .6, 0), (-8, 0, 3)); sleeve(s, 'near2', (.62, .62, 0), (-8, 0, -3))
    else:
        put_deck(s, -.28, .1, 1.25); s.put_cat((-.86, .3, 0), ry=16, blink=.17, strands=FUR(s)); asset('CashRegister_01', (.52, .3, 0), (0, 0, -12), 1.05); asset('potted_plant_02', (1.72, .45, 0), (0, 0, 30), .95); asset('boombox', (1.18, .42, 0), (0, 0, -6), 1.05); anglepoise((.1, .55, 0), 200, 1.05); cans((.95, -.05, .025), 20, 1.1)
        for i, x in enumerate((-1.75, -1.42, -1.2)): sleeve(s, ('near', 'near2', 'near3')[i], (x, .66 - .05 * i, 0), (-9 - i, 0, (4, 0, -4)[i]))
    area((-1.8, -1.6, 2.2), (-.2, .4, .4), 1.1, 46, (1, .9, .77)); area((2.2, -1.5, 1.4), (.3, .3, .3), 1.2, 16, (.8, .88, 1)); area((0, .1, 2.3), (0, .4, 0), 2.6, 16, (1, .95, .88), size_y=.4); window((-3.2, -2.4, 2.9), (.1, .9, .8), 2.6, size=(1.6, 1.8))
    if T: s.front('tall', 1.25, 3.4, 68, .72, size=(1100, 1500), wall=.9)
    else: s.front('wide', 1.15, 3.6, 33, .635, x=.05, wall=.9)
    s.go()
def today():
    """a record in brown paper on the counter, new every day"""
    s = Set('today'); world('brown_photostudio_02', .6, rot=120); wallpaper('today'); counter()
    board(s, 'sign', 1.06, .34, (0 if T else -.52, .385, .92 if T else .66)); k = .47 if T else .5; parcel(s, 'parcel', (.17 if T else .28, .30, .004), (-10, 0, -2), k)
    s.put_cat((-.31 if T else -.17, .10, 0), ry=24, blink=.17, strands=FUR(s)); card(s, 'card', (.27 if T else .70, -.17 if T else -.13, .001), (-24, 0, -6), *((.29, .176) if T else (.30, .182))); 
    asset('alarm_clock_01', (-.66, .17, 0), (0, 0, 16), 1.35) if not T else None; asset('potted_plant_04', (1.02 if not T else .5, .26, 0), (0, 0, 40), 1.45 if not T else 1.2)
    if not T:
        for i, x in enumerate((.72, .98)): sleeve(s, f'top{i}', (x, .40, .555), (-3, 0, 0), size=.23)
        ledge(.68, (.85, .42, .545)); sleeve(s, 'near', (-.93, .33, 0), (-9, 0, 3), size=.29)
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.15, .42, .45), 2.6); finish(s, tall=(1.0, 2.6, 74, .42))
def share():
    """the print counter: things to take home"""
    s = Set('share'); world('brown_photostudio_02', .55, rot=120); wallpaper('share'); counter(m=tex('oak', 'oak_veneer_05', scale=1.0, coat=.25, rough=(.4, .6), val=.8))
    if T:
        board(s, 'sign', 1.06, .28, (0, .385, 1.0)); poster(s, 'poster', .40, .535, (-.26, .41, .53), -1.6); sleeve(s, 'lp', (.27, .33, 0), (-9, 0, -3), size=.37); s.put_cat((-.30, .10, 0), ry=16, blink=.17, strands=FUR(s)); card(s, 'card', (.20, -.17, .001), (-22, 0, 4), .29, .176)
    else:
        board(s, 'sign', 1.0, .33, (-.56, .385, .675)); poster(s, 'poster', .43, .575, (.30, .41, .555), -1.3); poster(s, 'poster2', .36, .48, (.82, .412, .62), 1.7)
        sleeve(s, 'lp', (-.62, .33, 0), (-9, 0, 3), size=.36); bag(s, 'bag', (.88, .12, 0), -11, w=.33, h=.36); s.put_cat((-.22, .12, 0), ry=14, blink=.17, strands=FUR(s)); card(s, 'card', (.28, -.10, .001), (-22, 0, -3), .33, .2)
        asset('potted_plant_04', (-1.0, .2, 0), (0, 0, 70), 1.35)
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, tall=(1.0, 2.6, 74, .47))
def file():
    """the stockroom: deliveries, a clipboard, and a cat who has found the box"""
    s = Set('file'); world('brown_photostudio_02', .5, rot=120); wallpaper('file'); counter(m=tex('ply', 'plywood', scale=1.0, coat=.12, rough=(.5, .7), val=.85))
    board(s, 'sign', 1.06, .34 if not T else .30, (0 if T else -.54, .385, .96 if T else .67))
    if T: shutbox(s, 'label', (.26, .22, 0), -5, w=.46, h=.34, lw=.31, lh=.19); shutbox(None, None, (.30, .24, .342), 7, w=.36, d=.27, h=.17); openbox((-.29, .08, 0), 9, w=.36, d=.31, h=.13, flap=.11); s.put_cat((-.29, .10, .006), ry=14, blink=.17, strands=FUR(s))
    else:
        shutbox(s, 'label', (.36, .19, 0), -4, w=.52, h=.36, lw=.37, lh=.225); shutbox(None, None, (.30, .22, .362), 6, w=.40, d=.28, h=.17); shutbox(None, None, (.98, .24, 0), -9, w=.44, d=.3, h=.24); openbox((-.17, .08, 0), 8, w=.37, d=.32, h=.13, flap=.12); s.put_cat((-.17, .10, .006), ry=12, blink=.17, strands=FUR(s)); clipboard(s, 'clip', (-.74, .25, .002), (-13, 0, 4), .29, .40); asset('potted_plant_02', (.97, .22, .242), (0, 0, 30), .62)
    rig(20, 9, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.3); finish(s, tall=(1.0, 2.6, 74, .44))
def lightbox(s, key, w, h, at):
    """a small lit sign, left dark and blank: the site switches it on"""
    e = bpy.data.objects.new('lamp', None); bpy.context.collection.objects.link(e); fr = mat('lampcase', (.03, .03, .032), rough=.35, coat=.4); gl = mat('lampglass', '#6E6257', rough=.22, coat=.6)
    P = [slab(w, h, .06, .012, fr, (0, 0, 0), .004), slab(w - .022, h - .022, .004, .007, gl, (0, 0, .031), .001)]
    for o in P: o.parent = e
    e.location = at; e.rotation_euler = (R(90), 0, 0); s.slot(key, e, w - .026, h - .026, .0335); return e
def now():
    """the listening corner: one big record player, and whatever is on it"""
    s = Set('now'); world('brown_photostudio_02', .5, rot=120); wallpaper('now'); counter()
    def stand(x, y, z, w, ry=0): o = box((w, .11, z), tex('stand', 'walnut_veneer', scale=1.5, coat=.35, val=.75, sat=1.15, rough=(.35, .55)), (x, y, z / 2), (0, 0, ry), bev=.004); return z + .001
    if T:
        dk = (.12, -.12, 1.42); board(s, 'sign', 1.06, .34, (0, .385, 1.02)); lightbox(s, 'lamp', .36, .115, (-.33, .385, .72)); sleeve(s, 'now', (.28, .335, stand(.28, .33, .10, .44, -3)), (-7, 0, -3), size=.40); s.put_cat((-.42, .20, 0), ry=20, blink=.17, strands=FUR(s))
    else:
        dk = (.37, -.075, 1.58); board(s, 'sign', 1.06, .36, (-.55, .385, .66)); sleeve(s, 'now', (-.76, .315, stand(-.76, .31, .10, .42, 3)), (-6, 0, 3), size=.36); s.put_cat((-.27, .16, 0), ry=16, blink=.17, strands=FUR(s))
        lightbox(s, 'lamp', .28, .115, (.25, .375, .615))
        for i, x in enumerate((.53, .775, 1.02)): sleeve(s, f'top{i}', (x, .40, .555), (-3, 0, 0), size=.22)
        ledge(1.08, (.62, .42, .545)); asset('potted_plant_02', (1.12, .24, 0), (0, 0, 30), .66)
    put_deck(s, *dk); s.after = arm_frames(s, *dk); rig(18, 8, 8); window((-2.6, -2.2, 2.3), (.05, .42, .5), 2.0); finish(s, wide=(1.18, 2.35, 34, .235), tall=(1.22, 2.6, 74, .40))
if __name__ == '__main__': globals()[name]()
