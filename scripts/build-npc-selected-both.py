#!/usr/bin/env python3
"""Build idle + work WebPs with one shared crop per character.

Both states are re-cut from their source videos using the frames listed in
out/<idle|work>/<tone>.json. The crop box is the union bbox across BOTH sets,
so a character keeps exactly the same size and anchor when switching states.

Usage: python3 scripts/build-npc-selected-both.py <idle.mp4> <work.mp4> <idle-sel> <work-sel> <theme-dir>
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


def extract(source, tmp, name):
    target = os.path.join(tmp, name)
    os.makedirs(target, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-i", source, os.path.join(target, "%04d.png")], check=True)
    return sorted(glob.glob(os.path.join(target, "*.png")))


def load_selection(directory, tone):
    path = os.path.join(directory, tone + ".json")
    if not os.path.exists(path):
        return []
    return json.load(open(path)).get("sel") or []


def union(frames):
    result = None
    for frame in frames:
        bounds = frame.getbbox()
        if bounds is None:
            continue
        result = bounds if result is None else (
            min(result[0], bounds[0]), min(result[1], bounds[1]),
            max(result[2], bounds[2]), max(result[3], bounds[3]),
        )
    return result


def main():
    if len(sys.argv) < 6:
        raise SystemExit(__doc__)
    idle_video, work_video, idle_sel, work_sel, theme_dir = sys.argv[1:6]
    with tempfile.TemporaryDirectory() as tmp:
        idle_files = extract(idle_video, tmp, "idle")
        work_files = extract(work_video, tmp, "work")
        probe = Image.open(idle_files[0])
        cell_w, cell_h = probe.width // 3, probe.height // 3
        out_root = theme_dir
        os.makedirs(os.path.join(out_root, "idle"), exist_ok=True)
        os.makedirs(os.path.join(out_root, "work"), exist_ok=True)
        state_frames = {}
        all_bounds = []
        for index, tone in enumerate(NAMES):
            selection_idle = load_selection(idle_sel, tone)
            selection_work = load_selection(work_sel, tone)
            if not selection_idle or not selection_work:
                print(f"{tone}: missing selection, skipped")
                continue
            row, col = divmod(index, 3)
            box = (col * cell_w + INSET, row * cell_h + INSET,
                   (col + 1) * cell_w - INSET, (row + 1) * cell_h - INSET)

            def frames_of(files, selection):
                result = []
                for number in selection:
                    path = files[max(0, min(len(files) - 1, int(number) - 1))]
                    result.append(keyed(Image.open(path).convert("RGBA").crop(box)))
                return result

            idle_frames = frames_of(idle_files, selection_idle)
            work_frames = frames_of(work_files, selection_work)
            state_frames[tone] = (idle_frames, work_frames)
            bounds = union(idle_frames + work_frames)
            if bounds is not None:
                all_bounds.append(bounds)
        if not all_bounds:
            raise SystemExit("no selected frames")
        global_bounds = (
            min(b[0] for b in all_bounds), min(b[1] for b in all_bounds),
            max(b[2] for b in all_bounds), max(b[3] for b in all_bounds),
        )
        pad = 3
        side = max(global_bounds[2] - global_bounds[0], global_bounds[3] - global_bounds[1]) + pad * 2
        cell_side = min(cell_w - INSET * 2, cell_h - INSET * 2)
        side = min(side, cell_side)
        cx, cy = (global_bounds[0] + global_bounds[2]) / 2, (global_bounds[1] + global_bounds[3]) / 2
        left = int(round(min(max(cx - side / 2, 0), cell_side - side)))
        top = int(round(min(max(cy - side / 2, 0), cell_side - side)))
        crop = (left, top, left + side, top + side)
        print(f"shared crop for every character: {side}x{side} at ({left},{top})")
        for tone, (idle_frames, work_frames) in state_frames.items():
            for state, frames in (("idle", idle_frames), ("work", work_frames)):
                small = [frame.crop(crop).resize((SIZE, SIZE), Image.LANCZOS) for frame in frames]
                target = os.path.join(out_root, state, tone + ".webp")
                small[0].save(
                    target, save_all=True, append_images=small[1:],
                    duration=round(1000 / FPS), loop=0, format="WEBP",
                    quality=QUALITY, method=6,
                )
            print(f"{tone}: idle/work 10 frames @ {FPS}fps")


if __name__ == "__main__":
    main()
