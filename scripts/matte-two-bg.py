#!/usr/bin/env python3
"""Two-background matting: turn a (black, white) render pair into an animated WebP.

同一张图分别叠在纯黑和纯白上的两张渲染，逐像素满足：
    black = a*F
    white = a*F + (1-a)*255
所以 a = 1 - (white - black)/255, F = black / a。不需要任何阈值猜测。

Usage:
  matte-two-bg.py <black.png> <white.png> <out.webp> [--cols 6] [--rows 4] [--fps 12]
"""
import argparse
import struct

import numpy as np
from PIL import Image
from scipy import ndimage


def matte(black, white):
    diff = (white - black).mean(axis=2)
    alpha = np.clip(1 - diff / 255.0, 0, 1)
    alpha = ndimage.median_filter(alpha, size=5)      # 两张图不完全一致时压噪点
    alpha = np.where(alpha > 0.82, 1.0, alpha)        # 主体一律不透明
    alpha = np.where(alpha < 0.06, 0.0, alpha)

    a3 = np.clip(alpha, 1e-3, 1)[..., None]
    fg = np.clip(black / a3, 0, 255)
    fg = np.where((alpha == 1.0)[..., None], black, fg)

    # 半透明处多为白色叠加物（气泡/蒸汽）或柔软边缘：往中性白收敛，避免除小 alpha 的偏色
    semi = ((alpha < 1.0) & (alpha > 0))[..., None]
    neutral = np.repeat(fg.mean(axis=2, keepdims=True), 3, axis=2)
    fg = np.where(semi, neutral * 0.25 + 255 * 0.75, fg)
    return np.dstack([np.clip(fg, 0, 255), alpha * 255]).astype(np.uint8)


def frames_from_sheet(rgba, cols, rows):
    h, w = rgba.shape[:2]
    cw, ch = w // cols, h // rows
    out = []
    for r in range(rows):
        for c in range(cols):
            tile = Image.fromarray(rgba[r*ch:(r+1)*ch, c*cw:(c+1)*cw], "RGBA")
            out.append(tile)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("black")
    ap.add_argument("white")
    ap.add_argument("out")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--rows", type=int, default=4)
    ap.add_argument("--fps", type=int, default=12)
    ap.add_argument("--quality", type=int, default=88)
    args = ap.parse_args()

    black = np.asarray(Image.open(args.black).convert("RGB")).astype(np.float32)
    white = np.asarray(Image.open(args.white).convert("RGB")).astype(np.float32)
    if black.shape != white.shape:
        raise SystemExit("黑白两张尺寸不一致")

    rgba = matte(black, white)
    frames = frames_from_sheet(rgba, args.cols, args.rows)
    duration = round(1000 / args.fps)
    frames[0].save(args.out, save_all=True, append_images=frames[1:],
                   duration=duration, loop=0, quality=args.quality, method=6)

    # 读回真实帧时长（libwebp 会合并连续相同帧）
    data = open(args.out, "rb").read()
    pos, durs = 12, []
    while pos + 8 <= len(data):
        fourcc = data[pos:pos+4]
        size = struct.unpack("<I", data[pos+4:pos+8])[0]
        if fourcc == b"ANMF":
            durs.append(int.from_bytes(data[pos+8+12:pos+8+15], "little"))
        pos += 8 + size + (size & 1)
    print(f"{args.out}: {len(frames)} 帧输入 -> {len(durs)} 帧输出, {frames[0].size}, "
          f"每帧 {sorted(set(durs))} ms, 总 {sum(durs)} ms")


if __name__ == "__main__":
    main()
