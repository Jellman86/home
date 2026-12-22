"""Things met in open space: a hauler, a wreck, an old probe, and two regrettable accidents.

Craft point along +X. One unit is one metre. Each root is a named empty the page looks up.
"""

import random
import sys
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

out = Path(__file__).parent
sys.path.insert(0, str(out))
from parts import add, boxes, lathe, materials, rods, save  # noqa: E402


def craft(name, parts):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for part in parts:
        part.parent = root
    return root


def spine(start, end, half=2.6, step=6):
    """Four longerons with square frames and diagonals."""
    items, x = [], start
    corners = [(-half, -half), (half, -half), (half, half), (-half, half)]
    for y, z in corners:
        items.append(((start, y, z), (end, y, z), 0.32))
    while x < end - 0.1:
        after = min(end, x + step)
        for k in range(4):
            a, b = corners[k], corners[(k + 1) % 4]
            items.append(((x, *a), (x, *b), 0.2))
            items.append(((x, *a), (after, *b), 0.13))
        x = after
    return items


def container(x, side, turn, material, name):
    """One freight box: ribbed, with corner castings, hung off a face of the spine."""
    w, d, h = 15.2, 8.6, 8.2
    z = 2.9 + h / 2 + 0.4
    body = [((x, side * 4.6, z), (w, d, h), turn)]
    ribs = [((x - w / 2 + 0.8 + k * 1.36, side * 4.6, z), (0.34, d + 0.34, h + 0.34), turn) for k in range(11)]
    return [
        add(name, material, boxes(body), 0.12, False),
        add(name + " ribs", material, boxes(ribs), 0, False),
    ]


def hauler(name, wreck=False):
    rng = random.Random(8)
    parts = []
    front = 62
    parts.append(add(name + " spine", "Titanium", rods(spine(-52, 18 if wreck else front), 6), 0, False))
    paints = ["Oxide", "Steel blue", "Ochre", "Ceramic", "Basalt", "Steel blue", "Oxide"]
    index = 0
    for row in range(5):
        for quarter in range(4):
            for side in (-1, 1):
                index += 1
                if quarter % 2 and side == 1:
                    continue
                x = -42 + row * 17
                offset = side if quarter % 2 == 0 else 0
                if wreck and (x > 16 or rng.random() < 0.52):
                    continue
                if not wreck and rng.random() < 0.08:
                    continue
                turn = quarter * pi / 2 + (rng.uniform(-0.12, 0.12) if wreck else 0)
                parts += container(x, offset, turn, paints[rng.randrange(7)], f"{name} box {index}")
    # Drive section: tank, shield, four bells.
    parts.append(add(name + " tank", "Ceramic", lathe([(-84, 5), (-82, 8.4), (-66, 8.4), (-62, 6), (-56, 6), (-54, 4)]), 0.2))
    parts.append(add(name + " tank bands", "Basalt", lathe([(-77, 8), (-77, 8.7), (-75.5, 8.7), (-75.5, 8)]), 0.05))
    parts.append(add(name + " tank bands aft", "Basalt", lathe([(-70, 8), (-70, 8.7), (-68.5, 8.7), (-68.5, 8)]), 0.05))
    for y, z in ((-4, -4), (4, -4), (4, 4), (-4, 4)):
        bell = add(f"{name} bell {y}{z}", "Titanium", lathe([(-96, 3.1), (-92, 2.5), (-88, 1.5), (-84, 1.2)], 28))
        bell.location = (0, y, z)
        parts.append(bell)
    fins = [((-60, s * 19, 0), (15, 22, 0.35), 0) for s in (-1, 1)]
    if wreck:
        fins = fins[:1]
    parts.append(add(name + " radiators", "Basalt", boxes(fins), 0.05, False))
    pipes = [((-67 + k * 3.5, f[0][1] - 10.6, 0.3), (-67 + k * 3.5, f[0][1] + 10.6, 0.3), 0.22) for f in fins for k in range(5)]
    parts.append(add(name + " radiator pipes", "Titanium", rods(pipes, 6)))
    if wreck:
        # Torn longerons, bent outward where the bow came off.
        torn = []
        for y, z in ((-2.6, -2.6), (2.6, -2.6), (2.6, 2.6), (-2.6, 2.6)):
            a = Vector((18, y, z))
            b = a + Vector((rng.uniform(5, 11), y * rng.uniform(0.3, 1.6), z * rng.uniform(0.3, 1.6)))
            c = b + Vector((rng.uniform(1, 6), rng.uniform(-5, 5), rng.uniform(-5, 5)))
            torn += [(a, b, 0.32), (b, c, 0.28)]
        parts.append(add(name + " torn frames", "Titanium", rods(torn, 6)))
        parts.append(add(name + " beacon", "Amber", boxes([((-60, 0, 8.9), (1.1, 1.1, 1.1), 0)]), 0.1, False))
        return craft(name, parts)
    parts.append(add(name + " collar", "Basalt", lathe([(60, 3), (61, 6.6), (65, 6.6), (66, 5.6)]), 0.1))
    parts.append(add(name + " cab", "Ceramic", lathe([(65, 5.4), (66, 6.2), (80, 6.2), (86, 4.6), (89, 2.6), (89.6, 1)]), 0.1))
    parts.append(add(name + " cab stripe", "Oxide", lathe([(68, 6), (68, 6.35), (70.5, 6.35), (70.5, 6)]), 0.04))
    lit = [((74 + k * 1.7, 0, 6.18), (0.8, 0.8, 0.12), q * pi / 6) for q in range(12) for k in range(3) if (q * 5 + k * 3) % 7 < 4]
    parts.append(add(name + " windows", "Amber", boxes(lit), 0, False))
    mast = [((72, 0, 6), (72, 0, 17), 0.22), ((72, -3, 14), (72, 3, 14), 0.14), ((72, -2, 16), (72, 2, 16), 0.14)]
    parts.append(add(name + " mast", "Titanium", rods(mast, 6)))
    return craft(name, parts)


def probe():
    """A close cousin of Voyager: 3.7 m dish, ten-sided bus, three booms."""
    parts = []
    dish = [(1.02 * (r / 1.85) ** 2 * 0.62, r) for r in (0.12, 0.4, 0.7, 1.0, 1.3, 1.6, 1.85)]
    back = [(x - 0.05, r) for x, r in reversed(dish)]
    parts.append(add("Dish", "Ceramic", lathe(dish + back, 56)))
    legs = [((0.45, 1.25 * cos(a), 1.25 * sin(a)), (1.5, 0.14 * cos(a), 0.14 * sin(a)), 0.02) for a in (0.3, 0.3 + 2 * pi / 3, 0.3 + 4 * pi / 3)]
    parts.append(add("Feed legs", "Titanium", rods(legs)))
    parts.append(add("Feed", "Ceramic", lathe([(1.4, 0.2), (1.5, 0.26), (1.56, 0.2)], 24)))
    parts.append(add("Bus", "Basalt", lathe([(-0.75, 0.86), (-0.75, 0.9), (-0.28, 0.9), (-0.28, 0.86)], 10), 0.01, False))
    louvres = [((-0.52, 0, 0.88), (0.34, 0.36, 0.03), 2 * pi * (k + 0.5) / 10) for k in range(0, 10, 2)]
    parts.append(add("Louvres", "Titanium", boxes(louvres), 0.005, False))
    parts.append(add("Foil", "Foil", lathe([(-0.26, 0.7), (-0.1, 0.42), (0, 0.3)], 10), 0, False))

    def record(bm):
        turn = Matrix.Rotation(2 * pi * 1.5 / 10, 4, "X")
        bmesh.ops.create_cone(bm, segments=40, radius1=0.17, radius2=0.17, depth=0.03, cap_ends=True, matrix=turn @ Matrix.Translation((-0.52, 0, 0.9)))

    parts.append(add("Golden record", "Gold", record, 0, False))
    # Magnetometer boom: a long triangular truss.
    truss, n = [], 26
    start, reach = Vector((-0.55, 0.85, 0.1)), Vector((-0.12, 0.98, 0.16)).normalized()
    u = reach.cross(Vector((1, 0, 0))).normalized()
    v = reach.cross(u)
    ring = [[start + reach * (k * 0.5) + (u * cos(a) + v * sin(a)) * 0.11 for a in (0, 2 * pi / 3, 4 * pi / 3)] for k in range(n + 1)]
    for a, b in zip(ring, ring[1:]):
        for k in range(3):
            truss += [(a[k], b[k], 0.011), (a[k], b[(k + 1) % 3], 0.007), (b[k], b[(k + 1) % 3], 0.007)]
    parts.append(add("Magnetometer boom", "Titanium", rods(truss, 4), 0, False))
    arms = [((-0.5, -0.8, 0.2), (-0.62, -2.3, 0.55), 0.035), ((-0.5, -0.8, -0.2), (-0.62, -2.3, 0.45), 0.03), ((-0.5, 0.1, -0.85), (-0.6, 0.25, -3), 0.04)]
    parts.append(add("Booms", "Titanium", rods(arms)))
    parts.append(add("Instruments", "Foil", boxes([((-0.62, -2.45, 0.5), (0.5, 0.42, 0.5), 0), ((-0.3, -2.2, 0.62), (0.7, 0.2, 0.2), 0), ((-0.62, -1.7, 0.42), (0.28, 0.3, 0.34), 0)]), 0.03, False))

    def generators(bm):
        for k in range(3):
            matrix = Matrix.Translation((-0.62, 0.27 + k * 0.045, -3.25 - k * 0.56))
            bmesh.ops.create_cone(bm, segments=16, radius1=0.2, radius2=0.2, depth=0.5, cap_ends=True, matrix=matrix)
            for f in range(6):
                spin = Matrix.Rotation(f * pi / 3, 4, "Z")
                bmesh.ops.create_cube(bm, size=1, matrix=matrix @ spin @ Matrix.Translation((0.24, 0, 0)) @ Matrix.Diagonal((0.12, 0.015, 0.46, 1)))

    parts.append(add("Generators", "Basalt", generators, 0, False))
    return craft("Probe", parts)


def loft(sections, sides=36):
    """Join elliptical sections (x, half width, half height, centre height) along X."""

    def build(bm):
        rings = []
        for x, w, h, c in sections:
            rings.append([bm.verts.new((x, w * cos(a), c + h * sin(a))) for a in [2 * pi * k / sides for k in range(sides)]])
        for a, b in zip(rings, rings[1:]):
            for k in range(sides):
                bm.faces.new((a[k], b[k], b[(k + 1) % sides], a[(k + 1) % sides]))
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    return build


def blade(outline, thickness, place):
    """A flat fin with a rounded cross section, built from an outline in X and Y."""

    def build(bm):
        middle = sum((Vector((*p, 0)) for p in outline), Vector()) / len(outline)
        edge = [bm.verts.new(place @ Vector((*p, 0))) for p in outline]
        for s in (1, -1):
            inner = [bm.verts.new(place @ (middle.lerp(Vector((*p, 0)), 0.62) + Vector((0, 0, s * thickness)))) for p in outline]
            for k in range(len(outline)):
                bm.faces.new((edge[k], edge[(k + 1) % len(edge)], inner[(k + 1) % len(edge)], inner[k]))
            bm.faces.new(inner)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    return build


def whale():
    body = [
        (8.05, 0.35, 0.5, 0.35), (7.9, 0.85, 1.15, 0.33), (7.4, 1.22, 1.6, 0.25), (6, 1.42, 1.82, 0.15), (4, 1.55, 1.9, 0.02),
        (2, 1.7, 1.9, -0.05), (0, 1.72, 1.8, 0), (-2, 1.45, 1.5, 0.08), (-4, 1.02, 1.1, 0.15), (-5.6, 0.6, 0.74, 0.2), (-6.8, 0.3, 0.45, 0.22), (-7.5, 0.16, 0.22, 0.22),
    ]
    parts = [add("Whale body", "Whale", loft(body))]
    jaw = [(6.7, 0.12, 0.1, -1.72), (6.3, 0.24, 0.17, -1.76), (4.6, 0.36, 0.25, -1.86), (3, 0.6, 0.36, -1.72), (1.6, 0.85, 0.4, -1.5)]
    parts.append(add("Whale jaw", "Whale belly", loft(jaw, 20)))
    belly = [(2.4, 0.9, 0.3, -1.68), (0.5, 1.15, 0.45, -1.46), (-1.5, 0.95, 0.42, -1.12), (-3.2, 0.5, 0.25, -0.82)]
    parts.append(add("Whale belly", "Whale belly", loft(belly, 24)))
    fluke = [(-7.1, 0), (-7.4, 0.9), (-8.3, 2), (-9.5, 2.7), (-9.2, 1.7), (-8.7, 0.7), (-8.4, 0)]
    for s in (-1, 1):
        parts.append(add(f"Fluke {s}", "Whale", blade([(x, y * s) for x, y in fluke], 0.13, Matrix.Translation((0, 0, 0.22)))))
        flipper = [(3, 0), (2.2, 0.9), (1.2, 1.7), (0.7, 1.7), (1, 0.8), (1.5, 0)]
        lie = Matrix.Translation((0, s * 1.35, -0.95)) @ Matrix.Rotation(-s * 0.6, 4, "X")
        parts.append(add(f"Flipper {s}", "Whale", blade([(x, y * s) for x, y in flipper], 0.13, lie)))

    def eyes(bm):
        for s in (-1, 1):
            bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.13, matrix=Matrix.Translation((3.5, s * 1.5, -0.62)))

    parts.append(add("Whale eyes", "Basalt", eyes))
    hump = [(-1.6, 0.1, 0.1, 1.35), (-2.3, 0.22, 0.36, 1.42), (-3, 0.2, 0.26, 1.28), (-3.8, 0.1, 0.1, 1.05)]
    parts.append(add("Whale hump", "Whale", loft(hump, 16)))
    return craft("Whale", parts)


def petunias():
    rng = random.Random(42)
    parts = [add("Pot", "Terracotta", lathe([(-0.62, 0.42), (-0.6, 0.5), (-0.2, 0.82), (0.2, 0.98), (0.24, 1.08), (0.4, 1.08), (0.42, 0.98), (0.3, 0.9)], 40), 0.01)]
    leaves, flowers = [], []
    for k in range(210):
        a, r = rng.uniform(0, 2 * pi), 0.98 * rng.random() ** 0.5
        base = Vector((0.36 + 0.5 * (1 - r * r) + rng.uniform(0, 0.12), r * cos(a), r * sin(a)))
        out_ = Vector((0.75, base.y, base.z)).normalized()
        (flowers if k % 7 == 0 else leaves).append((base, out_))

    def leaf(bm):
        for base, up in leaves:
            matrix = Matrix.Translation(base) @ up.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Rotation(rng.uniform(0, 6), 4, "Z")
            pts = [bm.verts.new(matrix @ Vector(p)) for p in ((0, 0, 0), (0.12, 0.13, 0.06), (0, 0.36, 0.02), (-0.12, 0.13, 0.06))]
            bm.faces.new(pts)

    def flower(bm):
        for base, up in flowers:
            matrix = Matrix.Translation(base + up * 0.06) @ up.to_track_quat("Z", "Y").to_matrix().to_4x4()
            rings = []
            for r, z in ((0.03, 0), (0.06, 0.12), (0.2, 0.2)):
                rings.append([bm.verts.new(matrix @ Vector((r * (1 + (0.14 * cos(5 * a) if r > 0.1 else 0)) * cos(a), r * (1 + (0.14 * cos(5 * a) if r > 0.1 else 0)) * sin(a), z))) for a in [2 * pi * q / 20 for q in range(20)]])
            for one, two in zip(rings, rings[1:]):
                for q in range(20):
                    bm.faces.new((one[q], one[(q + 1) % 20], two[(q + 1) % 20], two[q]))

    parts += [add("Leaves", "Leaf", leaf), add("Petunias", "Petunia", flower)]
    parts.append(add("Soil", "Basalt", lathe([(0.28, 0.02), (0.29, 0.92), (0.3, 0.92), (0.31, 0.02)], 30)))
    return craft("Bowl", parts)


for name in ("Leaf", "Petunia"):
    materials[name].use_backface_culling = False
hauler("Hauler")
hauler("Derelict", True)
probe()
whale()
petunias()
save(out / "Traffic.blend")
bpy.ops.export_scene.gltf(filepath=str(out / "raw-traffic.glb"), export_format="GLB", export_apply=True)

if "--proof" in sys.argv:
    folder = Path(sys.argv[sys.argv.index("--proof") + 1])
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 800, 500
    scene.world = bpy.data.worlds.new("Proof")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.12, 0.14, 0.18, 1)
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.7, 0.2, 0.6)
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    for ob in (sun, camera):
        scene.collection.objects.link(ob)
    scene.camera = camera
    roots = [ob for ob in scene.objects if ob.type == "EMPTY"]
    for root, reach in zip(roots, (190, 170, 9, 21, 3.4)):
        for ob in scene.objects:
            if ob.type == "MESH":
                ob.hide_render = ob.parent != root
        at = Vector((0.75, -1, 0.5)).normalized() * reach * 1.35
        camera.data.clip_end = 1000
        camera.location = at
        camera.rotation_euler = (-at).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"proof-{root.name}.png")
        bpy.ops.render.render(write_still=True)
