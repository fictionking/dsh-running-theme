#!/usr/bin/env python3
"""Rebuild per-workstation WebPs from a sprite sheet + its frame selection JSON.

每个 <tone>.json 里记录了这一格的选帧：
  sel   —— 按播放顺序排列的帧号（sheet 里的格子序号）
  cols  —— sheet 每行多少格
  fps   —— 播放帧率
  target_w / target_h —— 该角色单帧尺寸（一般等于 sheet 的 cellWidth/cellHeight）

Usage:
  build-npc-webp-from-sheet.py <sheet-dir> <out-dir> [--label idle]
"""
import argparse
import glob
import json
import os

from PIL import Image

TONES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sheet_dir", help="包含 <tone>.png 与 <tone>.json 的目录")
    ap.add_argument("out_dir")
    ap.add_argument("--quality", type=int, default=88)
    ap.add_argument("--only", nargs="*", help="只处理这些 tone")
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    for tone in (args.only or TONES):
        js = os.path.join(args.sheet_dir, f"{tone}.json")
        png = os.path.join(args.sheet_dir, f"{tone}.png")
        if not (os.path.exists(js) and os.path.exists(png)):
            print(f"skip {tone}: 缺 json 或 png")
            continue

        meta = json.load(open(js))
        cols = int(meta.get("cols", 12))
        fps = float(meta.get("fps", 12))
        sel = list(meta["sel"])
        tw, th = int(meta["target_w"]), int(meta["target_h"])

        sheet = Image.open(png).convert("RGBA")
        # 以 sheet 的真实网格为准：json 里的 target 可能是旧值，差 1px 就会逐行累积成脚底漂移
        gw, gh = sheet.width // cols, sheet.height // max(1, meta.get("rows", 1))
        if (gw, gh) != (tw, th):
            print(f"  ! {tone}: json target {tw}x{th} 与 sheet 网格 {gw}x{gh} 不一致，按网格切")
        tw, th = gw, gh
        frames = []
        for idx in sel:
            x, y = (idx % cols) * tw, (idx // cols) * th
            frames.append(sheet.crop((x, y, x + tw, y + th)))

        out = os.path.join(args.out_dir, f"{tone}.webp")
        duration = round(1000 / fps)
        frames[0].save(out, save_all=True, append_images=frames[1:],
                       duration=duration, loop=0, quality=args.quality, method=6)
        print(f"{tone}: {len(frames)} 帧 @ {fps:g}fps  {tw}x{th}  -> {out}"
              f"  ({os.path.getsize(out) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
