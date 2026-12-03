#!/usr/bin/env python3
"""Cut circular-head source images out of the 3x3 prop sheet.

The output is a square, transparent, padded head crop per workstation; the
plugin renders it inside a CSS circle on the station tone. Tune HEAD_BOXES
against <theme-dir>/source-sheet.jpg if the sheet is regenerated.

Usage: python3 scripts/build-npc-heads.py [out-dir]
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]
# cell-relative (x, y, size) on the 3x3 sheet, one 512px cell each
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
PAD_RATIO = 0.07
SIZE = 128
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


def keyed(cell):
    rgb = cell.convert("RGB").copy()
    for xy in [(2, 2), (rgb.width - 3, 2), (2, rgb.height - 3), (rgb.width - 3, rgb.height - 3)]:
        ImageDraw.floodfill(rgb, xy, (255, 0, 255), thresh=70)
    arr = np.asarray(rgb)
    mask = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    rgba = np.asarray(cell.convert("RGBA")).copy()
    rgba[:, :, 3] = np.where(mask, 0, 255)
    return Image.fromarray(rgba)


def main():
    theme_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "assets", "themes", "animal-crossing")
    sheet_path = os.path.join(theme_dir, "source-sheet.jpg")
    out_dir = os.path.join(theme_dir, "heads")
    os.makedirs(out_dir, exist_ok=True)
    sheet = Image.open(sheet_path).convert("RGB")
    cell = sheet.width // 3
    for index, name in enumerate(NAMES):
        row, col = divmod(index, 3)
        tile = sheet.crop((col * cell, row * cell, (col + 1) * cell, (row + 1) * cell))
        x, y, size = HEAD_BOXES[name]
        head = keyed(tile.crop((x, y, x + size, y + size)))
        pad = int(size * PAD_RATIO)
        canvas = Image.new("RGBA", (head.width + pad * 2, head.height + pad * 2), (0, 0, 0, 0))
        canvas.paste(head, (pad, pad), head)
        scaled = canvas.resize((SIZE, SIZE), Image.LANCZOS)

        # Bake the circle + station tint into the avatar so the shape is a true
        # circle even if a host clips or overrides the wrapper's CSS radius.
        circle = Image.new("L", (SIZE, SIZE), 0)
        ImageDraw.Draw(circle).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
        tint = Image.new("RGBA", (SIZE, SIZE), (*TONES[name], 38))
        tint.putalpha(Image.composite(Image.new("L", (SIZE, SIZE), 38), Image.new("L", (SIZE, SIZE), 0), circle))
        avatar = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        avatar.alpha_composite(tint)
        avatar.alpha_composite(scaled)
        avatar.putalpha(Image.composite(avatar.getchannel("A"), Image.new("L", (SIZE, SIZE), 0), circle))
        avatar.save(os.path.join(out_dir, f"{name}.webp"), format="WEBP", quality=90, method=6)
        print(f"{name}.webp")


if __name__ == "__main__":
    main()
