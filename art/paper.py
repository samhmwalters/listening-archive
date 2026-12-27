# The shop's wallpaper: record grooves on square tiles. Each tile is turned at random and every edge still joins up.
import numpy as np, sys, os
from PIL import Image
H = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def paper(cols, seed=1, n=6, px=256, ss=3, edges=(.17, .235, .3, .5), centre=True):
    """cols: outermost to innermost; the band pattern across a tile edge is the same read from either end"""
    P = px * ss; t = (np.arange(P) + .5) / P; X, Y = np.meshgrid(t, t); C = [H(c) for c in cols]; E = list(edges)
    def col(r):                                        # colour at a distance r (0..1) from a corner
        q = np.minimum(r, 1 - r); out = np.empty(r.shape + (3,)); out[:] = C[0]
        for i, e in enumerate(E[:-1]): out[q >= e] = C[i + 1]
        return out
    a, b = np.hypot(X, Y), np.hypot(1 - X, 1 - Y); im = np.empty((P, P, 3)); im[:] = C[0]
    m = a < 1; im[m] = col(a)[m]; edge = E[0]; k = (b < 1 - edge); im[k] = col(b)[k]; T = im.reshape(px, ss, px, ss, 3).mean((1, 3)); rng = np.random.default_rng(seed); g = rng.integers(0, 2, (n, n))
    return np.concatenate([np.concatenate([T if g[y, x] else T[:, ::-1] for x in range(n)], 1) for y in range(n)], 0)
SETS = {                                                # ground, two thin lines, then the broad band between them
    'overview': ('#0E4646', '#E9B44C', '#E2632F', '#176060'), 'days': ('#A92A1B', '#F6DDB8', '#F2A08F', '#C93A24'), 'years': ('#43213F', '#F0C063', '#DE7F72', '#5C3156'),
    'music': ('#17337C', '#F4D9C0', '#EE6B3B', '#2450A8'), 'places': ('#1B5236', '#F4E6C8', '#EDBB3C', '#28704A'), 'habits': ('#C77A14', '#FBE6B2', '#7A3216', '#DE9A2C'),
    'stories': ('#4E1A33', '#F7CFC0', '#EE8064', '#6E2844'), 'games': ('#1A1436', '#4FC3D9', '#E0479E', '#2C2160'), 'landing': ('#0E4646', '#E9B44C', '#E2632F', '#176060'),
    'today': ('#9C3150', '#FBE3D0', '#F2AE3D', '#C24A68'), 'share': ('#1F7480', '#FFF0CF', '#F0884A', '#3697A0'), 'now': ('#45470F', '#F6E3B4', '#EC7A2C', '#6A6B1E'), 'file': ('#5A3C26', '#EBD5A8', '#D07F35', '#7A5536') }
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for i, (k, c) in enumerate(SETS.items()): Image.fromarray((paper(c, seed=i + 3) * 255).round().astype('u1')).save(f'{out}/{k}.png')
