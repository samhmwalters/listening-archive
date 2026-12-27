# Renders in, web files out: python3 pack.py <render folder> [<drafts to fall back on>]. Rooms with no new render keep the ones they have
import sys, os, json, glob; from PIL import Image
I = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__)); O = here + '/../public/shop'; os.makedirs(O, exist_ok=True); J = here + '/../src/shop/scenes.json'; S = json.load(open(J)) if os.path.exists(J) else {}
def find(n):
    for d in I:
        if os.path.exists(f'{d}/{n}'): return f'{d}/{n}'
def web(src, dst, q=80, size=None, alpha=False):
    out = f'{O}/{dst}.webp'
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(src): return
    i = Image.open(src)
    if alpha: g = i.convert('L'); i = Image.new('RGBA', g.size, (255, 255, 255, 255)); i.putalpha(g)
    if size and i.size != size: i = i.resize(size, Image.LANCZOS)
    i.save(out, quality=q, method=6, alpha_quality=92)
def posters(mask, pic, slots):
    """the posters' corners curl up through the flat mask: put the corners back, less the sticky tape"""
    import numpy as np; from PIL import ImageDraw, ImageFilter
    out = mask.replace('-mask', '-mask2'); m = Image.open(mask).convert('L'); W, H = m.size; b = np.asarray(Image.open(pic).convert('RGB').resize(m.size)).astype(int); M = np.asarray(m).copy()
    tape = (b[..., 0] - b[..., 2] > 46) & (b[..., 1] - b[..., 2] > 24); tape = np.asarray(Image.fromarray((tape * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)))
    for k, q in slots.items():
        if k[0] != 'p' or not (k[1:].isdigit() or k.startswith('poster')): continue
        P = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(P).polygon([(x * W * 2, y * H * 2) for x, y in q], fill=255); P = np.asarray(P.resize((W, H), Image.LANCZOS)); C = np.zeros((H, W), bool); w, h = (q[1][0] - q[0][0]) * W, (q[3][1] - q[0][1]) * H
        for x, y in q: C[max(0, int(y * H - .24 * h)):int(y * H + .24 * h), max(0, int(x * W - .26 * w)):int(x * W + .26 * w)] = True
        v = (P / 255 * (255 - tape)).astype('uint8'); sel = C & (P > 0); M[sel] = v[sel]
    Image.fromarray(M).save(out); return out
for r in ('landing', 'overview', 'days', 'years', 'music', 'places', 'habits', 'stories', 'games', 'film', 'today', 'share', 'file', 'now'):
    S.setdefault(r, {})
    for c in ('wide', 'tall'):
        n = f'{r}-{c}'; p, j = find(n + '.png'), find(n + '.json')
        if not p or not j: continue
        d = json.load(open(j)); W, H = d['size']; web(p, n, 80, (W, H)); e = {'w': W, 'h': H, 'cam': d['cam'], 's': {k: [round(v, 5) for q in s for v in q] for k, s in d['slots'].items()}}
        if d.get('well'): e['well'] = d['well']
        m = find(n + '-mask.png')
        if m and r in ('stories', 'share'): m = posters(m, p, d['slots'])
        if m: web(m, n + '-mask', 60, alpha=True); e['mask'] = 1
        fr = os.path.dirname(p)
        if d.get('cat') and os.path.exists(f'{fr}/{n}-cat-ear.png'): e['cat'] = d['cat']; [web(f'{fr}/{n}-cat-{t}.png', f'{n}-cat-{t}', 82) for t in ('shut', 'left', 'right', 'down', 'ear')]
        if d.get('armbox') and os.path.exists(f'{fr}/{n}-arm-9.png'): e['arm'] = d['armbox']; [web(f'{fr}/{n}-arm-{i}.png', f'{n}-arm-{i}', 82) for i in range(10)]
        S[r][c] = e
for c in ('wide', 'tall'):
    p, j = find(f'years0-{c}.png'), find(f'spines-{c}.json')
    if p and c in S['years']: web(p, f'years0-{c}', 78, (S['years'][c]['w'], S['years'][c]['h']))
    if j and c in S['years']: S['years'][c]['spines'] = [[q, *(round(v, 4) for v in r)] for q, *r in json.load(open(j))]
for n, w in {**{f'tape-{k}': 720 for k in ('cream', 'red', 'ink', 'mustard', 'teal')}, **{f'pin-{k}': 120 for k in ('red', 'yellow', 'blue')}, 'vinyl': 1000, 'clock-face': 720, 'clock-hours': 720, 'clock-minute': 720, 'clock-second': 720, 'tv': 1200, 'parcel-kraft': 1000, 'parcel-string': 1080, 'cat-cut': 900, **{f'dev-{i}': 420 for i in range(10)}}.items():
    p = find(n + '.png')
    if p: i = Image.open(p); web(p, n, 84, (w, round(w * i.height / i.width)))
for f in glob.glob(I[-1] + '/../surf/*.webp'): open(f'{O}/{os.path.basename(f)}', 'wb').write(open(f, 'rb').read())
json.dump(S, open(J, 'w'), separators=(',', ':')); print({k: list(v) for k, v in S.items()}); print(sum(os.path.getsize(f) for f in glob.glob(O + '/*')) // 1024, 'KB')
