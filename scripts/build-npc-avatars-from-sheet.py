#!/usr/bin/env python3
"""Cut static circular avatars out of a hand-made 3x3 avatar sheet.

Each cell is trimmed by its alpha bbox; the largest bbox dimension across all
eight cells becomes the shared square side, and every avatar is centered in a
transparent square of that size.

Usage: python3 scripts/build-npc-avatars-from-sheet.py <sheet.png> <theme-dir>
"""
import os
import sys

from PIL import Image

NAMES = ["think", "shell", "read", "write", "search", "web", "agent", "plan"]


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    sheet_path, theme_dir = sys.argv[1], sys.argv[2]
    sheet = Image.open(sheet_path).convert("RGBA")
    cell_w, cell_h = sheet.width // 3, sheet.height // 3
    entries = []
    for index, tone in enumerate(NAMES):
        row, col = divmod(index, 3)
        cell = sheet.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h))
        bounds = cell.getbbox()
        if bounds is None:
            print(f"{tone}: empty cell")
            continue
        entries.append((tone, cell.crop(bounds)))
    if not entries:
        raise SystemExit("no avatars found")
    side = max(max(image.width, image.height) for _, image in entries)
    out_dir = os.path.join(theme_dir, "heads")
    os.makedirs(out_dir, exist_ok=True)
    for tone, image in entries:
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.alpha_composite(image, ((side - image.width) // 2, (side - image.height) // 2))
        target = os.path.join(out_dir, tone + ".png")
        canvas.save(target, optimize=True)
        print(f"{tone}: {image.width}x{image.height} -> {side}x{side}")
    print(f"shared square: {side}x{side}")


if __name__ == "__main__":
    main()
