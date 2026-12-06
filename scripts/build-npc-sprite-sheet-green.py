#!/usr/bin/env python3
"""Pack per-character frames of a 3x3 green-screen NPC video into sprite sheets.

Same layout convention as build-npc-sprite-sheet.py, but the green screen is
**kept** (no keying): frames are only cropped to the union bbox of the clip so
every frame shares one size and anchor.

Usage:
  build-npc-sprite-sheet-green.py <video.mp4> <out-dir> <idle|work> \
      [--columns 12] [--every 2] [--scale 0.8] [--inset 4]

Output: <out-dir>/<label>/<tone>.png + merged <out-dir>/sprite-sheets.json
"""
import argparse
import glob
import json
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image

NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
GREEN_TOLERANCE = 46  # 与角落绿幕色的最大通道差


def character_mask(cell):
    """非绿幕像素 = 角色 / 烟 / 火花。只用来算裁切框，不改像素。"""
    a = np.asarray(cell.convert("RGB")).astype(np.int16)
    corners = np.array([a[2, 2], a[2, -3], a[-3, 2], a[-3, -3]])
    bg = np.median(corners, axis=0)
    return np.abs(a - bg).max(axis=2) > GREEN_TOLERANCE


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("out_dir")
    ap.add_argument("label", choices=["idle", "work"])
    ap.add_argument("--columns", type=int, default=12)
    ap.add_argument("--every", type=int, default=2, help="每 N 帧取一帧")
    ap.add_argument("--scale", type=float, default=0.8)
    ap.add_argument("--inset", type=int, default=4)
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", args.video,
                        os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))[::args.every]
        if not files:
            raise SystemExit("no frames decoded")

        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        fps = 24.0 / args.every
        rows = (len(files) + args.columns - 1) // args.columns
        meta = {"label": args.label, "columns": args.columns, "rows": rows,
                "frames": len(files), "fps": fps, "scale": args.scale,
                "green": "kept", "sheets": {}}

        for index, tone in enumerate(NAMES):
            grid_row, grid_col = divmod(index, 3)
            box = (grid_col * cell_w + args.inset, grid_row * cell_h + args.inset,
                   (grid_col + 1) * cell_w - args.inset, (grid_row + 1) * cell_h - args.inset)

            union = None
            for path in files:
                m = character_mask(Image.open(path).crop(box))
                ys, xs = np.nonzero(m)
                if xs.size == 0:
                    continue
                b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
                union = b if union is None else (min(union[0], b[0]), min(union[1], b[1]),
                                                 max(union[2], b[2]), max(union[3], b[3]))
            if union is None:
                print(f"{args.label}/{tone}: empty")
                continue

            pad = 3
            crop = (max(0, union[0] - pad), max(0, union[1] - pad),
                    min(box[2] - box[0], union[2] + pad), min(box[3] - box[1], union[3] + pad))
            width, height = crop[2] - crop[0], crop[3] - crop[1]
            if args.scale != 1.0:
                width = max(1, round(width * args.scale))
                height = max(1, round(height * args.scale))

            sheet = Image.new("RGB", (args.columns * width, rows * height), (0, 177, 64))
            for number, path in enumerate(files):
                frame = Image.open(path).convert("RGB").crop(box).crop(crop)
                if args.scale != 1.0:
                    frame = frame.resize((width, height), Image.LANCZOS)
                sheet.paste(frame, ((number % args.columns) * width,
                                    (number // args.columns) * height))

            target_dir = os.path.join(args.out_dir, args.label)
            os.makedirs(target_dir, exist_ok=True)
            sheet.save(os.path.join(target_dir, f"{tone}.png"), optimize=True)
            meta["sheets"][tone] = {"file": f"{args.label}/{tone}.png",
                                    "width": sheet.width, "height": sheet.height,
                                    "cellWidth": width, "cellHeight": height}
            print(f"{args.label}/{tone}: {len(files)} frames -> "
                  f"{sheet.width}x{sheet.height} ({width}x{height})")

    os.makedirs(args.out_dir, exist_ok=True)
    path = os.path.join(args.out_dir, "sprite-sheets.json")
    data = {}
    if os.path.exists(path):
        try:
            data = json.load(open(path))
        except Exception:
            data = {}
    data[args.label] = meta
    with open(path, "w") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")


if __name__ == "__main__":
    main()
