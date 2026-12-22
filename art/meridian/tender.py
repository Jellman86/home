"""Supply craft that docks when a project ships a release. One unit is one metre."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

out = Path(__file__).parent
sys.path.insert(0, str(out))
from parts import add, boxes, lathe, rods, save  # noqa: E402

add("Pressure hull", "Ceramic", lathe([(-3.1, 1.5), (-3, 1.62), (1.6, 1.62), (1.7, 1.58), (3, 1.02), (3.1, 0.92)]), 0.03)
add("Bands", "Basalt", lathe([(-1.02, 1.5), (-1.02, 1.67), (-0.8, 1.67), (-0.8, 1.5)]), 0.02)
add("Forward band", "Oxide", lathe([(1.12, 1.5), (1.12, 1.66), (1.42, 1.66), (1.42, 1.5)]), 0.02)
add("Docking ring", "Titanium", lathe([(3.05, 0.95), (3.1, 0.98), (3.42, 0.98), (3.46, 0.9), (3.46, 0.7), (3.3, 0.68)]), 0.02)
add("Service module", "Basalt", lathe([(-4.9, 1.1), (-4.8, 1.3), (-3.15, 1.3), (-3.1, 1.2)]), 0.03)
add("Engine", "Titanium", lathe([(-6, 0.78), (-5.75, 0.66), (-5.3, 0.42), (-4.9, 0.36)]))
fins = []
for k in range(24):
    fins.append(((-3.95, 0, 1.33), (1.4, 0.05, 0.1), 2 * pi * k / 24))
add("Radiator fins", "Titanium", boxes(fins), 0, False)
plates = []
for k in range(12):
    a = 2 * pi * k / 12
    plates.append(((-2, 0, 1.625), (1.7, 0.78, 0.045), a))
    plates.append(((0.15, 0, 1.625), (1.7, 0.78, 0.045), a + 0.0))
add("Hull panels", "Ceramic", boxes(plates), 0.02, False)
cargo = [((x, y, 1.72), (0.9, 0.52, 0.24), pi * 0.5 * q) for q in range(4) for x in (-2, 0.2) for y in (-0.31, 0.31)]
add("Cargo lockers", "Titanium", boxes(cargo), 0.03, False)
add("Lights", "Amber", boxes([((2.2, 0, 1.36), (0.22, 0.22, 0.06), 2 * pi * q / 6) for q in range(6)]), 0, False)
wings, frames = [], []
for s in (-1, 1):
    for k in range(3):
        wings.append(((-3.9, s * (2.5 + k * 1.5), 0), (1.5, 1.4, 0.05), 0))
    frames.append(((-3.9, s * 1.2, 0), (-3.9, s * 6.3, 0), 0.06))
    for e in (-1, 1):
        frames.append(((-3.9 + e * 0.77, s * 1.78, 0), (-3.9 + e * 0.77, s * 6.25, 0), 0.035))
add("Photovoltaics", "Silicon", boxes(wings), 0, False)
add("Frames", "Titanium", rods(frames))
save(out / "Tender.blend")
bpy.ops.export_scene.gltf(filepath=str(out / "raw-tender.glb"), export_format="GLB", export_apply=True)
