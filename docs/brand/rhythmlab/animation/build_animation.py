#!/usr/bin/env python3
"""
RhythmLab wordmark animation (Lottie), built from the hand-drawn wordmark SVG.

Motion philosophy (wiggle skill, step 1):
  Personality  precise, clinical, energetic
  Emotion      confidence with a spark of delight
  Metaphor     a monitor sweep: the mark is written left to right in one pass

Strictly 2D, 60 fps, 1.5 s total, slow-fast-slow:
  - Starts from nothing.
  - A set of slanted, solid colour bands (blue, violet, pink, amber; hard edges, no gradient)
    sweeps left to right. The bands are only visible inside the letters (alpha matte).
  - Behind the trailing band, the whole wordmark is left in its resting colour, so the bands
    "write" the logo as they pass. When they exit, the full logo rests.

Segments (play with lottie playSegments):
  [0, 90]    reveal: starts from nothing, bands write the logo
  [90, 180]  colour pass: the logo stays in ink while the bands sweep through it again

Usage:  python build_animation.py <wordmark.svg> <out.json> [--color ink|blue|white]
"""

import json
import sys

from lottie.parsers.svg import parse_svg_file

FPS = 60
SEGMENT = 90           # 1.5 s per segment
DURATION_FRAMES = SEGMENT * 2  # segment 1: reveal, segment 2: colour pass (logo stays)
SWEEP_START, SWEEP_END = 0, 89  # the sweep fills the full 1.5 s
CANVAS_W, CANVAS_H = 1200, 320
SCALE = 200  # percent: the SVG is 550.76 x 99.99, drawn at 2x

REST_COLORS = {"ink": (14, 15, 18), "blue": (0, 102, 255), "white": (255, 255, 255)}

# Solid bands, left to right. The right-most band leads the sweep.
BANDS = [(255, 159, 67), (236, 72, 153), (124, 77, 255), (0, 102, 255)]
BAND_W_RATIO = 0.075   # each band's width, as a share of the wordmark width
SLANT = 0.64           # horizontal shift per unit of height (matches the sketch: ~32 degrees from vertical)

# Slow start, fast middle, slow end (symmetric ease-in-out).
EASE = {"o": {"x": [0.7], "y": [0]}, "i": {"x": [0.3], "y": [1]}}


def rgba(color):
    return [round(c / 255, 4) for c in color] + [1]


def collect(node, kind, out):
    if isinstance(node, dict):
        if node.get("ty") == kind:
            out.append(node)
        for value in node.values():
            collect(value, kind, out)
    elif isinstance(node, list):
        for item in node:
            collect(item, kind, out)


def shape_path(points):
    return {"c": True, "v": points, "i": [[0, 0]] * len(points), "o": [[0, 0]] * len(points)}


def plain_transform(position=None):
    return {"ty": "tr", "p": position or {"a": 0, "k": [0, 0]}, "a": {"a": 0, "k": [0, 0]},
            "s": {"a": 0, "k": [100, 100]}, "r": {"a": 0, "k": 0}, "o": {"a": 0, "k": 100}}


def build(svg_path, rest_name="ink"):
    rest = REST_COLORS[rest_name]
    parsed = parse_svg_file(svg_path).to_dict()
    width, height = parsed["w"], parsed["h"]
    paths = []
    collect(parsed["layers"], "sh", paths)

    pad = 6
    top, bottom = -pad, height + pad
    dx = SLANT * (bottom - top)          # slant offset between bottom and top edge
    band_w = width * BAND_W_RATIO
    total_w = band_w * len(BANDS)

    # T = x of the trailing edge (bottom-left corner of the left-most band).
    t_from = -(total_w + dx) - pad       # everything left of the mark: nothing visible
    t_to = width + pad                   # trailing edge past the mark: logo fully revealed

    def t_keys(make):
        # Segment 1 only: used by the reveal mask, which then stays fully open.
        return [
            {"t": SWEEP_START, "s": make(t_from), **EASE},
            {"t": SWEEP_END, "s": make(t_to)},
        ]

    def band_keys(make):
        # Bands sweep in segment 1 (reveal) and again in segment 2 (colour pass).
        # The hold ("h": 1) at the end of segment 1 jumps them back to the start without travelling.
        return [
            {"t": SWEEP_START, "s": make(t_from), **EASE},
            {"t": SWEEP_END, "s": make(t_to), "h": 1},
            {"t": SEGMENT, "s": make(t_from), **EASE},
            {"t": SEGMENT + SWEEP_END, "s": make(t_to)},
        ]

    base = {
        "a": {"a": 0, "k": [width / 2, height / 2, 0]},
        "p": {"a": 0, "k": [CANVAS_W / 2, CANVAS_H / 2, 0]},
        "s": {"a": 0, "k": [SCALE, SCALE, 100]},
        "r": {"a": 0, "k": 0},
        "o": {"a": 0, "k": 100},
    }

    # Colour bands, drawn with the trailing edge at x = 0 and moved by the group's position.
    band_groups = []
    for i, color in enumerate(BANDS):
        x0 = i * band_w
        band_groups.append({"ty": "gr", "nm": f"Band {i + 1}", "it": [
            {"ty": "sh", "ks": {"a": 0, "k": shape_path([[x0 + dx, top], [x0 + band_w + dx, top], [x0 + band_w, bottom], [x0, bottom]])}},
            {"ty": "fl", "c": {"a": 0, "k": rgba(color)}, "o": {"a": 0, "k": 100}, "r": 1},
            plain_transform(),
        ]})
    bands = {"ty": "gr", "nm": "Bands", "it": [*band_groups, plain_transform({"a": 1, "k": band_keys(lambda t: [t, 0])})]}

    def wordmark(fill_color):
        return [{"ty": "gr", "nm": "RhythmLab", "it": [
            *paths,
            {"ty": "fl", "c": {"a": 0, "k": rgba(fill_color)}, "o": {"a": 0, "k": 100}, "r": 1},
            plain_transform(),
        ]}]

    # The resting logo, revealed behind the trailing band edge by a slanted mask.
    far_left = -width
    reveal_mask = {
        "mode": "a", "inv": False, "nm": "Reveal", "o": {"a": 0, "k": 100}, "x": {"a": 0, "k": 0},
        "pt": {"a": 1, "k": t_keys(lambda t: [shape_path([[far_left, top], [t + dx, top], [t, bottom], [far_left, bottom]])])},
    }

    def layer(ind, name, shapes, **extra):
        out = {"ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1, "ks": base, "ao": 0,
               "shapes": shapes, "ip": 0, "op": DURATION_FRAMES, "st": 0, "bm": 0}
        out.update(extra)
        return out

    layers = [
        # A track matte source sits directly above the layer it clips.
        layer(1, "Band matte", wordmark((255, 255, 255)), td=1),         # alpha matte for the bands
        layer(2, "Colour bands", [bands], tt=1),                         # shown only inside the letters
        layer(3, "Wordmark", wordmark(rest), hasMask=True, masksProperties=[reveal_mask]),
    ]

    return {"v": "5.7.4", "fr": FPS, "ip": 0, "op": DURATION_FRAMES, "w": CANVAS_W, "h": CANVAS_H,
            "nm": f"RhythmLab wordmark ({rest_name})", "ddd": 0, "assets": [], "layers": layers}


if __name__ == "__main__":
    svg, out = sys.argv[1], sys.argv[2]
    color = sys.argv[sys.argv.index("--color") + 1] if "--color" in sys.argv else "ink"
    json.dump(build(svg, color), open(out, "w"), separators=(",", ":"))
    print(f"wrote {out}")
