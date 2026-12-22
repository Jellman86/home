"""Modelling helpers shared by the small craft. Importing this clears the scene."""

import shutil
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

assert bpy.app.background, "Run in background mode to protect the open Blender scene"
bpy.ops.wm.read_factory_settings(use_empty=True)

PALETTE = {
    "Ceramic": ("c9c6ba", 0.05, 0.55),
    "Basalt": ("262b33", 0.35, 0.7),
    "Titanium": ("868888", 0.8, 0.34),
    "Oxide": ("a04a22", 0.15, 0.6),
    "Silicon": ("1b2f4a", 0.6, 0.22),
    "Amber": ("ffd294", 0, 0.5),
    "Gold": ("d9a441", 0.95, 0.28),
    "Foil": ("5a4a30", 0.7, 0.45),
    "Steel blue": ("41576b", 0.3, 0.6),
    "Ochre": ("8d6d38", 0.15, 0.65),
    "Whale": ("4c5b69", 0, 0.5),
    "Whale belly": ("a7aeb0", 0, 0.6),
    "Terracotta": ("b0603c", 0, 0.8),
    "Leaf": ("4f7a36", 0, 0.7),
    "Petunia": ("9a4fc0", 0, 0.6),
}
materials = {}
for name, (rgb, metallic, roughness) in PALETTE.items():
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    colour = tuple((int(rgb[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
    p.inputs["Base Color"].default_value = colour
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    if name == "Amber":
        p.inputs["Emission Color"].default_value = colour
        p.inputs["Emission Strength"].default_value = 2.5
    materials[name] = m


def add(name, material, build, bevel=0.0, smooth=True):
    bm = bmesh.new()
    build(bm)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(materials[material])
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    if bevel:
        mod = ob.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.harden_normals = True
    return ob


def lathe(profile, sides=40):
    """Revolve (x, radius) stations around the X axis."""

    def build(bm):
        rings = [
            [bm.verts.new((x, r * cos(a), r * sin(a))) for a in [2 * pi * k / sides for k in range(sides)]]
            for x, r in profile
        ]
        for a, b in zip(rings, rings[1:]):
            for k in range(sides):
                bm.faces.new((a[k], b[k], b[(k + 1) % sides], a[(k + 1) % sides]))
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    return build


def boxes(items):
    def build(bm):
        for (x, y, z), size, turn in items:
            matrix = Matrix.Rotation(turn, 4, "X") @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((*size, 1))
            bmesh.ops.create_cube(bm, size=1, matrix=matrix)

    return build


def rods(items, sides=8):
    def build(bm):
        for a, b, r in items:
            a, b = Vector(a), Vector(b)
            v = b - a
            matrix = Matrix.Translation((a + b) / 2) @ v.to_track_quat("Z", "Y").to_matrix().to_4x4()
            bmesh.ops.create_cone(bm, segments=sides, radius1=r, radius2=r, depth=v.length, cap_ends=True, matrix=matrix)

    return build


def save(target):
    """Blender records where a file was saved, so save somewhere neutral and move it."""
    neutral = Path("/tmp") / target.name
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.preferences.filepaths.use_relative_paths = True
    bpy.ops.wm.save_as_mainfile(filepath=str(neutral))
    shutil.move(neutral, target)
