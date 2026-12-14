import random
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

out = Path(__file__).parent
assert bpy.app.background, "Run in background mode to protect the open Blender scene"
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(33)
mats = []
for name, rgb in [
    ("Basalt", "242931"),
    ("Titanium", "818383"),
    ("Ceramic", "c2c0b3"),
    ("Shadow", "0d1016"),
    ("Oxide", "994520"),
    ("Silicon", "1e3046"),
    ("Amber", "ffd294"),
    ("Drive", "95dfff"),
    ("Signal", "ff3920"),
]:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    col = tuple((int(rgb[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
    p.inputs["Base Color"].default_value = col
    m.diffuse_color = col
    p.inputs["Metallic"].default_value = {
        "Titanium": 0.8,
        "Silicon": 0.62,
        "Ceramic": 0.08,
    }.get(name, 0.32)
    p.inputs["Roughness"].default_value = {
        "Titanium": 0.33,
        "Silicon": 0.21,
        "Ceramic": 0.59,
    }.get(name, 0.74)
    m.use_backface_culling = True
    if len(mats) > 5:
        p.inputs["Emission Color"].default_value = col
        p.inputs["Emission Strength"].default_value = 0.36 if name == "Amber" else 2.1
    mats.append(m)
bm = bmesh.new()


def shrink(x, y, ratio, start):
    for v in list(bm.verts)[start:]:
        v.co = Vector((x, y, 0)) + (v.co - Vector((x, y, 0))) * ratio


def finish(name):
    global bm
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    bm = bmesh.new()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    for m in mats:
        mesh.materials.append(m)


def paint(vs, m):
    for v in vs:
        for f in v.link_faces:
            f.material_index = m


def box(x, y, z, w, d, h, m=0, a=0):
    mat = (
        Matrix.Translation((x, y, z))
        @ Matrix.Rotation(a, 4, "X")
        @ Matrix.Diagonal((w, d, h, 1))
    )
    paint(bmesh.ops.create_cube(bm, size=1, matrix=mat)["verts"], m)


def rod(a, b, r, m=1, r2=None, n=12):
    a, b = Vector(a), Vector(b)
    v = b - a
    mat = (
        Matrix.Translation((a + b) / 2) @ v.to_track_quat("Z", "Y").to_matrix().to_4x4()
    )
    paint(
        bmesh.ops.create_cone(
            bm,
            segments=n,
            radius1=r,
            radius2=r if r2 == None else r2,
            depth=v.length,
            cap_ends=True,
            matrix=mat,
        )["verts"],
        m,
    )


def axis(x, X, r, m=0, r2=None):
    rod((x, 0, 0), (X, 0, 0), r, m, r2, 40)


axis(-8, 9, 0.74)
axis(-7.6, -5, 1.28, 1)
axis(7.6, 8.8, 1.57, 1, 1.1)
axis(8.8, 9.2, 1.12, 0, 0.78)
for j in range(6):
    a = j * pi / 3
    y, z = cos(a) * 0.83, sin(a) * 0.83
    for x, X, r, R, m in [
        (-9.5, -8.4, 0.44, 0.23, 0),
        (-8.4, -7.4, 0.29, 0.44, 1),
        (-9.52, -9.5, 0.35, 0.35, 7),
    ]:
        rod((x, y, z), (X, y, z), r, m, R, 20)
    for k in range(5):
        rod((-9.45 + k * 0.19, y, z), (-9.4 + k * 0.19, y, z), 0.46 - k * 0.037, 1)
for j in range(10):
    a = j * pi / 5
    y, z = cos(a), sin(a)
    rod((-6, y, z), (-1, y, z), 0.12)
    for k in range(6):
        rod(
            (-6 + k * 0.85, y, z),
            (-5.15 + k * 0.85, cos(a + 0.63), sin(a + 0.63)),
            0.045,
        )
for i in range(19):
    a = i * pi * 2 / 19
    box(
        -6.29,
        1.29 * cos(a),
        1.29 * sin(a),
        2.09,
        0.07,
        0.36,
        random.choice([0, 0, 1, 2]),
        a,
    )
    rod(
        (-7.55, 1.36 * cos(a), 1.36 * sin(a)),
        (-5.1, 1.36 * cos(a), 1.36 * sin(a)),
        0.041,
        1,
        n=6,
    )
for x in [-7.48, -7.32, -6.95, -5.66, -5.48]:
    axis(x, x + 0.082, 1.43, 0)
finish("Propulsion and keel")
for j in range(40):
    a = 2 * pi * j / 40

    def tile(x, r, w, d, h, m, a=a):
        box(x, -cos(a) * r, -sin(a) * r, w, d, h, m, a)

    tile(-4, 2.74, 2.1, 0.72, 0.44, 0)
    tile(-4, 3.14, 1.87, 0.1, 0.465, random.choice([1, 1, 2, 0]))
    for x in [-5.1, -2.9]:
        tile(x, 2.8, 0.15, 0.77, 0.445, 1)
        tile(x, 3.46, 0.065, 0.08, 0.546, 2)
        tile(x, 2.65, 0.16, 0.12, 0.28, 3)
        if j % 5 == 0:
            tile(x, 2, 0.24, 3, 0.21, 1)
    for k in range(6):
        tile(-4.78 + k * 0.31, 3.207, 0.24, 0.04, 0.33, random.choice([0, 1, 1, 2]))
    if j % 2 == 0:
        tile(-4.85, 3.245, 0.08, 0.045, 0.24, 6)
    for edge in [-1, 1]:
        for lane in range(4):
            tile(edge * 0.12 - 4 + lane * 0.018, 3.237, 0.009, 0.016, 0.41, 1)
        if j % 4 == 0:
            tile(-4 + edge * 0.63, 3.239, 0.14, 0.045, 0.28, 4)
finish("Rotary habitat")
for sign in [-1, 1]:
    rod((-1.54, 0, 0), (-1.54, 0, sign * 6.2), 0.09, 1)
    for side in [-1, 1]:
        x = -1.54 + side * 0.62
        for k in range(4):
            z = sign * (1.91 + k * 1.25)
            box(x, 0, z, 1.1, 0.075, 1.2, 5)
            for l in range(7):
                box(x, -0.043, z - 0.59 + l * 0.196, 1.1, 0.012, 0.014, 1)
            for l in range(4):
                box(x - 0.54 + l * 0.36, -0.046, z, 0.018, 0.016, 1.2, 1)
finish("Orthogonal photovoltaic wings")
for j, x in enumerate([0.8, 3.53, 6.26]):
    axis(x - 1.36, x + 1.36, 0.77, 0)
    for k in range(20):
        a = k * pi / 10
        if min(k, 20 - k) > 1:
            box(
                x,
                -1.49 * cos(a),
                -1.49 * sin(a),
                2.49,
                0.13,
                0.44,
                random.choice([1, 1, 2]),
                a,
            )
            box(x + 0.76, -1.58 * cos(a), -1.58 * sin(a), 0.15, 0.07, 0.44, 4, a)
    for s in [-1, 1]:
        axis(x + s * 1.28 - 0.06, x + s * 1.28 + 0.06, 1.61, 1)
        box(x, -1.43, s * 0.83, 2.43, 0.394, 0.4, 1)
        box(x + s * 1.11, -1.52, 0, 0.28, 0.35, 1.36, 1)
        box(x, -1.69, s * 0.59, 2.11, 0.1, 0.095, 2)
        box(x + s * 0.995, -1.69, 0, 0.09, 0.1, 1.14, 2)
        for i in range(14):
            X = x - 1.12 + i * 0.17
            box(
                X,
                -1.65,
                s * 0.84,
                0.155,
                random.uniform(0.03, 0.11),
                random.uniform(0.19, 0.35),
                random.choice([0, 1, 1, 2]),
            )
            if i % 3 == 0:
                box(X, -1.717, s * 0.86, 0.077, 0.02, 0.022, 6)
        for i in range(24):
            box(
                x + random.uniform(-1.12, 1.12),
                random.uniform(-1.16, -1.08),
                s * random.uniform(1.18, 1.26),
                random.uniform(0.06, 0.39),
                0.17,
                0.13,
                random.choice([0, 1, 2]),
            )
    # Open pressure bay with a solid bulkhead behind the deck
    box(x, -0.82, 0, 2.43, 0.08, 1.58, 0)
    for s in [-1, 1]:
        box(x + s * 1.06, -1.19, 0, 0.14, 0.73, 1.55, 0)
        box(x, -1.16, s * 0.62, 2.14, 0.85, 0.12, 0)
    for sign in [-1, 1]:
        box(x, -1.552, sign * 0.383, 2.08, 0.145, 0.49, 1)
        box(x + sign * 0.63, -1.552, 0, 0.83, 0.145, 0.28, 1)
    for k in range(13):
        X = x + (k - 6) * 0.155
        for sign in [-1, 1]:
            box(X, -1.631, sign * 0.38, 0.147, 0.026, 0.45, random.choice([0, 1, 1, 2]))
            for l in range(3):
                box(
                    X + l * 0.043 - 0.043,
                    -1.65,
                    sign * 0.31,
                    0.013,
                    0.017,
                    0.009,
                    random.choice([3, 3, 3, 3, 3, 6]),
                )
            box(X, -1.652, sign * 0.49, 0.15, 0.025, 0.023, 0)
        if abs(k - 6) > 1:
            box(X, -1.637, 0, 0.146, 0.028, 0.286, random.choice([0, 1, 1]))
    # 20.22 model units span 500 m. Service bays have a 1.32 x 0.75 m viewing port.
    for side in [-1, 1]:
        box(x + side * 0.0415, -1.627, 0, 0.027, 0.026, 0.066, 0)
        box(x, -1.627, side * 0.024, 0.057, 0.026, 0.016, 1)
        for n in range(7):
            box(x + side * 0.030, -1.644, 0.015 - n * 0.005, 0.003, 0.003, 0.002, 1)
        for n in range(8):
            box(
                x - 0.022 + n * 0.006,
                -1.643,
                side * 0.021,
                0.005,
                0.002,
                0.003,
                1 if n != 1 else 4,
            )
        for n in range(20):
            X = x + side * (0.072 + n * 0.049)
            box(X, -1.654, 0.13, 0.047, 0.01, 0.009, 0)
            box(X, -1.654, -0.13, 0.047, 0.01, 0.009, 1)
            if n % 3 == 0:
                box(X, -1.662, 0.13, 0.005, 0.005, 0.004, 6)
        for n in range(6):
            box(x + side * 0.103, -1.646, n * 0.018 - 0.051, 0.054, 0.008, 0.014, 0)
        for h in [-0.08, 0.08]:
            rod(
                (x + side * 0.066, -1.651, h),
                (x + side * 0.97, -1.651, h),
                0.0045,
                1,
                n=6,
            )
    for side in [-1, 1]:
        box(x + side * 0.146, -1.589, 0, 0.18, 0.105, 0.279, 1)
        box(x, -1.589, side * 0.087, 0.112, 0.105, 0.11, 0)
        for n in range(8):
            box(
                x + side * 0.060,
                -1.645,
                0.031 - n * 0.009,
                0.006,
                0.005,
                0.006,
                2 if n == 0 else 0,
            )
        for n in range(6):
            box(x - 0.046 + n * 0.018, -1.644, side * 0.042, 0.016, 0.008, 0.009, 1)
        box(x, -1.646, side * 0.07, 0.101, 0.005, 0.002, 4)
    start = len(bm.verts)
    for sign in [-1, 1]:
        box(x, -1.69, sign * 0.59, 2.11, 0.1, 0.095, 2)
        box(x + sign * 0.995, -1.69, 0, 0.09, 0.1, 1.14, 2)
        box(x + sign * 1.047, -1.54, 0, 0.15, 0.26, 1.28, 0)
        box(x, -1.54, sign * 0.60, 2.11, 0.26, 0.10, 0)
    shrink(x, -1.64, 0.028, start)
    finish(["Media", "Aviary", "Garden"][j])
for x in [7.8, 8.3, 8.6]:
    rod((x, 0, 1), (x, 0, 2.45 + (x - 8)), 0.031)
box(8.6, 0, 3.05, 0.055, 0.055, 0.065, 8)
axis(9, 10.7, 0.046, 2)
finish("Communications")
x = 8.34
box(x, -1.51, 0, 1.43, 0.36, 1.08, 0)
box(x, -1.7, 0, 1.21, 0.04, 0.81, 3)
for s in (-1, 1):
    box(x, -1.74, 0.448 * s, 1.39, 0.13, 0.085, 1)
    box(x + s * 0.647, -1.74, 0, 0.087, 0.13, 0.834, 1)
    for j in range(8):
        box(x - 0.47 + j * 0.13, -1.814, s * 0.45, 0.089, 0.02, 0.034, 0)
    for k in (-1, 1):
        rod(
            (x + s * 0.65, -1.79, k * 0.446), (x + s * 0.65, -1.83, k * 0.446), 0.024, 3
        )
for j in range(3):
    box(x - 0.48 + j * 0.083, -1.821, -0.451, 0.05, 0.01, 0.016, 6)
shrink(x, -1.59, 0.11, 0)
box(x, -1.43, 0, 0.166, 0.263, 0.133, 0)
finish("Service console")
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "Meridian.blend"))
bpy.ops.export_scene.gltf(filepath=str(out / "raw.glb"), export_format="GLB")
