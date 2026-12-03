#!/usr/bin/env python3
"""Build per-workstation idle WebPs from the generated 3x3 idle video.

Usage: python3 scripts/build-npc-idle.py <input.mp4> [theme-dir]

Writes <theme-dir>/<suffix>/<tone>.webp (suffix = NPC_SUFFIX, default idle).

Pipeline per cell: crop the 3x3 cell -> per-frame background key (flood fill
from the corners) -> union bbox with a fixed crop (no jitter) -> premultiplied
downscale -> animated WebP with alpha at 8 fps.

Requires: ffmpeg + Pillow.
"""
import glob
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
SIZE = int(os.environ.get("NPC_SIZE", "128"))
FPS = int(os.environ.get("NPC_FPS", "8"))
SECONDS = float(os.environ.get("NPC_SECONDS", "2.5"))
QUALITY = int(os.environ.get("NPC_QUALITY", "80"))
SUFFIX = os.environ.get("NPC_SUFFIX", "idle")
INSET = 4
KEY_TOLERANCE = 70


def keyed(cell):
    rgb = cell.convert("RGB").copy()
    for xy in [(2, 2), (rgb.width - 3, 2), (2, rgb.height - 3), (rgb.width - 3, rgb.height - 3)]:
        ImageDraw.floodfill(rgb, xy, (255, 0, 255), thresh=KEY_TOLERANCE)
    arr = np.asarray(rgb)
    mask = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    rgba = np.asarray(cell.convert("RGBA")).copy()
    rgba[:, :, 3] = np.where(mask, 0, 255)
    return Image.fromarray(rgba)


def premul_resize(im, size):
    arr = np.asarray(im).astype(np.float32) / 255.0
    rgb = Image.fromarray((arr[:, :, :3] * arr[:, :, 3:4] * 255).astype(np.uint8))
    alpha = Image.fromarray((arr[:, :, 3] * 255).astype(np.uint8))
    rgb_r = np.asarray(rgb.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255.0
    alpha_r = np.asarray(alpha.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255.0
    out = np.zeros((size, size, 4), np.float32)
    out[:, :, :3] = rgb_r / np.maximum(alpha_r[:, :, None], 1e-4)
    out[:, :, 3] = alpha_r
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def best_window(thumbnails, length):
    """Pick the start frame whose last frame is closest to its first frame."""
    best_start, best_diff = 0, None
    for start in range(0, len(thumbnails) - length):
        diff = np.abs(thumbnails[start].astype(np.int16) - thumbnails[start + length].astype(np.int16)).mean()
        if best_diff is None or diff < best_diff:
            best_start, best_diff = start, diff
    return best_start, best_diff


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    source = sys.argv[1]
    theme_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(
        os.path.dirname(__file__), "..", "assets", "themes", "animal-crossing"
    )
    out_dir = os.path.join(theme_dir, SUFFIX)
    os.makedirs(out_dir, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")],
            check=True,
        )
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        if not files:
            raise SystemExit("no frames decoded from " + source)
        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        length = max(4, round(len(files) * SECONDS / (len(files) / 24)))
        step = max(1, round(24 / FPS))

        for index, name in enumerate(NAMES):
            row, col = divmod(index, 3)
            left, top = col * cell_w + INSET, row * cell_h + INSET
            box = (left, top, left + cell_w - INSET * 2, top + cell_h - INSET * 2)

            thumbs, crops = [], []
            for path in files:
                cell = Image.open(path).convert("RGBA").crop(box)
                crops.append(cell)
                thumbs.append(np.asarray(cell.convert("RGB").resize((40, 40), Image.BILINEAR)))

            start, seam = best_window(thumbs, min(length, len(files) - 2))
            picks = list(range(start, min(start + length, len(files) - 1), step))

            keyed_frames, union = [], None
            for i in picks:
                k = keyed(crops[i])
                keyed_frames.append(k)
                bb = k.getbbox()
                if bb is not None:
                    union = bb if union is None else (
                        min(union[0], bb[0]), min(union[1], bb[1]),
                        max(union[2], bb[2]), max(union[3], bb[3]),
                    )
            if union is None:
                print(f"{name}: empty cell, skipped")
                continue

            pad = 4
            x0, y0, x1, y1 = union
            side = max(x1 - x0, y1 - y0) + pad * 2
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            crop = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))

            frames = [premul_resize(k.crop(crop), SIZE) for k in keyed_frames]
            path = os.path.join(out_dir, f"{name}.webp")
            frames[0].save(
                path, save_all=True, append_images=frames[1:],
                duration=round(1000 / FPS), loop=0, format="WEBP",
                quality=QUALITY, method=6,
            )
            print(f"{name}: {len(frames)} frames, seam diff {seam:.2f}, {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    main()
