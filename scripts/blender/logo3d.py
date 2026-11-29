"""
AlEmara logo in 3D (Blender, headless).

Geometry is built from the exact vector trace of the logo (assets-src/logo/logo-shapes.json),
so every crescent, capital slab and flute matches the original artwork. Each shape becomes an
extruded, edge-bevelled solid; the front faces carry the logo's own colour field as texture,
so the final front view reads exactly like the logo.

The script renders an "assembly" sequence (rings sweep in, flutes rise, capital slabs settle,
the whole mark turns from a 3/4 view to face the camera) as transparent PNG frames.

Run:
  blender -b --factory-startup -P scripts/blender/logo3d.py -- <frames> <size> <samples>
"""
import json
import math
import os
import re
import sys

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SHAPES = os.path.join(ROOT, "assets-src", "logo", "logo-shapes.json")
COLOR_FIELD = os.path.join(ROOT, "assets-src", "logo", "color-field.png")
OUT_DIR = os.path.join(ROOT, "assets-src", "logo3d")
os.makedirs(OUT_DIR, exist_ok=True)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
FRAMES = int(argv[0]) if len(argv) > 0 else 72
SIZE = int(argv[1]) if len(argv) > 1 else 1000
SAMPLES = int(argv[2]) if len(argv) > 2 else 96
ONLY = int(argv[3]) if len(argv) > 3 else None  # render a single frame (preview)

# logo space (px) -> Blender units, centred on the outer crescent's circle
S = 0.01
CX, CY = 301.6, 266.9
LOGO_W, LOGO_H = 600.0, 617.0


def to_bl(x, y):
    return Vector(((x - CX) * S, -(y - CY) * S, 0.0))


# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- svg path -> bezier nodes
TOKEN = re.compile(r"[MLCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?")


def parse_path(d):
    """Returns a list of closed subpaths, each a list of nodes {co, hl, hr} in Blender units."""
    toks = TOKEN.findall(d)
    i = 0
    subpaths, nodes, cmd = [], None, None

    def num():
        nonlocal i
        v = float(toks[i]); i += 1
        return v

    def lin(a, b, f):
        return a + (b - a) * f

    while i < len(toks):
        t = toks[i]
        if t in "MLCZ":
            cmd = t; i += 1
            if cmd == "Z":
                if nodes:
                    first, last = nodes[0], nodes[-1]
                    if (first["co"] - last["co"]).length < 1e-5:
                        first["hl"] = last["hl"]
                        nodes.pop()
                    else:
                        last["hr"] = lin(last["co"], first["co"], 1 / 3)
                        first["hl"] = lin(first["co"], last["co"], 1 / 3)
                    subpaths.append(nodes)
                nodes = None
            continue
        if cmd == "M":
            nodes = [{"co": to_bl(num(), num()), "hl": None, "hr": None}]
            cmd = "L"  # implicit lineto after moveto
        elif cmd == "L":
            p = to_bl(num(), num())
            prev = nodes[-1]
            prev["hr"] = lin(prev["co"], p, 1 / 3)
            nodes.append({"co": p, "hl": lin(p, prev["co"], 1 / 3), "hr": None})
        elif cmd == "C":
            c1 = to_bl(num(), num()); c2 = to_bl(num(), num()); p = to_bl(num(), num())
            nodes[-1]["hr"] = c1
            nodes.append({"co": p, "hl": c2, "hr": None})
    for sp in subpaths:
        for n in sp:
            n["hl"] = n["hl"] if n["hl"] is not None else n["co"].copy()
            n["hr"] = n["hr"] if n["hr"] is not None else n["co"].copy()
    return subpaths


# ---------------------------------------------------------------- material (logo colour field)
img = bpy.data.images.load(COLOR_FIELD)
img.colorspace_settings.name = "sRGB"


def make_material(name, centre):
    """Principled lacquer whose base colour is the logo colour field, mapped from the object's
    local XY (origin at `centre`) back to logo pixel space."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "EXTEND"
    tex.interpolation = "Cubic"
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.vector_type = "POINT"
    # u = (x_local + cx_obj)/(W*S) + CX/W ; v = (y_local + cy_obj)/(H*S) + 1 - CY/H
    mapping.inputs["Scale"].default_value = (1 / (LOGO_W * S), 1 / (LOGO_H * S), 1)
    mapping.inputs["Location"].default_value = (
        centre.x / (LOGO_W * S) + CX / LOGO_W,
        centre.y / (LOGO_H * S) + 1 - CY / LOGO_H,
        0,
    )
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    # a little self-illumination keeps the brand colours true in the shadows
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.12
    bsdf.inputs["Roughness"].default_value = 0.24
    bsdf.inputs["Metallic"].default_value = 0.05
    bsdf.inputs["Coat Weight"].default_value = 0.85
    bsdf.inputs["Coat Roughness"].default_value = 0.06
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


# ---------------------------------------------------------------- build pieces
data = json.load(open(SHAPES))
rig = bpy.data.objects.new("LogoRig", None)
scene.collection.objects.link(rig)

pieces = []
for idx, s in enumerate(data["shapes"]):
    group = s["group"]
    if group not in ("ring", "column", "flute"):
        continue
    subpaths = parse_path(s["d"])
    allpts = [n["co"] for sp in subpaths for n in sp]
    lo = Vector((min(p.x for p in allpts), min(p.y for p in allpts), 0))
    hi = Vector((max(p.x for p in allpts), max(p.y for p in allpts), 0))
    centre = (lo + hi) / 2

    cu = bpy.data.curves.new(f"{group}{idx}", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.resolution_u = 32
    depth = 0.075 if group == "ring" else 0.11
    cu.extrude = depth
    cu.bevel_mode = "ROUND"
    cu.bevel_depth = 0.006  # thin rounded edge (0.6 px in logo space): catches light, keeps the outline
    cu.bevel_resolution = 4
    for sp in subpaths:
        spline = cu.splines.new("BEZIER")
        spline.bezier_points.add(len(sp) - 1)
        for bp, n in zip(spline.bezier_points, sp):
            bp.handle_left_type = bp.handle_right_type = "FREE"
            bp.co = n["co"] - centre
            bp.handle_left = n["hl"] - centre
            bp.handle_right = n["hr"] - centre
        spline.use_cyclic_u = True
        spline.use_smooth = True
    ob = bpy.data.objects.new(cu.name, cu)
    scene.collection.objects.link(ob)
    ob.parent = rig
    z = 0.0 if group == "ring" else 0.06  # the column stands slightly proud of the rings
    ob.location = (centre.x, centre.y, z)
    ob.data.materials.append(make_material(f"mat_{cu.name}", centre))
    pieces.append({"ob": ob, "group": group, "rest": ob.location.copy(), "bbox": s["bbox"]})

rings = sorted([p for p in pieces if p["group"] == "ring"], key=lambda p: p["bbox"][2])  # inner first
flutes = sorted([p for p in pieces if p["group"] == "flute"], key=lambda p: abs(p["bbox"][0] + p["bbox"][2] / 2 - CX))
capital = sorted([p for p in pieces if p["group"] == "column"], key=lambda p: -p["bbox"][1])  # bottom-up

# ---------------------------------------------------------------- camera + light
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 85
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (0, -0.25, 14.6)
cam.rotation_euler = (0, 0, 0)
scene.camera = cam


def area(name, loc, power, size, color):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = power
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    direction = Vector((0, 0, 0)) - Vector(loc)
    lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


area("Key", (-6, 7, 10), 1300, 6, (1.0, 0.97, 0.93))
area("Fill", (8, -3, 9), 450, 8, (0.85, 0.92, 1.0))
area("Rim", (4, 6, -6), 1800, 5, (0.35, 0.8, 1.0))
area("Top", (0, 10, 2), 350, 10, (1, 1, 1))

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wn = world.node_tree
env = wn.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(os.path.join(bpy.utils.system_resource("DATAFILES", path="studiolights/world"), "studio.exr"))
bg = wn.nodes["Background"]
bg.inputs["Strength"].default_value = 0.35
wn.links.new(env.outputs["Color"], bg.inputs["Color"])

# ---------------------------------------------------------------- render settings
r = scene.render
try:
    r.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dev_type in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            if any(d.type == dev_type for d in prefs.devices):
                break
        except Exception:
            continue
    for d in prefs.devices:
        d.use = d.type != "CPU"
    scene.cycles.device = "GPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    print("render: CYCLES", prefs.compute_device_type, [d.name for d in prefs.devices if d.use])
except Exception as e:  # pragma: no cover
    print("cycles unavailable, using EEVEE:", e)
    r.engine = "BLENDER_EEVEE"
r.resolution_x = r.resolution_y = SIZE
r.film_transparent = True
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
r.image_settings.color_depth = "8"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"


# ---------------------------------------------------------------- animation (evaluated per frame)
def clamp(v):
    return max(0.0, min(1.0, v))


def ease_out_cubic(t):
    return 1 - (1 - t) ** 3


def ease_out_quart(t):
    return 1 - (1 - t) ** 4


def ease_in_out(t):
    return t * t * (3 - 2 * t)


def ease_out_back(t, s=1.25):
    t -= 1
    return 1 + (s + 1) * t ** 3 + s * t ** 2


def pose(t):
    turn = 1 - ease_in_out(clamp(t / 0.9))
    rig.rotation_euler = (math.radians(-12) * turn, math.radians(36) * turn, 0)

    for i, p in enumerate(rings):
        k = ease_out_cubic(clamp((t - 0.02 - i * 0.08) / 0.42))
        ob, rest = p["ob"], p["rest"]
        ob.hide_render = k <= 0.001
        sign = 1 if i == 0 else -1
        # sweep around the logo centre (rings are offset from the rig origin by their centre)
        ang = math.radians(115) * sign * (1 - k)
        c, s_ = math.cos(ang), math.sin(ang)
        ob.location = (rest.x * c - rest.y * s_, rest.x * s_ + rest.y * c, rest.z - 0.9 * (1 - k))
        ob.rotation_euler = (0, 0, ang)
        sc = 0.75 + 0.25 * k
        ob.scale = (sc, sc, sc)

    for i, p in enumerate(flutes):
        k = ease_out_quart(clamp((t - 0.24 - i * 0.045) / 0.26))
        ob, rest = p["ob"], p["rest"]
        ob.hide_render = k <= 0.001
        ob.location = (rest.x, rest.y - 1.3 * (1 - k), rest.z)
        ob.scale = (1, max(0.001, k), 1)

    for i, p in enumerate(capital):
        k = clamp((t - 0.46 - i * 0.065) / 0.22)
        e = ease_out_back(k) if k > 0 else 0
        ob, rest = p["ob"], p["rest"]
        ob.hide_render = k <= 0.001
        ob.location = (rest.x, rest.y + 1.2 * (1 - e), rest.z + 0.7 * (1 - e))
        ob.rotation_euler = (0, 0, math.radians(10) * (1 - e) * (1 if i % 2 else -1))
        sx = 0.55 + 0.45 * min(1, e)
        ob.scale = (sx, 1, 1)


frames = [ONLY] if ONLY is not None else range(FRAMES)
for f in frames:
    t = f / (FRAMES - 1)
    pose(t)
    r.filepath = os.path.join(OUT_DIR, f"f_{f + 1:04d}.png")
    bpy.ops.render.render(write_still=True)
    print(f"frame {f + 1}/{FRAMES}", flush=True)
print("DONE")
