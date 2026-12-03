#!/usr/bin/env python3
"""Build 10-frame 5 fps circular idle heads from out/idle/*.json selections.

Same selection as the full-body idle sheets: read `sel`, cut the head box from
those source frames, key the background, bake the station-tinted circle and
emit an animated WebP.

Usage: python3 scripts/build-npc-head-selected.py <video.mp4> <selection-dir> <theme-dir> [heads|heads-work]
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
FPS = 5
QUALITY = 82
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
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    source, selection_dir, theme_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    subdir = sys.argv[4] if len(sys.argv) > 4 else 'heads'
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(tmp, "%04d.png")], check=True)
        files = sorted(glob.glob(os.path.join(tmp, "*.png")))
        probe = Image.open(files[0])
        cell_w = probe.width // 3
        scale = cell_w / 512
        out_dir = os.path.join(theme_dir, subdir)
        os.makedirs(out_dir, exist_ok=True)
        for index, tone in enumerate(NAMES):
            meta_path = os.path.join(selection_dir, tone + ".json")
            if not os.path.exists(meta_path):
                print(f"{tone}: no selection, skipped")
                continue
            selection = (json.load(open(meta_path)).get("sel") or [])
            if len(selection) < 2:
                print(f"{tone}: selection too short, skipped")
                continue
            row, col = divmod(index, 3)
            crop = (col * cell_w + 4, row * cell_w + 4, (col + 1) * cell_w - 4, (row + 1) * cell_w - 4)
            frames = []
            for number in selection:
                path = files[max(0, min(len(files) - 1, int(number) - 1))]
                frames.append(avatar(tone, Image.open(path).convert("RGBA").crop(crop), scale))
            target = os.path.join(out_dir, tone + ".webp")
            frames[0].save(
                target, save_all=True, append_images=frames[1:],
                duration=round(1000 / FPS), loop=0, format="WEBP",
                quality=QUALITY, method=6,
            )
            print(f"{tone}: {len(frames)} head frames -> {os.path.getsize(target) // 1024} KB")


if __name__ == "__main__":
    main()
