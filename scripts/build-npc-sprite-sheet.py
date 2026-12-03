#!/usr/bin/env python3
"""Pack every per-character frame of a 3x3 NPC video into one sprite sheet.

One sheet per character: 10 frames per row, 241 frames (24 fps, 10 s), so the
last row is partially empty. Frames are background-keyed and trimmed to the
union bbox of the clip, giving every cell the same size and stable anchor.

Usage: python3 scripts/build-npc-sprite-sheet.py <video.mp4> <out-dir> <idle|work> [columns]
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
    columns = int(sys.argv[4]) if len(sys.argv) > 4 else 10
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        if not files:
            raise SystemExit("no frames decoded")
        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        rows = (len(files) + columns - 1) // columns
        meta = {"label": label, "columns": columns, "rows": rows, "frames": len(files), "sheets": {}}
        for index, tone in enumerate(NAMES):
            row, col = divmod(index, 3)
            box = (col * cell_w + INSET, row * cell_h + INSET,
                   (col + 1) * cell_w - INSET, (row + 1) * cell_h - INSET)
            union = None
            for path in files:
                bounds = keyed(Image.open(path).convert("RGBA").crop(box)).getbbox()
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
            width, height = crop[2] - crop[0], crop[3] - crop[1]
            sheet = Image.new("RGBA", (columns * width, rows * height), (0, 0, 0, 0))
            for number, path in enumerate(files):
                frame = keyed(Image.open(path).convert("RGBA").crop(box)).crop(crop)
                sheet.paste(frame, ((number % columns) * width, (number // columns) * height), frame)
            target_dir = os.path.join(out_dir, label)
            os.makedirs(target_dir, exist_ok=True)
            target = os.path.join(target_dir, f"{tone}.png")
            sheet.save(target, optimize=True)
            meta["sheets"][tone] = {
                "file": f"{label}/{tone}.png",
                "width": sheet.width,
                "height": sheet.height,
                "cellWidth": width,
                "cellHeight": height,
            }
            print(f"{label}/{tone}: {len(files)} frames -> {sheet.width}x{sheet.height} ({width}x{height} cells)")
        os.makedirs(out_dir, exist_ok=True)
        existing = {}
        meta_path = os.path.join(out_dir, "sprite-sheets.json")
        if os.path.exists(meta_path):
            try:
                existing = json.load(open(meta_path))
            except Exception:
                existing = {}
        existing[label] = meta
        with open(meta_path, "w") as handle:
            json.dump(existing, handle, ensure_ascii=False, indent=2)
            handle.write("\n")


if __name__ == "__main__":
    main()
