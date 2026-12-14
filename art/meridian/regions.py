# Run with uv run --with numpy --with pillow art/meridian/regions.py
"""Bake original noise fields at build-authoring time, outside the render loop."""

from pathlib import Path

import numpy as np
from PIL import Image

out = Path(__file__).resolve().parents[2] / "static/space"
rng = np.random.default_rng(8472)
w, h = 1920, 1080
y, x = np.mgrid[0:h, 0:w].astype("f")
x /= w
y /= h
table = rng.random((512, 512), dtype="f")


def noise(u, v):
    i = np.floor(u).astype("i")
    j = np.floor(v).astype("i")
    a = u - i
    b = v - j
    a = a * a * (3 - 2 * a)
    b = b * b * (3 - 2 * b)
    return (
        (1 - b)
        * ((1 - a) * table[j % 512, i % 512] + a * table[j % 512, (i + 1) % 512])
        + b
        * (
            (1 - a) * table[(j + 1) % 512, i % 512]
            + a * table[(j + 1) % 512, (i + 1) % 512]
        )
        - 0.5
    )


def fb(u, v, layers=9):
    field = 0
    for i in range(layers):
        field += noise(u, v) * 0.59**i
        u, v = u * 1.67 - v * 1.21 + 41, v * 1.67 + u * 1.21 + 11
    return field


def save(name, *layers):
    img = np.zeros((h, w, 3))
    for alpha, color in layers:
        img += alpha[:, :, None] * np.array(color)
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(
        out / (name + ".webp"), quality=92
    )


def glow(d, k):
    return np.exp(-np.abs(d) * k)


a = fb(x * 6, y * 3)
b = fb(9 * x + a * 1.3, 6 * y + a)
c = fb(14 * x + b, 9 * y + a * 1.3)
grain = np.clip(0.62 + 0.55 * c + 0.42 * a, 0.05, 1.3)
d = y - 0.78 + 0.42 * x + 0.18 * a + 0.09 * b
save(
    "escarpment",
    ((d < 0) * grain * glow(d, 3), (32, 101, 187)),
    (glow(d, 27), (167, 148, 105)),
    (glow(d, 170), (113, 107, 91)),
    ((d > 0) * grain**2 * glow(d, 3.3), (208, 82, 28)),
    (glow(c, 9) * glow(d, 4), (33, 21, 14)),
)
d = y - 0.68 + 0.38 * np.exp(-(((x - 0.74) * 6) ** 2)) + 0.075 * a + 0.04 * b
save(
    "umbra",
    ((d < 0) * glow(d, 2.8) * grain, (187, 40, 44)),
    (glow(d, 20) * grain, (227, 89, 50)),
    (glow(d, 105), (245, 171, 111)),
    ((d > 0) * glow(d, 7) * grain, (38, 12, 30)),
    (glow(x - 0.71, 7) * glow(y - 0.27, 5) * grain, (97, 50, 48)),
)
r = np.hypot((x - 0.76) * 1.65, y - 0.43)
d = r - 0.34 + 0.13 * a + 0.08 * b
save(
    "veil",
    (glow(r, 3) * grain, (25, 116, 167)),
    (glow(d, 6) * grain, (10, 91, 89)),
    (glow(c + 0.34 * b, 25) * glow(d, 7) * grain, (105, 235, 192)),
    (glow(b, 60) * glow(d, 13), (213, 94, 58)),
    (glow(d, 75) * grain, (155, 93, 65)),
)

# A cold, diffuse lane. Save most of its contrast for the ship's edge lights.
d = y - 0.83 + 0.61 * x + 0.07 * a
save(
    "drift",
    (glow(d, 2.6), (5, 18, 31)),
    (glow(d, 4.7) * grain, (12, 33, 42)),
    (glow(d, 11) * glow(b, 4), (12, 23, 24)),
    (glow(x - 0.88, 5) * glow(y - 0.22, 4), (18, 34, 47)),
)
