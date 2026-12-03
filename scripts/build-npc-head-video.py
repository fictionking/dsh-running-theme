#!/usr/bin/env python3
"""Build animated circular head avatars from a 3x3 NPC video.

Crops each character's head out of every selected frame, keys the cream
background, bakes the station-tinted circle into the frame, and writes an
animated WebP loop. Used for the working state (`<tone>-head-work.webp`);
the idle heads come from scripts/build-npc-heads.py.

Usage: python3 scripts/build-npc-head-video.py <video.mp4> [theme-dir] [suffix]
"""
import glob
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
TONES = {
    "think": (0x7D, 0x87, 0x98),
    "shell": (0xD9, 0x94, 0x28),
    "read": (0x4F, 0x9F, 0xDC),
    "write": (0x7A, 0x6F, 0xF0),
    "search": (0x2F, 0xA7, 0x9A),
    "web": (0xA5, 0x6B, 0xD8),
    "agent": (0xDD, 0x6D, 0x9D),
    "plan": (0x43, 0xA4, 0x5D),
}
# same boxes as build-npc-heads.py, expressed on the 512px sheet cell
HEAD_BOXES = {
    "think": (145, 30, 280),
    "shell": (138, 40, 255),
    "read": (141, 50, 250),
    "write": (145, 40, 260),
    "search": (138, 40, 255),
    "web": (136, 45, 250),
    "agent": (125, 40, 260),
    "plan": (173, 40, 255),
}
SIZE = 128
FPS = 8
SECONDS = 2.0
QUALITY = 80
PAD_RATIO = 0.07


def keyed(cell):
    rgb = cell.convert("RGB").copy()
    for xy in [(2, 2), (rgb.width - 3, 2), (2, rgb.height - 3), (rgb.width - 3, rgb.height - 3)]:
        ImageDraw.floodfill(rgb, xy, (255, 0, 255), thresh=70)
    arr = np.asarray(rgb)
    mask = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    rgba = np.asarray(cell.convert("RGBA")).copy()
    rgba[:, :, 3] = np.where(mask, 0, 255)
    return Image.fromarray(rgba)


def avatar(name, cell, scale):
    x, y, size = HEAD_BOXES[name]
    box = (int(x * scale), int(y * scale), int((x + size) * scale), int((y + size) * scale))
    head = keyed(cell.crop(box))
    pad = int(head.width * PAD_RATIO)
    padded = Image.new("RGBA", (head.width + pad * 2, head.height + pad * 2), (0, 0, 0, 0))
    padded.paste(head, (pad, pad), head)
    scaled = padded.resize((SIZE, SIZE), Image.LANCZOS)

    circle = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(circle).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
    tint = Image.new("RGBA", (SIZE, SIZE), (*TONES[name], 38))
    tint.putalpha(Image.composite(Image.new("L", (SIZE, SIZE), 38), Image.new("L", (SIZE, SIZE), 0), circle))
    out = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    out.alpha_composite(tint)
    out.alpha_composite(scaled)
    out.putalpha(Image.composite(out.getchannel("A"), Image.new("L", (SIZE, SIZE), 0), circle))
    return out


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    source = sys.argv[1]
    theme_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "assets", "themes", "animal-crossing")
    suffix = sys.argv[3] if len(sys.argv) > 3 else "work"
    out_dir = os.path.join(theme_dir, "heads" if suffix == "idle" else f"heads-{suffix}")
    os.makedirs(out_dir, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        probe = Image.open(files[0])
        cell_w = probe.width // 3
        scale = cell_w / 512
        length = max(8, round(SECONDS * 24 / 1))
        step = max(1, round(24 / FPS))

        for index, name in enumerate(NAMES):
            row, col = divmod(index, 3)
            crop = (col * cell_w + 4, row * cell_w + 4, (col + 1) * cell_w - 4, (row + 1) * cell_w - 4)
            thumbs = []
            for path in files:
                cell = Image.open(path).convert("RGBA").crop(crop)
                thumbs.append(np.asarray(cell.convert("RGB").resize((40, 40), Image.BILINEAR)).astype(np.int16))
            best = (1e9, 0)
            for start in range(0, len(thumbs) - length):
                diff = np.abs(thumbs[start] - thumbs[start + length]).mean()
                if diff < best[0]:
                    best = (diff, start)
            picks = list(range(best[1], min(best[1] + length, len(files) - 1), step))
            frames = [
                avatar(name, Image.open(files[i]).convert("RGBA").crop(crop), scale)
                for i in picks
            ]
            path = os.path.join(out_dir, f"{name}.webp")
            frames[0].save(
                path, save_all=True, append_images=frames[1:],
                duration=round(1000 / FPS), loop=0, format="WEBP",
                quality=QUALITY, method=6,
            )
            print(f"{name}.webp: {len(frames)} frames, seam {best[0]:.2f}, {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    main()
