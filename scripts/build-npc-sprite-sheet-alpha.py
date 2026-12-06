#!/usr/bin/env python3
"""Pack per-character frames of a 3x3 **alpha** NPC video into sprite sheets.

Unlike build-npc-sprite-sheet-green.py this expects the video to already carry an
alpha channel (e.g. ProRes 4444 keyed in Final Cut), so nothing is keyed here:
frames are only cropped to the union bbox of the clip and packed with alpha.

Usage:
  build-npc-sprite-sheet-alpha.py <video.mov> <out-dir> <idle|work> \
      [--columns 12] [--every 2] [--scale 0.8] [--inset 4]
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("out_dir")
    ap.add_argument("label", help="子目录名，例如 idle / work / work2")
    ap.add_argument("--columns", type=int, default=12)
    ap.add_argument("--every", type=int, default=2)
    ap.add_argument("--scale", type=float, default=0.8)
    ap.add_argument("--inset", type=int, default=4)
    ap.add_argument("--alpha-threshold", type=int, default=6)
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", args.video,
                        "-pix_fmt", "rgba", os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))[::args.every]
        if not files:
            raise SystemExit("no frames decoded")

        probe = Image.open(files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        rows = (len(files) + args.columns - 1) // args.columns
        fps = 24.0 / args.every

        boxes = []
        for index in range(8):
            gr, gc = divmod(index, 3)
            boxes.append((gc * cell_w + args.inset, gr * cell_h + args.inset,
                          (gc + 1) * cell_w - args.inset, (gr + 1) * cell_h - args.inset))

        # 第一遍：逐帧解码一次，更新 8 个角色的并集 bbox
        unions = [None] * 8
        for path in files:
            frame = Image.open(path).convert("RGBA")
            for i, box in enumerate(boxes):
                alpha = np.asarray(frame.crop(box))[:, :, 3]
                ys, xs = np.nonzero(alpha > args.alpha_threshold)
                if xs.size == 0:
                    continue
                b = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
                u = unions[i]
                unions[i] = b if u is None else (min(u[0], b[0]), min(u[1], b[1]),
                                                 max(u[2], b[2]), max(u[3], b[3]))

        crops, sizes = [], []
        for i, box in enumerate(boxes):
            u = unions[i]
            if u is None:
                raise SystemExit(f"{args.label}: cell {i} is empty")
            pad = 3
            crop = (max(0, u[0] - pad), max(0, u[1] - pad),
                    min(box[2] - box[0], u[2] + pad), min(box[3] - box[1], u[3] + pad))
            crops.append(crop)
            w, h = crop[2] - crop[0], crop[3] - crop[1]
            sizes.append((max(1, round(w * args.scale)), max(1, round(h * args.scale))))

        sheets = [Image.new("RGBA", (args.columns * sizes[i][0], rows * sizes[i][1]), (0, 0, 0, 0))
                  for i in range(8)]

        # 第二遍：逐帧解码一次，切 8 格贴进各自的表
        for number, path in enumerate(files):
            frame = Image.open(path).convert("RGBA")
            col, row = number % args.columns, number // args.columns
            for i in range(8):
                tile = frame.crop(boxes[i]).crop(crops[i])
                if args.scale != 1.0:
                    tile = tile.resize(sizes[i], Image.LANCZOS)
                sheets[i].paste(tile, (col * sizes[i][0], row * sizes[i][1]))

        meta = {"label": args.label, "columns": args.columns, "rows": rows,
                "frames": len(files), "fps": fps, "scale": args.scale,
                "background": "alpha", "sheets": {}}
        target_dir = os.path.join(args.out_dir, args.label)
        os.makedirs(target_dir, exist_ok=True)
        for i, tone in enumerate(NAMES):
            out = os.path.join(target_dir, f"{tone}.png")
            sheets[i].save(out, optimize=True)
            meta["sheets"][tone] = {"file": f"{args.label}/{tone}.png",
                                    "width": sheets[i].width, "height": sheets[i].height,
                                    "cellWidth": sizes[i][0], "cellHeight": sizes[i][1]}
            print(f"{args.label}/{tone}: {len(files)} frames -> "
                  f"{sheets[i].width}x{sheets[i].height} ({sizes[i][0]}x{sizes[i][1]})")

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
