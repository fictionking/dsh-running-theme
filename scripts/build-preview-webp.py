#!/usr/bin/env python3
"""Build the animated WebP that the README uses to show the theme preview.

The clip mirrors `ThemePreview` + `useThemeDemo` in client.js: all eight
stations stand on the scene, and one station after another switches from
idle to work while the others stay idle. Frames are composited from the
real theme assets and the real `slots` in theme.json, so the result is the
same picture as the preview panel on the plugin page -- only faster: the
page spends 4 s per phase, this clip spends 0.8 s so the loop stays short.
Each theme's own sprite frame rate, aspect ratio and per-station `npc`
scale/mirror from theme.json are applied, so office and cozy-town both match
what the renderer draws.

Usage:
  python3 scripts/build-preview-webp.py [--theme assets/themes/cozy-town]
          [--out assets/preview-theme.webp] [--width 1024]
          [--phase-ms 800] [--quality 78] [--alpha-quality 100]

The scene artwork has a transparent sky, so the clip keeps its alpha: it
reads correctly on a light or a dark README. Resizing happens in the
premultiplied mode (RGBa) because plain RGBA resampling turns the
transparent edges dark and leaves a hard, blocky outline.
"""
import argparse
import functools
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

TONES = ['think', 'shell', 'read', 'write', 'search', 'web', 'agent', 'plan']
TONES_LABEL = {
    'think': '思考',
    'shell': '命令',
    'read': '文件',
    'write': '写入',
    'search': '搜索',
    'web': '网络',
    'agent': '代理',
    'plan': '计划',
}
DEFAULT_SPRITE_MS = 200
LABELS = {'idle': '空闲', 'work': '干活'}
FONT_CANDIDATES = [
    '/System/Library/Fonts/Hiragino Sans GB.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
]


@functools.lru_cache(maxsize=8)
def pick_font(size):
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def resize_rgba(image, size):
    """Resize premultiplied so transparent edges do not pick up dark fringes."""
    return image.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')


def composite(base, sprite, box):
    """Source-over a sprite on the canvas, clipping anything that overflows."""
    x, y = box
    left, top = max(0, x), max(0, y)
    right = min(base.width, x + sprite.width)
    bottom = min(base.height, y + sprite.height)
    if right <= left or bottom <= top:
        return base
    patch = Image.alpha_composite(
        base.crop((left, top, right, bottom)),
        sprite.crop((left - x, top - y, right - x, bottom - y)),
    )
    base.paste(patch, (left, top))
    return base


def frame_durations(path):
    """Return the ANMF frame durations (ms) of a WebP, empty when it is static."""
    data = Path(path).read_bytes()
    if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        return []
    pos = 12
    durations = []
    while pos + 8 <= len(data):
        fourcc = data[pos:pos + 4]
        size = int.from_bytes(data[pos + 4:pos + 8], 'little')
        body = data[pos + 8:pos + 8 + size]
        if fourcc == b'ANMF' and len(body) >= 15:
            durations.append(int.from_bytes(body[12:15], 'little'))
        pos += 8 + size + (size & 1)
    return durations


def load_frames(path):
    """Return every frame of a (possibly animated) sprite as RGBA."""
    frames = []
    with Image.open(path) as image:
        for index in range(getattr(image, 'n_frames', 1)):
            image.seek(index)
            frames.append(image.convert('RGBA'))
    return frames


def sprite_for(root, template, tone):
    """Resolve `idle/{tone}.webp` and fall back to `.png`, like the client."""
    relative = template.format(tone=tone)
    for candidate in (relative, relative.rsplit('.', 1)[0] + '.png'):
        target = root / candidate
        if target.exists():
            return load_frames(target)
    raise FileNotFoundError(f'missing sprite for {tone}: {relative}')


@functools.lru_cache(maxsize=16)
def draw_label(size, text):
    """Draw the demo pill at 4x and hand back a downscaled RGBA overlay."""
    _, height = size
    scale = 4
    font = pick_font(round(height * 0.064) * scale)
    probe = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    left, top, right, bottom = probe.textbbox((0, 0), text, font=font)
    pad_x, pad_y = 8 * scale, 2 * scale
    chip_w = (right - left) + pad_x * 2
    chip_h = (bottom - top) + pad_y * 2
    margin_x, margin_y = 8 * scale, 6 * scale
    overlay = Image.new('RGBA', (chip_w + margin_x * 2, chip_h + margin_y * 2), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rounded_rectangle(
        (margin_x, margin_y, margin_x + chip_w, margin_y + chip_h),
        radius=chip_h // 2,
        fill=(0, 0, 0, 158),
    )
    draw.text(
        (margin_x + pad_x, margin_y + pad_y - top),
        text,
        font=font,
        fill=(255, 255, 255, 255),
    )
    overlay = overlay.resize(
        (overlay.width // scale, overlay.height // scale), Image.LANCZOS
    )
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    layer.alpha_composite(overlay, (0, 0))
    return layer


def sprite_tick(theme_dir, template):
    """Frame interval of the idle sprites (5 fps for cozy-town, 12 for office)."""
    durations = frame_durations(theme_dir / template.format(tone='think'))
    values = sorted(set(durations))
    if not values:
        return DEFAULT_SPRITE_MS
    return values[len(values) // 2]


def build(theme_dir, out_path, width, phase_ms, quality, alpha_quality=100):
    theme_dir = Path(theme_dir)
    manifest = json.loads((theme_dir / 'theme.json').read_text('utf-8'))
    aspect = float(manifest.get('aspect') or 5.128)
    height = max(1, round(width / aspect))

    scene_path = theme_dir / (manifest.get('scene') or 'scene.webp')
    with Image.open(scene_path) as scene:
        backdrop = resize_rgba(scene.convert('RGBA'), (width, height))

    assets = manifest.get('assets') or {}
    idle_tpl = assets.get('idle') or 'idle/{tone}.webp'
    work_tpl = assets.get('work') or 'work/{tone}.webp'
    slots = manifest.get('slots') or {}

    def slot_for(tone, phase):
        row = (slots.get(phase) or {}).get(tone) or (slots.get('idle') or {}).get(tone)
        if not row:
            raise KeyError(f'theme.json has no slot for {tone}')
        return row

    tick = sprite_tick(theme_dir, idle_tpl)
    # Play each phase for a whole number of sprite frames so the loops stay smooth.
    phase_ms = max(tick * 2, round(phase_ms / tick) * tick)

    # Pre-scale every sprite frame once; pasting is what the loop repeats.
    # Keep each sprite's own aspect ratio and apply the theme's per-station
    # scale / mirror, exactly like the renderer does at runtime.
    npc_map = manifest.get('npc') or {}

    def npc_for(tone, phase):
        row = npc_map.get(tone) or {}
        config = row.get(phase) or row or {}
        scale = float(config.get('scale') or 1)
        return max(0.3, min(3.0, scale)), config.get('flip') is True

    prepared = {}
    for tone in TONES:
        for phase, template in (('idle', idle_tpl), ('work', work_tpl)):
            base_height = max(1, round(height * slot_for(tone, phase)['height'] / 100.0))
            scale, flip = npc_for(tone, phase)
            sprite_height = max(1, round(base_height * scale))
            frames = []
            for frame in sprite_for(theme_dir, template, tone):
                sprite_width = max(1, round(sprite_height * frame.width / frame.height))
                scaled = resize_rgba(frame, (sprite_width, sprite_height))
                frames.append(ImageOps.mirror(scaled) if flip else scaled)
            prepared[(tone, phase)] = frames

    steps = len(TONES) * 2
    total_ms = steps * phase_ms
    count = total_ms // tick
    frames = []
    for index in range(count):
        t = index * tick
        step = t // phase_ms
        tone = TONES[(step // 2) % len(TONES)]
        phase = 'work' if step % 2 else 'idle'
        frame = Image.new('RGBA', (width, height), (0, 0, 0, 0))
        frame.alpha_composite(backdrop)
        sprite_index = index
        for other in TONES:
            other_phase = 'work' if (other == tone and phase == 'work') else 'idle'
            slot = slot_for(other, other_phase)
            frames_for = prepared[(other, other_phase)]
            sprite = frames_for[sprite_index % len(frames_for)]
            left = round(width * slot['left'] / 100 - sprite.width / 2)
            top = round(height - height * slot['bottom'] / 100 - sprite.height)
            frame = composite(frame, sprite, (left, top))
        label = draw_label((width, height), f'{TONES_LABEL[tone]} · {LABELS[phase]}')
        frame = Image.alpha_composite(frame, label)
        frames.append(frame)

    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        out_path,
        'WEBP',
        save_all=True,
        append_images=frames[1:],
        duration=tick,
        loop=0,
        quality=quality,
        alpha_quality=alpha_quality,
        method=6,
        minimize_size=True,
    )
    kib = out_path.stat().st_size / 1024
    print(f'wrote {out_path} · {width}x{height} · {len(frames)} frames · '
          f'{total_ms / 1000:g}s loop · {kib:.0f} KiB')


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--theme', default='assets/themes/cozy-town')
    parser.add_argument('--out', default='assets/preview-theme.webp')
    parser.add_argument('--width', type=int, default=1024)
    parser.add_argument('--phase-ms', type=int, default=800)
    parser.add_argument('--quality', type=int, default=78)
    parser.add_argument('--alpha-quality', type=int, default=100)
    args = parser.parse_args()
    build(
        root / args.theme,
        root / args.out,
        args.width,
        args.phase_ms,
        args.quality,
        args.alpha_quality,
    )


if __name__ == '__main__':
    main()
