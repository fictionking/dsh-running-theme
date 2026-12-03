#!/usr/bin/env python3
"""Build 10-frame 5 fps idle WebPs from the frames selected in out/idle/*.json.

Each tone JSON holds `sel`, the 1-based indices picked from the 241-frame
3x3 video. We re-cut those frames from the source video (so the fixed crop and
bottom anchoring match the rest of the theme) and emit one animated WebP.

Usage: python3 scripts/build-npc-idle-selected.py <video.mp4> <selection-dir> <theme-dir> [idle|work]
"""
import glob
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
INSET = 4
KEY_TOLERANCE = 70
SIZE = 128
FPS = 5
QUALITY = 82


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
    source, selection_dir, theme_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    subdir = sys.argv[4] if len(sys.argv) > 4 else 'idle'
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        out_dir = os.path.join(theme_dir, subdir)
        os.makedirs(out_dir, exist_ok=True)
        for index, tone in enumerate(NAMES):
            meta_path = os.path.join(selection_dir, tone + ".json")
            if not os.path.exists(meta_path):
                print(f"{tone}: no selection, skipped")
                continue
            meta = json.load(open(meta_path))
            selection = meta.get("sel") or []
            if len(selection) < 2:
                print(f"{tone}: selection too short, skipped")
                continue
            row, col = divmod(index, 3)
            box = (col * cell_w + INSET, row * cell_h + INSET,
                   (col + 1) * cell_w - INSET, (row + 1) * cell_h - INSET)
            frames = []
            for number in selection:
                path = files[max(0, min(len(files) - 1, int(number) - 1))]
                frames.append(keyed(Image.open(path).convert("RGBA").crop(box)))
            union = None
            for frame in frames:
                bounds = frame.getbbox()
                if bounds is None:
                    continue
                union = bounds if union is None else (
                    min(union[0], bounds[0]), min(union[1], bounds[1]),
                    max(union[2], bounds[2]), max(union[3], bounds[3]),
                )
            if union is None:
                print(f"{tone}: empty selection")
                continue
            pad = 2
            side = max(union[2] - union[0], union[3] - union[1]) + pad * 2
            cx, cy = (union[0] + union[2]) / 2, (union[1] + union[3]) / 2
            crop = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))
            small = [frame.crop(crop).resize((SIZE, SIZE), Image.LANCZOS) for frame in frames]
            target = os.path.join(out_dir, tone + ".webp")
            small[0].save(
                target, save_all=True, append_images=small[1:],
                duration=round(1000 / FPS), loop=0, format="WEBP",
                quality=QUALITY, method=6,
            )
            print(f"{tone}: {len(small)} frames @ {FPS}fps -> {os.path.getsize(target) // 1024} KB")


if __name__ == "__main__":
    main()
