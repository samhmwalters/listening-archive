# The shop cat: fur grown strand by strand on a scan of a stone cat (Poly Haven, public domain).
from kit import *
import numpy as np
S = 1.45
def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rotz(P, c, a):
    ca, sa = np.cos(a), np.sin(a); d = P - c; return c + np.stack([d[:, 0] * ca - d[:, 1] * sa, d[:, 0] * sa + d[:, 1] * ca, d[:, 2]], 1)
def rotx(P, c, a):
    ca, sa = np.cos(a), np.sin(a); d = P - c; return c + np.stack([d[:, 0], d[:, 1] * ca - d[:, 2] * sa, d[:, 1] * sa + d[:, 2] * ca], 1)
NECK = np.array([.004, -.018, .185]); FACE = R(-20)              # the scan looks a little to its right
def pose(P, yaw=0, nod=0, breath=0, ear=0, tail=0):
    """turn the head, breathe, flick an ear: everything is a soft bend of the scan"""
    P = P.copy(); w = smoothstep(.165, .205, P[:, 2]) 
    if ear: e = smoothstep(.255, .28, P[:, 2]) * (P[:, 0] > .004); P[:, 0] += e * ear * .010; P[:, 1] += e * abs(ear) * .008; P[:, 2] -= e * abs(ear) * .004
    if yaw: P = rotz(P, NECK, yaw * w)
    if nod: P = rotx(P, NECK, nod * w)
    if breath: b = np.exp(-((P[:, 2] - .10) / .045) ** 2) * breath; c = np.array([0, .03, 0]); P[:, 0] += (P[:, 0] - c[0]) * b; P[:, 1] += (P[:, 1] - c[1]) * b * .7
    if tail: k = smoothstep(-.02, -.075, P[:, 0]) * (P[:, 2] < .03) * (P[:, 1] < .02); P[:, 2] += k * tail * .02
    return P

def cat(at=(0, 0, 0), ry=0, yaw=0, nod=0, breath=0, ear=0, tail=0, blink=0., strands=150000, coat='tux', seed=4, look=(0, 0)):
    e, n = asset('concrete_cat_statue'); src = [o for o in n if o.type == 'MESH'][0]
    md = src.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = 1
    dg = bpy.context.evaluated_depsgraph_get(); ev = src.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev); me.transform(src.matrix_world)
    for o in n: bpy.data.objects.remove(o)
    nv = len(me.vertices); P0 = np.empty(nv * 3); me.vertices.foreach_get('co', P0); P0 = P0.reshape(-1, 3); P1 = pose(P0, yaw, nod, breath, ear, tail)
    me.vertices.foreach_set('co', P1.ravel()); me.update(); me.materials.clear()
    skin = mat('skin', (.02, .017, .016), rough=.7); me.materials.append(skin); body = bpy.data.objects.new('cat', me); bpy.context.collection.objects.link(body); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    vc = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c0 = markings(P0, coat); vc.data.foreach_set('color', np.concatenate([c0 * .75, np.ones((nv, 1))], 1).ravel().astype('f4')); at_ = skin.node_tree.nodes.new('ShaderNodeVertexColor'); at_.layer_name = 'Col'; skin.node_tree.links.new(at_.outputs[0], bsdf(skin).inputs['Base Color'])
    # strands: same random seed every frame, so nothing shimmers between poses
    me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); N1 = np.empty(nv * 3); me.vertices.foreach_get('normal', N1); N1 = N1.reshape(-1, 3)
    rng = np.random.default_rng(seed); A = np.linalg.norm(np.cross(P0[T[:, 1]] - P0[T[:, 0]], P0[T[:, 2]] - P0[T[:, 0]]), axis=1); dens = 1 + 1.6 * smoothstep(.185, .21, P0[T[:, 0], 2]); q = A * dens; t = rng.choice(len(T), strands, p=q / q.sum()); u, v = rng.random(strands), rng.random(strands); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1)[:, :, None]
    r0 = (P0[T[t]] * w).sum(1); r1 = (P1[T[t]] * w).sum(1); nn = (N1[T[t]] * w).sum(1); nn /= np.linalg.norm(nn, axis=1)[:, None]
    F = faces(P0); ec = [np.array(x) for x in F['eyes']]; keep = np.ones(strands, bool)
    for c in ec: d = np.linalg.norm((r0 - c) * np.array([1, 1, 1.12]), axis=1); keep &= d > .0088
    keep &= np.linalg.norm(r0 - F['nose'], axis=1) > .0034; r0, r1, nn = r0[keep], r1[keep], nn[keep]; m = len(r0)
    z = r0[:, 2]; head = smoothstep(.18, .205, z)[:, None]; hd = np.array([math.sin(FACE), -math.cos(FACE), 0])
    body_flow = np.stack([r0[:, 0] * 2, .35 + 0 * z, -1 + 0 * z], 1); tl = (z < .028) & (np.abs(r0[:, 1]) < .2) & (r0[:, 1] > -.055); body_flow[tl] = np.stack([-r0[tl, 1] + .03, r0[tl, 0], 0 * z[tl]], 1) * 8
    fl = body_flow * (1 - head) + head * (r0 - F['nose']) * 14; fl = turn(fl, r0, yaw); fl -= nn * (fl * nn).sum(1)[:, None]; fl /= np.linalg.norm(fl, axis=1)[:, None] + 1e-9
    dn = np.linalg.norm(r0 - F['nose'], axis=1); L = .0085 + .0045 * smoothstep(.06, .13, z) * (r0[:, 1] < -.01) - .0055 * head[:, 0] - .0018 * smoothstep(.03, .008, dn) - .001 * smoothstep(.255, .27, z) - .005 * ((z < .022) & (r0[:, 1] < -.055)); L += .006 * tl; L *= .7 + .6 * rng.random(m)
    lift = (.42 + .2 * rng.random(m))[:, None]; jit = rng.normal(0, .16, (m, 3)); clump = np.sin(r0 * 900).sum(1)[:, None] * .05; K = 6; pts = np.empty((m, K, 3))
    for k in range(K): s = k / (K - 1); dr = nn * lift * (1 - .55 * s) + fl * (.55 + .7 * s) + jit * s + clump * s * nn; dr[:, 2] -= .16 * s; dr /= np.linalg.norm(dr, axis=1)[:, None]; pts[:, k] = r1 if k == 0 else pts[:, k - 1] + dr * (L / (K - 1))[:, None]
    hc = bpy.data.hair_curves.new('fur'); hc.add_curves([K] * m); hc.points.foreach_set('position', pts.reshape(-1).astype('f4'))
    ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(np.array([.00011, .00011, .0001, .00008, .00005, .000015]), m).astype('f4'))
    col = markings(r0, coat) * (.75 + .5 * rng.random(m))[:, None]; ca = hc.attributes.new('tone', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.concatenate([col, np.ones((m, 1))], 1).ravel().astype('f4'))
    hm = bpy.data.materials.new('hair'); hm.use_nodes = True; nt = hm.node_tree; nt.nodes.clear(); o_ = nt.nodes.new('ShaderNodeOutputMaterial'); hb = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization = 'COLOR'; aa = nt.nodes.new('ShaderNodeAttribute'); aa.attribute_name = 'tone'; nt.links.new(aa.outputs['Color'], hb.inputs['Color']); nt.links.new(hb.outputs[0], o_.inputs[0]); hb.inputs['Roughness'].default_value = .34; hb.inputs['Radial Roughness'].default_value = .5; hb.inputs['Coat'].default_value = .25
    hc.materials.append(hm); ho = bpy.data.objects.new('fur', hc); bpy.context.collection.objects.link(ho); bpy.context.scene.cycles_curves.shape = 'RIBBONS'
    G = [body, ho] + face(F, yaw, nod, blink, look)
    g = join_to(G, 'cat'); g.scale = (S,) * 3; g.location = at; g.rotation_euler = (0, 0, R(ry)); return g
def turn(V, P, yaw):
    if not yaw: return V
    a = yaw * smoothstep(.165, .205, P[:, 2]); ca, sa = np.cos(a), np.sin(a); return np.stack([V[:, 0] * ca - V[:, 1] * sa, V[:, 0] * sa + V[:, 1] * ca, V[:, 2]], 1)

def faces(P):
    """find the nose, then the eyes, on the scan"""
    d = np.array([math.sin(FACE), -math.cos(FACE), 0]); s = np.array([math.cos(FACE), math.sin(FACE), 0]); H = P[(P[:, 2] > .19) & (P[:, 2] < .255)]; nose = H[np.argmax(H @ d - 4 * np.abs(H[:, 2] - .2045))]
    c = nose - d * .03; eyes = []
    for k in (-1, 1): g = c + s * k * .0165 + np.array([0, 0, .0215]); Q = P[P[:, 2] > .19]; l = Q - g; al = l @ d; off = np.linalg.norm(l - al[:, None] * d, axis=1); i = np.argmax(al - 14 * off); eyes.append(Q[i])
    return {'nose': nose, 'eyes': eyes, 'd': d, 's': s}

def markings(P, coat):
    F = faces(P) if len(P) > 40000 or 'F' not in markings.__dict__ else markings.F
    if 'F' not in markings.__dict__: markings.F = F
    F = markings.F; n = F['nose']; s, d = F['s'], F['d']; q = P - n; lx = q @ s; lz = q[:, 2]; ld = q @ d; wob = (np.sin(P[:, 0] * 310) + np.sin(P[:, 2] * 260 + 1) + np.sin(P[:, 1] * 280 + 2)) * .0011
    front = ld > -.045; muzzle = front & (lz > -.03) & (lz < .004 + wob) & (np.abs(lx) < .0165 + wob - lz * .25); blaze = front & (lz >= 0) & (lz < .046) & (np.abs(lx) < .0032 + .0045 * np.clip(1 - lz / .03, 0, 1) + wob * .7)
    bib = (P[:, 2] > .07) & (P[:, 2] < .185) & (P[:, 1] < -.012 + wob * 3) & (np.abs(P[:, 0] + .006) < .0245 * smoothstep(.06, .115, P[:, 2]) + .004 + wob * 2); paws = (P[:, 2] < .03 + wob * 4) & (P[:, 1] < -.045)
    w = muzzle | blaze | bib | paws; black = np.array([.0125, .0105, .0095]); white = np.array([.86, .82, .76])
    if coat == 'ginger':
        st = np.sin(P[:, 2] * 210 + 5 * np.sin(P[:, 1] * 45) + 3 * np.sin(P[:, 0] * 60)); k = smoothstep(-.1, .7, st)[:, None]; base = np.array([.62, .25, .07]) * (1 - k) + np.array([.27, .085, .02]) * k
    else: base = np.tile(black, (len(P), 1))
    ear = (P[:, 2] > .258) & (((P - (n - d * .03)) @ d) > -.003); base = np.where(ear[:, None], np.array([.33, .17, .15]) * .8, base); return np.where(w[:, None], white, base)

def face(F, yaw, nod, blink, look):
    n, d, s = F['nose'], F['d'], F['s']; out = []; pt = lambda p: tuple(pose_pt(p, yaw, nod)); a = FACE + yaw
    pink = mat('nose', (.42, .15, .13), rough=.42, coat=.3); noise_bump(pink, 2600, .3, .0002); q = lathe([(0, .0026), (.0022, .0022), (.0037, .0006), (.0036, -.001), (0, -.0026)], pink, pt(n + d * .0006 + np.array([0, 0, .0008])), (90, 0, math.degrees(a)), 32); q.scale = (1.08, .74, 1); out.append(q)
    im = mat('eye', (.5, .5, .1), rough=.12, coat=1, coat_rough=.01); nt = im.node_tree; L = nt.links; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sx.inputs[0])
    def M(op, a_, b_=None, c_=None):
        z = nt.nodes.new('ShaderNodeMath'); z.operation = op
        for i, v in enumerate((a_, b_, c_)):
            if v is None: continue
            if isinstance(v, (int, float)): z.inputs[i].default_value = v
            else: L.new(v, z.inputs[i])
        return z.outputs[0]
    er = .0083; rx, rz = M('DIVIDE', sx.outputs[0], er), M('DIVIDE', sx.outputs[2], er); rad = M('SQRT', M('ADD', M('POWER', rx, 2), M('POWER', rz, 2))); pup = M('SQRT', M('ADD', M('POWER', M('MULTIPLY', rx, 2.3), 2), M('POWER', M('MULTIPLY', rz, 1.5), 2)))
    cr = nt.nodes.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements; E[0].position, E[0].color = 0, (.33, .42, .06, 1); E[1].position, E[1].color = 1, (.01, .01, .005, 1); x = E.new(.55); x.color = (.62, .42, .05, 1); x = E.new(.8); x.color = (.3, .2, .03, 1); L.new(rad, cr.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(M('SMOOTH_MIN', M('MULTIPLY', M('MAXIMUM', M('SUBTRACT', pup, .78), 0), 9), 1, .1), mx.inputs[0]); mx.inputs[6].default_value = (.002, .002, .002, 1); L.new(cr.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], bsdf(im).inputs['Base Color']); L.new(mx.outputs[2], bsdf(im).inputs['Emission Color']); bsdf(im).inputs['Emission Strength'].default_value = .12
    lid = mat('lid', (.006, .005, .005), rough=.5)
    for k, c in zip((-1, 1), F['eyes']):
        p = c - d * .0046; me = bpy.data.meshes.new('eye'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=er); bm.to_mesh(me); bm.free(); o = obj('eye', me, im, pt(p), (0, 0, math.degrees(a) + k * 13)); out.append(o)
        ring = []                                          # almond rim
        for i in range(33): th = 2 * math.pi * i / 32; ring.append((math.cos(th) * er * .98, -er * .52 - .0008 * math.cos(2 * th), math.sin(th) * er * .82 + k * math.cos(th) * .0011))
        r_ = tube(ring, .00115, lid, pt(p)); r_.rotation_euler = (0, 0, a + R(k * 13)); out.append(r_)
        if blink:
            me = bpy.data.meshes.new('lid'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=30, radius=er * 1.045); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, er * (1 - 2 * blink)), plane_no=(0, 0, -1), clear_outer=True); bm.to_mesh(me); bm.free(); o = obj('lid', me, lid, pt(p), (0, 0, math.degrees(a) + k * 13)); out.append(o)
    wm = mat('whisk', (.85, .83, .8), rough=.35); rr = np.random.default_rng(3)
    for k in (-1, 1):
        for i in range(7):
            b = n - d * .006 + s * k * (.008 + .0012 * (i % 3)) + np.array([0, 0, -.004 - .0016 * (i // 3)]); L_ = .036 + rr.random() * .014; up = (.1 - .09 * i + rr.normal(0, .04)); q1 = b + (s * k + d * .22 + np.array([0, 0, up])) * L_ * .5; q2 = b + (s * k * 1 - d * .05 + np.array([0, 0, up * .7 - .22])) * L_ * 1.02
            t = tube([pt(b), pt((b + q1) / 2), pt(q1), pt((q1 + q2) / 2), pt(q2)], .00013, wm, bres=2, res=8); t.data.use_radius = True; t.data.taper_radius_mode if False else None; out.append(t)
        b = F['eyes'][0 if k < 0 else 1] + np.array([0, 0, .011]); out += [tube([pt(b), pt(b + s * k * .006 + d * .008 + np.array([0, 0, .014])), pt(b + s * k * .015 + d * .006 + np.array([0, 0, .024]))], .0001, wm, bres=2, res=8)]
    return out
def pose_pt(p, yaw, nod):
    q = np.array([p], float)
    if yaw: q = rotz(q, NECK, np.array([yaw]))
    if nod: q = rotx(q, NECK, np.array([nod]))
    return q[0]
