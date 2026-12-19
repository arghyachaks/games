"""
Builds the game's six cars in Blender and exports each one as a .glb file.

Run inside Blender (Scripting tab -> open this file -> Run Script), or from a terminal:
    blender --background --python blender/build_cars.py
Output: assets/cars/<car id>.glb  (next to this script's parent folder)

How a car is made
  * The body is lofted from ~30 cross-sections along its length (bottom sill, door, shoulder, beltline,
    side glass, roof), mirrored, then smoothed with a Subdivision Surface - the way car modellers block out a body.
  * Faces are given materials by region: paint, window glass, roof, headlights, tail lights, underbody.
  * Wheel arches are cut with booleans; wheels (tyre, multi-spoke alloy, brake disc) and calipers are separate
    objects named Wheel_FL ... so the game can spin and steer them.
  * Material names matter to the game: "Paint" is recoloured from the garage, "Rim" too.
Units are metres. Blender axes: X = right, -Y = forward, Z = up (becomes +Z forward in the exported glTF).
"""
import math
import os
import sys

import bpy  # noqa: E402  (bpy first: bmesh is only importable once bpy is loaded)
import bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "assets", "cars")

# --------------------------------------------------------------------------------------------- car designs
# Shape fractions: heights are fractions of total height H, t is position along the car (0 = rear, 1 = front).
CARS = {
    "zippy": dict(L=3.95, W=1.78, H=1.46, WB=2.47, R=0.31, tyreW=0.22, fo=0.78, rims="sport", spokes=5,
                  c=0.12, sh=0.47, belt=0.56, nose=0.40, cowlZ=0.585, deckZ=0.62, tail=0.58,
                  cowl=0.69, roofF=0.56, roofR=0.12, deck=0.035, tumble=0.80, bulge=0.02, doors=4, spoiler="roof"),
    "comet": dict(L=4.45, W=1.9, H=1.29, WB=2.66, R=0.345, tyreW=0.255, fo=0.88, rims="sport", spokes=5,
                  c=0.10, sh=0.44, belt=0.555, nose=0.33, cowlZ=0.55, deckZ=0.61, tail=0.58,
                  cowl=0.635, roofF=0.505, roofR=0.29, deck=0.14, tumble=0.74, bulge=0.04, doors=2, spoiler="lip"),
    "ridgeback": dict(L=4.72, W=2.0, H=1.86, WB=2.86, R=0.42, tyreW=0.29, fo=0.85, rims="turbo", spokes=6,
                  c=0.17, sh=0.50, belt=0.585, nose=0.50, cowlZ=0.60, deckZ=0.64, tail=0.62,
                  cowl=0.725, roofF=0.615, roofR=0.07, deck=0.03, tumble=0.86, bulge=0.035, doors=4, spoiler="rack"),
    "thunder": dict(L=4.86, W=1.95, H=1.35, WB=2.86, R=0.36, tyreW=0.275, fo=0.95, rims="turbo", spokes=10,
                  c=0.11, sh=0.47, belt=0.565, nose=0.43, cowlZ=0.575, deckZ=0.60, tail=0.585,
                  cowl=0.585, roofF=0.475, roofR=0.30, deck=0.18, tumble=0.78, bulge=0.035, doors=2, spoiler="duck"),
    "aurora": dict(L=4.9, W=1.95, H=1.42, WB=2.96, R=0.35, tyreW=0.245, fo=0.93, rims="mesh", spokes=10,
                  c=0.11, sh=0.45, belt=0.56, nose=0.36, cowlZ=0.57, deckZ=0.60, tail=0.585,
                  cowl=0.665, roofF=0.545, roofR=0.22, deck=0.085, tumble=0.78, bulge=0.025, doors=4, spoiler="lip"),
    "phantom": dict(L=4.62, W=2.05, H=1.14, WB=2.71, R=0.35, tyreW=0.32, fo=1.0, rims="mesh", spokes=10,
                  c=0.09, sh=0.43, belt=0.56, nose=0.27, cowlZ=0.47, deckZ=0.64, tail=0.63,
                  cowl=0.69, roofF=0.575, roofR=0.36, deck=0.17, tumble=0.66, bulge=0.075, doors=2, spoiler="wing"),
    "bolt": dict(L=4.05, W=1.85, H=1.44, WB=2.55, R=0.33, tyreW=0.24, fo=0.8, rims="turbo", spokes=6,
                  c=0.13, sh=0.47, belt=0.56, nose=0.40, cowlZ=0.58, deckZ=0.62, tail=0.58,
                  cowl=0.68, roofF=0.55, roofR=0.12, deck=0.04, tumble=0.82, bulge=0.06, doors=2, spoiler="roof"),
    "stallion": dict(L=4.6, W=2.0, H=1.24, WB=2.72, R=0.36, tyreW=0.3, fo=0.95, rims="mesh", spokes=10,
                  c=0.10, sh=0.44, belt=0.56, nose=0.30, cowlZ=0.52, deckZ=0.62, tail=0.6,
                  cowl=0.64, roofF=0.52, roofR=0.31, deck=0.15, tumble=0.72, bulge=0.07, doors=2, spoiler="wing"),
    "mammoth": dict(L=5.2, W=2.15, H=2.0, WB=3.2, R=0.5, tyreW=0.36, fo=0.95, rims="turbo", spokes=6,
                  c=0.22, sh=0.50, belt=0.58, nose=0.52, cowlZ=0.61, deckZ=0.58, tail=0.6,
                  cowl=0.66, roofF=0.56, roofR=0.36, deck=0.33, tumble=0.88, bulge=0.05, doors=2, spoiler="rack"),
    "vortex": dict(L=4.75, W=2.1, H=1.08, WB=2.8, R=0.36, tyreW=0.34, fo=1.05, rims="mesh", spokes=10,
                  c=0.09, sh=0.42, belt=0.56, nose=0.22, cowlZ=0.44, deckZ=0.66, tail=0.66,
                  cowl=0.72, roofF=0.6, roofR=0.38, deck=0.16, tumble=0.62, bulge=0.09, doors=2, spoiler="wing"),
}

PAINT_DEFAULT = {"zippy": "#ffb703", "comet": "#d62828", "ridgeback": "#606c38", "thunder": "#1b263b",
                 "aurora": "#e5e5e5", "phantom": "#7209b7",
                 "bolt": "#2b9348", "stallion": "#f77f00", "mammoth": "#a4161a", "vortex": "#00b4d8"}

# ------------------------------------------------------------------------------------------------ helpers
def hex_rgba(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, f):
    return a + (b - a) * f


def make_material(name, color, metallic=0.0, rough=0.5, coat=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = hex_rgba(color) if isinstance(color, str) else color
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.05
    if emit:
        b.inputs["Emission Color"].default_value = hex_rgba(emit)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m


def new_obj(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for m in mats:
        ob.data.materials.append(m)
    return ob


def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    for md in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)


def smooth_shade(ob, angle=40):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        bpy.ops.object.shade_smooth()


def rounded_box(name, size, loc, mats, bevel=0.02, segs=3, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = new_obj(name, bm, mats)
    ob.location = loc
    ob.rotation_euler = rot
    if bevel > 0:
        md = ob.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = segs
        md.limit_method = "NONE"
    return ob


def cylinder(name, r, depth, loc, mats, axis="X", verts=24, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    rot = {"X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0), "Z": (0, 0, 0)}[axis]
    ob = new_obj(name, bm, mats)
    ob.rotation_euler = rot
    ob.location = loc
    return ob


def lathe(name, prof, mats, segs=48):
    """Revolve a profile [(radius, x), ...] around the X axis."""
    bm = bmesh.new()
    rings = []
    for k in range(segs):
        a = 2 * math.pi * k / segs
        ring = [bm.verts.new((x, r * math.cos(a), r * math.sin(a))) for (r, x) in prof]
        rings.append(ring)
    for k in range(segs):
        r0, r1 = rings[k], rings[(k + 1) % segs]
        for j in range(len(prof) - 1):
            bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, mats)


def join(objs, name):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        apply_all(o)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


# ------------------------------------------------------------------------------------------------- body
def station_list():
    ts = [0.0, 0.012, 0.03, 0.055, 0.085]
    ts += [0.12 + i * 0.04 for i in range(20)]  # 0.12 .. 0.88
    ts += [0.905, 0.93, 0.955, 0.975, 0.99, 1.0]
    return sorted(set(round(t, 4) for t in ts))


def build_body(cid, d, M):
    L, W, H = d["L"], d["W"], d["H"]
    hw = W / 2
    tF = 1 - d["fo"] / L
    tR = tF - d["WB"] / L
    ys = lambda t: (0.5 - t) * L  # t = 1 is the front, at -Y

    def top_z(t):
        """Height of the car's centre line at t, as a fraction of H."""
        if t >= d["cowl"]:  # bonnet, falling to the nose
            f = (t - d["cowl"]) / (1 - d["cowl"])
            z = lerp(d["cowlZ"], d["nose"] + 0.06, f ** 1.6)
            if t > 0.975:
                z = lerp(z, d["nose"], smooth((t - 0.975) / 0.025))
            return z
        if t >= d["roofF"]:  # windscreen
            f = smooth((t - d["roofF"]) / (d["cowl"] - d["roofF"]))
            return lerp(1.0, d["cowlZ"], f ** 0.9)
        if t >= d["roofR"]:  # roof, slightly crowned
            mid = (d["roofF"] + d["roofR"]) / 2
            span = (d["roofF"] - d["roofR"]) / 2 + 1e-6
            return 1.0 - 0.025 * ((t - mid) / span) ** 2
        if t >= d["deck"]:  # rear window / hatch
            f = smooth((t - d["deck"]) / (d["roofR"] - d["deck"]))
            return lerp(d["deckZ"], 0.975, f ** 0.8)
        f = t / max(d["deck"], 1e-6)  # boot lid to tail
        return lerp(d["tail"], d["deckZ"], smooth(f))

    def wheel_bump(t, width=0.075):
        g = lambda tc: math.exp(-((t - tc) / width) ** 2)
        return max(g(tF), g(tR))

    stations = station_list()
    rows = []
    for t in stations:
        endF = smooth((t - 0.93) / 0.07)  # 0..1 towards the nose
        endR = smooth((0.07 - t) / 0.07)  # 0..1 towards the tail
        end = max(endF, endR)
        wscale = 1 - 0.13 * end ** 1.6
        bump = d["bulge"] * wheel_bump(t)
        zb = (d["c"] + 0.05 * endF + 0.06 * endR) * H
        tz = top_z(t) * H
        belt = d["belt"] * H + bump * H * 0.8
        if tz < belt + 0.02:  # bonnet or boot: the top is the body
            belt = tz - 0.025 * H
            # wings rise over the wheels so the arch never breaks through the top
            arch_top = d["R"] * 2.16 + 0.04
            belt = lerp(belt, max(belt, arch_top), wheel_bump(t, 0.11))
        sh = min(max(d["sh"] * H + bump * H, d["R"] * 2.0 * wheel_bump(t, 0.1)), belt - 0.04 * H)
        ws = (hw + bump * hw * 0.8) * wscale
        wb = ws * 0.95
        wbelt = ws * 0.95
        greenhouse = tz > belt + 0.06 * H
        p = [(0.0, zb), (wb * 0.86, zb), (wb, zb + 0.06 * H), (ws * 0.995, lerp(zb, sh, 0.45)), (ws, sh), (wbelt, belt)]
        if greenhouse:
            wroof = wbelt * d["tumble"]
            if t > d["roofF"]:  # windscreen corners widen towards the cowl
                wroof = lerp(wroof, wbelt * 0.9, smooth((t - d["roofF"]) / (d["cowl"] - d["roofF"])))
            if t < d["roofR"]:
                wroof = lerp(wroof, wbelt * 0.88, smooth((d["roofR"] - t) / max(d["roofR"] - d["deck"], 1e-3)))
            zg = max(belt + 0.01 * H, tz - 0.07 * H)
            p += [(lerp(wroof, wbelt, 0.12), zg), (wroof, tz - 0.02 * H), (wroof * 0.55, tz - 0.002 * H), (0.0, tz)]
        else:
            p += [(wbelt * 0.965, belt + 0.012 * H), (wbelt * 0.8, belt + 0.022 * H), (wbelt * 0.45, tz - 0.003 * H), (0.0, tz)]
        rows.append((t, [(x, ys(t), z) for (x, z) in p]))

    bm = bmesh.new()
    grid = [[bm.verts.new(co) for co in pts] for (_, pts) in rows]
    nseg = len(rows[0][1]) - 1
    mat_index = {m.name: i for i, m in enumerate(M)}

    def region(tm, j):
        # j = segment between profile points j and j+1
        if j == 0:
            return "Underbody"
        side_from = d["roofR"] - (0.02 if d["doors"] == 2 else 0.035)
        side_to = (d["roofF"] + d["cowl"]) / 2 - 0.01
        if j == 5:
            if side_from < tm < side_to:
                bpil = (d["roofF"] + d["roofR"]) / 2 - 0.01
                if d["doors"] == 4 and abs(tm - bpil) < 0.021:
                    return "Trim"
                return "Glass"
            if d["deck"] + 0.01 < tm < side_from and d["doors"] == 4 and cid in ("zippy", "ridgeback"):
                return "Glass"  # hatchback / SUV rear quarter window
        if j in (7, 8):
            if d["roofF"] + 0.005 < tm < d["cowl"] - 0.004:
                return "Glass"
            if d["deck"] + 0.006 < tm < d["roofR"] - 0.004:
                return "Glass"
        if j == 3 and tm > 0.985:
            return "Grille"
        return "Paint"

    for i in range(len(rows) - 1):
        tm = (rows[i][0] + rows[i + 1][0]) / 2
        for j in range(nseg):
            f = bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
            f.material_index = mat_index[region(tm, j)]
    # rounded end caps: an inset ring, then a cap face
    for i, sgn, mat in ((0, 1, "Paint"), (len(rows) - 1, -1, "Paint")):
        ring = grid[i]
        y = ring[0].co.y + sgn * 0.035
        zc = sum(v.co.z for v in ring) / len(ring)
        inner = [bm.verts.new((v.co.x * 0.72, y, lerp(zc, v.co.z, 0.8))) for v in ring]
        for j in range(nseg):
            a, b = (ring[j], ring[j + 1]) if sgn < 0 else (ring[j + 1], ring[j])
            c2, d2 = (inner[j + 1], inner[j]) if sgn < 0 else (inner[j], inner[j + 1])
            f = bm.faces.new((a, b, c2, d2))
            f.material_index = mat_index["Underbody" if j == 0 else mat]
        f = bm.faces.new(inner if sgn < 0 else list(reversed(inner)))
        f.material_index = mat_index[mat]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # keep material borders crisp under subdivision
    cl = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index:
            e[cl] = 0.9
    body = new_obj(f"{cid}_Body", bm, M)
    mir = body.modifiers.new("mirror", "MIRROR")
    mir.use_clip = True
    mir.use_mirror_merge = True
    mir.merge_threshold = 0.002
    sub = body.modifiers.new("subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    apply_all(body)

    # wheel arches: one cutter per wheel (not through the whole car), inner walls take the dark trim material
    R = d["R"]
    trim = bpy.data.materials["Trim"]
    inner = hw - d["tyreW"] - 0.09  # cut only as deep as the tyre, so the bonnet stays whole
    outer = hw + 0.5
    for t in (tF, tR):
        for sx in (-1, 1):
            cut = cylinder("cut", R * 1.12, outer - inner, (sx * (inner + outer) / 2, ys(t), R), [trim], "X", 40)
            bo = body.modifiers.new("arch", "BOOLEAN")
            bo.operation = "DIFFERENCE"
            bo.object = cut
            bo.solver = "EXACT"
            if hasattr(bo, "material_mode"):
                bo.material_mode = "TRANSFER"
            apply_all(body)
            bpy.data.objects.remove(cut, do_unlink=True)
    smooth_shade(body, 38)
    return body, tF, tR, ys, top_z


# ------------------------------------------------------------------------------------------------ wheels
def build_wheel(cid, name, d, M, x, y, side):
    R, w = d["R"], d["tyreW"]
    rr = R * 0.7  # rim radius
    s = side
    # tyre with rounded shoulders, sidewall and inner lip
    tyre_prof = [(rr * 0.98, -w / 2 * 0.92), (rr + 0.02, -w / 2), (R - 0.045, -w / 2 - 0.004), (R - 0.012, -w / 2 + 0.018),
                 (R, -w / 2 + 0.05), (R, w / 2 - 0.05), (R - 0.012, w / 2 - 0.018), (R - 0.045, w / 2 + 0.004),
                 (rr + 0.02, w / 2), (rr * 0.98, w / 2 * 0.92)]
    tyre = lathe(name + "_tyre", tyre_prof, [M["Tyre"]], 56)
    # alloy rim barrel with a dished face
    face = s * w * 0.42
    rim_prof = [(rr * 0.97, -s * w * 0.45), (rr * 0.97, s * w * 0.25), (rr * 1.02, face), (rr * 0.99, face + s * 0.012),
                (rr * 0.9, face + s * 0.004), (rr * 0.88, face - s * 0.03)]
    if s < 0:
        rim_prof = list(reversed(rim_prof))
    rim = lathe(name + "_rim", rim_prof, [M["Rim"]], 48)
    parts = [rim]
    n = d["spokes"]
    style = d["rims"]
    for k in range(n):
        a = 2 * math.pi * k / n
        if style == "mesh":
            for twist in (-0.16, 0.16):
                sp = rounded_box("sp", (0.016, 0.03, rr * 0.82), (0, 0, 0), [M["Rim"]], bevel=0.006, segs=2)
                sp.location = (face - s * 0.018, 0, 0)
                sp.rotation_euler = (a + twist, 0, 0)
                sp.data.transform(__import__("mathutils").Matrix.Translation((0, 0, rr * 0.47)))
                parts.append(sp)
        else:
            wid = 0.075 if style == "sport" else 0.05
            sp = rounded_box("sp", (0.03, wid, rr * 0.86), (0, 0, 0), [M["Rim"]], bevel=0.01, segs=2)
            sp.data.transform(__import__("mathutils").Matrix.Translation((0, 0, rr * 0.45)))
            if style == "turbo":
                sp.data.transform(__import__("mathutils").Matrix.Rotation(0.35 * s, 4, "Z"))
            sp.location = (face - s * 0.02, 0, 0)
            sp.rotation_euler = (a, 0, 0)
            parts.append(sp)
    hub = cylinder("hub", rr * 0.24, 0.05, (face - s * 0.01, 0, 0), [M["Rim"]], "X", 24)
    parts.append(hub)
    cap = cylinder("cap", rr * 0.12, 0.054, (face - s * 0.006, 0, 0), [M["Chrome"]], "X", 16)
    parts.append(cap)
    for k in range(5):
        a = 2 * math.pi * k / 5
        nut = cylinder("nut", 0.012, 0.06, (face - s * 0.008, math.cos(a) * rr * 0.17, math.sin(a) * rr * 0.17), [M["Chrome"]], "X", 6)
        parts.append(nut)
    disc = cylinder("disc", rr * 0.82, 0.028, (s * w * 0.12, 0, 0), [M["Disc"]], "X", 36)
    parts.append(disc)
    wheel = join([tyre] + parts, name)
    smooth_shade(wheel, 35)
    wheel.location = (x, y, R)
    # caliper: fixed to the car, not spinning
    cal = rounded_box(name.replace("Wheel", "Caliper"), (0.06, rr * 0.42, rr * 0.5), (0, 0, 0), [M["Caliper"]], bevel=0.015)
    cal.data.transform(__import__("mathutils").Matrix.Translation((s * w * 0.2, rr * 0.5, rr * 0.5)))
    apply_all(cal)
    cal.location = (x, y, R)
    return wheel, cal


# ----------------------------------------------------------------------------------------------- details
def ray(body, origin, direction):
    ok, loc, nor, _ = body.ray_cast(Vector(origin), Vector(direction).normalized())
    return (loc, nor) if ok else (None, None)


def build_details(cid, d, M, body, tF, tR, ys, top_z):
    L, W, H = d["L"], d["W"], d["H"]
    parts = []
    # front splitter and rear diffuser
    fz = (d["c"] + 0.04) * H
    loc, _ = ray(body, (0, -L, fz + 0.06), (0, 1, 0))
    if loc:
        parts.append(rounded_box("splitter", (W * 0.84, 0.3, 0.025), (0, loc.y + 0.2, fz - 0.025), [M["Trim"]], bevel=0.01))
    loc, _ = ray(body, (0, L, fz + 0.06), (0, -1, 0))
    if loc:
        parts.append(rounded_box("diffuser", (W * 0.7, 0.26, 0.1), (0, loc.y - 0.08, fz + 0.03), [M["Trim"]], bevel=0.015))
        # exhausts
        ex = [] if cid in ("aurora", "vortex") else ([-1, 1] if cid in ("thunder", "phantom", "comet", "stallion", "mammoth") else [1])
        for s in ex:
            for k in ([-0.07, 0.07] if cid == "thunder" else [0]):
                parts.append(cylinder("exh", 0.042, 0.14, (s * W * 0.28 + k, loc.y - 0.02, fz + 0.05), [M["Chrome"]], "Y", 16))
        # rear plate
        pz = (d["tail"] - 0.12) * H
        pl, pn = ray(body, (0, L, pz), (0, -1, 0))
        if pl:
            parts.append(rounded_box("plate", (0.52, 0.015, 0.12), (0, pl.y + 0.008, pz), [M["Plate"]], bevel=0.005))
    # mirrors
    my = ys(d["cowl"] - 0.035)
    mz = d["belt"] * H + 0.07
    for s in (-1, 1):
        loc, _ = ray(body, (s * W, my, mz - 0.06), (-s, 0, 0))
        if loc:
            parts.append(rounded_box("mirror", (0.2, 0.13, 0.1), (loc.x + s * 0.12, my + 0.02, mz), [M["Paint"]], bevel=0.035, rot=(0, 0, s * 0.12)))
            parts.append(rounded_box("mirror_glass", (0.01, 0.1, 0.075), (loc.x + s * 0.2, my + 0.04, mz), [M["Chrome"]], bevel=0.004))
            parts.append(rounded_box("stalk", (0.08, 0.04, 0.03), (loc.x + s * 0.03, my + 0.02, mz - 0.03), [M["Trim"]], bevel=0.01))
        # door handles
        hy = ys((d["roofF"] + d["roofR"]) / 2 + 0.02)
        hz = d["belt"] * H - 0.09
        loc, _ = ray(body, (s * W, hy, hz), (-s, 0, 0))
        if loc:
            parts.append(rounded_box("handle", (0.03, 0.16, 0.035), (loc.x + s * 0.008, hy, hz), [M["Chrome"]], bevel=0.012))
    # spoilers
    sp = d["spoiler"]
    if sp in ("wing", "lip", "duck"):
        ty = ys(0.06 if sp == "wing" else 0.035)
        loc, _ = ray(body, (0, ty, 3), (0, 0, -1))
        if loc:
            if sp == "wing":
                wz = loc.z + 0.3
                parts.append(rounded_box("wing", (W * 0.98, 0.34, 0.035), (0, ty + 0.05, wz), [M["Trim"]], bevel=0.015, rot=(-0.1, 0, 0)))
                for s in (-1, 1):
                    parts.append(rounded_box("endplate", (0.02, 0.38, 0.17), (s * W * 0.49, ty + 0.05, wz - 0.02), [M["Trim"]], bevel=0.006))
                    pl2, _ = ray(body, (s * W * 0.3, ty, 3), (0, 0, -1))
                    if pl2:
                        h = wz - pl2.z
                        parts.append(rounded_box("post", (0.03, 0.1, h), (s * W * 0.3, ty + 0.06, pl2.z + h / 2), [M["Trim"]], bevel=0.008))
            elif sp == "duck":
                parts.append(rounded_box("ducktail", (W * 0.82, 0.16, 0.035), (0, ty, loc.z + 0.02), [M["Paint"]], bevel=0.015, rot=(0.3, 0, 0)))
            else:
                parts.append(rounded_box("lip", (W * 0.76, 0.1, 0.02), (0, ty, loc.z + 0.012), [M["Paint"]], bevel=0.008, rot=(0.15, 0, 0)))
    elif sp == "roof":
        ty = ys(d["roofR"] + 0.005)
        loc, _ = ray(body, (0, ty, 3), (0, 0, -1))
        if loc:
            parts.append(rounded_box("roofspoiler", (W * 0.66, 0.2, 0.035), (0, ty + 0.06, loc.z + 0.005), [M["Paint"]], bevel=0.015, rot=(-0.1, 0, 0)))
    elif sp == "rack":
        for s in (-1, 1):
            loc, _ = ray(body, (s * W * 0.33, ys(0.35), 3), (0, 0, -1))
            if loc:
                parts.append(rounded_box("rail", (0.04, L * 0.42, 0.04), (s * W * 0.33, ys(0.34), loc.z + 0.06), [M["Trim"]], bevel=0.012))
        for t in (0.22, 0.46):
            loc, _ = ray(body, (0, ys(t), 3), (0, 0, -1))
            if loc:
                parts.append(rounded_box("bar", (W * 0.7, 0.04, 0.025), (0, ys(t), loc.z + 0.085), [M["Trim"]], bevel=0.008))
        # bull bar and spare wheel
        loc, _ = ray(body, (0, -L, (d["nose"] - 0.12) * H), (0, 1, 0))
        if loc:
            parts.append(rounded_box("bullbar", (W * 0.7, 0.05, 0.05), (0, loc.y - 0.05, (d["nose"] - 0.12) * H), [M["Chrome"]], bevel=0.02))
        loc, _ = ray(body, (0, L, d["deckZ"] * H - 0.25), (0, -1, 0))
        if loc:
            spare = lathe("spare", [(0.1, -0.11), (0.3, -0.12), (0.38, -0.08), (0.38, 0.08), (0.3, 0.12), (0.1, 0.11)], [M["Tyre"]], 32)
            spare.rotation_euler = (0, 0, math.pi / 2)
            spare.location = (0, loc.y + 0.12, d["deckZ"] * H - 0.25)
            parts.append(spare)
    # hood scoop for the muscle car, side intakes for the hypercar
    if cid in ("thunder", "mammoth"):
        loc, _ = ray(body, (0, ys(0.78), 3), (0, 0, -1))
        if loc:
            parts.append(rounded_box("scoop", (W * 0.3, 0.55, 0.07), (0, ys(0.78), loc.z + 0.01), [M["Trim"]], bevel=0.03))
    if cid in ("phantom", "vortex", "stallion"):
        for s in (-1, 1):
            loc, _ = ray(body, (s * W, ys(0.4), d["sh"] * H), (-s, 0, 0))
            if loc:
                parts.append(rounded_box("intake", (0.04, 0.5, 0.16), (loc.x + s * 0.0, ys(0.4), d["sh"] * H - 0.02), [M["Grille"]], bevel=0.02))
    # headlight and tail-light units, turned to sit flush on the corners
    def unit(name, x, z, front, size, mat, glow):
        loc, nor = ray(body, (x, -L if front else L, z), (0, 1 if front else -1, 0))
        if not loc:
            return
        n = Vector((nor.x, nor.y, 0)).normalized()
        a = math.atan2(n.x, -n.y) if front else math.atan2(-n.x, n.y)
        pos = loc + nor * 0.004
        parts.append(rounded_box(name, size, pos, [mat], bevel=min(size[2], size[0]) * 0.35, rot=(0, 0, a)))
        g = rounded_box(name + "_led", (size[0] * 0.8, size[1] * 0.6, max(0.012, size[2] * 0.18)),
                        pos + nor * 0.012 + Vector((0, 0, size[2] * 0.25 if front else 0)), [glow], bevel=0.005, rot=(0, 0, a))
        parts.append(g)
    hz = (d["nose"] - 0.035) * H
    tz = (d["tail"] - 0.07) * H
    for s in (-1, 1):
        unit("headlight", s * W * 0.33, hz, True, (W * 0.2, 0.05, H * (0.075 if cid != "ridgeback" else 0.1)), M["Headlight"], M["DRL"])
        unit("taillight", s * W * 0.33, tz, False, (W * 0.24, 0.05, H * 0.06), M["Taillight"], M["Taillight"])

    # grille and lower air intake, sitting on the nose
    gz = lerp(d["c"], d["nose"], 0.62) * H
    loc, nor = ray(body, (0, -L, gz), (0, 1, 0))
    if loc:
        gw = W * (0.5 if cid in ("ridgeback", "thunder") else 0.38)
        gh = H * (0.13 if cid in ("ridgeback", "thunder") else 0.07)
        parts.append(rounded_box("grille", (gw, 0.05, gh), (0, loc.y + 0.012, gz), [M["Grille"]], bevel=min(0.03, gh / 3)))
        if cid == "ridgeback":
            for k in range(4):
                parts.append(rounded_box("slat", (gw * 0.96, 0.02, 0.012), (0, loc.y - 0.01, gz - gh * 0.35 + k * gh * 0.24), [M["Chrome"]], bevel=0.004))
    iz = lerp(d["c"], d["nose"], 0.25) * H
    loc, _ = ray(body, (0, -L, iz), (0, 1, 0))
    if loc:
        parts.append(rounded_box("intake", (W * 0.55, 0.05, H * 0.05), (0, loc.y + 0.014, iz), [M["Grille"]], bevel=0.02))
    det = join(parts, f"{cid}_Details")
    smooth_shade(det, 35)
    return det


# ------------------------------------------------------------------------------------------------ export
def materials(cid):
    return {
        "Paint": make_material("Paint", PAINT_DEFAULT[cid], metallic=0.55, rough=0.28, coat=1.0),
        "Glass": make_material("Glass", "#0b1118", metallic=0.15, rough=0.03, coat=1.0),
        "Trim": make_material("Trim", "#0d0e10", metallic=0.1, rough=0.45),
        "Underbody": make_material("Underbody", "#0a0a0a", rough=0.9),
        "Headlight": make_material("Headlight", "#b9c4cf", metallic=1.0, rough=0.04, emit="#fff6e0", emit_strength=0.0),
        "Taillight": make_material("Taillight", "#5a0000", metallic=0.2, rough=0.15, emit="#ff1a1a", emit_strength=0.8),
        "DRL": make_material("DRL", "#ffffff", rough=0.2, emit="#eef6ff", emit_strength=2.0),
        "Grille": make_material("Grille", "#121314", metallic=0.4, rough=0.5),
        "Chrome": make_material("Chrome", "#e6e9ec", metallic=1.0, rough=0.08),
        "Tyre": make_material("Tyre", "#151515", rough=0.88),
        "Rim": make_material("Rim", "#c3c7cc", metallic=1.0, rough=0.22),
        "Disc": make_material("Disc", "#77797c", metallic=0.9, rough=0.35),
        "Caliper": make_material("Caliper", "#c1121f", metallic=0.2, rough=0.35, coat=0.5),
        "Plate": make_material("Plate", "#f3f3f0", rough=0.4),
    }


def clear_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials):
        for b in list(coll):
            coll.remove(b)


def build(cid):
    clear_scene()
    d = CARS[cid]
    Md = materials(cid)
    body_mats = [Md[k] for k in ("Paint", "Glass", "Trim", "Underbody", "Headlight", "Taillight", "Grille")]
    body, tF, tR, ys, top_z = build_body(cid, d, body_mats)
    det = build_details(cid, d, Md, body, tF, tR, ys, top_z)
    objs = [body, det]
    x = d["W"] / 2 - d["tyreW"] / 2 - 0.015
    for t, axle in ((tF, "F"), (tR, "R")):
        for s, sd in ((-1, "L"), (1, "R")):
            wheel, cal = build_wheel(cid, f"Wheel_{axle}{sd}", d, Md, s * x, ys(t), s)
            objs += [wheel, cal]
    os.makedirs(OUT, exist_ok=True)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    path = os.path.join(OUT, f"{cid}.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True,
                              export_yup=True, export_materials="EXPORT")
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    print(f"[cars] {cid}: {tris:,} triangles -> {path}")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for cid in (argv or list(CARS)):
        build(cid)
