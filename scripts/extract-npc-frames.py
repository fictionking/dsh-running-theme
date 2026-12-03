#!/usr/bin/env python3
"""Export every per-character animation frame from a 3x3 NPC video as PNG.

Each cell is cropped, background-keyed and trimmed to the union bbox of the
whole clip, so frames within one character keep a stable position. Output:

  <out>/<label>/<tone>/0001.png ...

Usage: python3 scripts/extract-npc-frames.py <video.mp4> <out-dir> <label>
"""
import glob
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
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


def main():
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    source, out_dir, label = sys.argv[1], sys.argv[2], sys.argv[3]
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        if not files:
            raise SystemExit("no frames decoded")
        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        for index, tone in enumerate(NAMES):
            row, col = divmod(index, 3)
            box = (col * cell_w + INSET, row * cell_h + INSET, (col + 1) * cell_w - INSET, (row + 1) * cell_h - INSET)
            union = None
            for path in files:
                key = keyed(Image.open(path).convert("RGBA").crop(box))
                bounds = key.getbbox()
                if bounds is None:
                    continue
                union = bounds if union is None else (
                    min(union[0], bounds[0]), min(union[1], bounds[1]),
                    max(union[2], bounds[2]), max(union[3], bounds[3]),
                )
            if union is None:
                print(f"{label}/{tone}: empty")
                continue
            pad = 2
            crop = (max(0, union[0] - pad), max(0, union[1] - pad),
                    min(box[2] - box[0], union[2] + pad), min(box[3] - box[1], union[3] + pad))
            target = os.path.join(out_dir, label, tone)
            os.makedirs(target, exist_ok=True)
            for number, path in enumerate(files, start=1):
                frame = keyed(Image.open(path).convert("RGBA").crop(box)).crop(crop)
                frame.save(os.path.join(target, f"{number:04d}.png"), optimize=True)
            print(f"{label}/{tone}: {len(files)} frames, {crop[2]-crop[0]}x{crop[3]-crop[1]}")


if __name__ == "__main__":
    main()
