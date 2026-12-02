#!/usr/bin/env python3
"""
Generates the placeholder showcase footage: public/media/showcase.mp4 + showcase-poster.jpg.

It is an abstract, seamlessly looping network animation, deliberately labelled
"PLACEHOLDER" in the frame so nobody mistakes it for real project footage.
Replace both files with a real screen recording and set `showcase.video.placeholder`
to false in src/content/site.ts.

Usage:  python3 scripts/make-media.py            (needs numpy, Pillow, ffmpeg)
"""
import math
import pathlib
import subprocess
import sys
import numpy as np

from PIL import Image, ImageDraw, ImageFont

W, H, SS = 960, 540, 2          
FPS, SECONDS = 24, 6
N_FRAMES = FPS * SECONDS
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "media"

CRIMSON = np.array([225, 29, 63], dtype=np.float32)
BONE = np.array([240, 237, 230], dtype=np.float32)
VOLT = np.array([74, 130, 255], dtype=np.float32)
BG = (5, 5, 7)

rng = np.random.default_rng(7)
N = 70
base = np.column_stack([rng.uniform(0.06, 0.94, N), rng.uniform(0.1, 0.9, N)])
amp = rng.uniform(0.012, 0.05, (N, 2))
freq = rng.integers(1, 3, (N, 2))               # integer cycles per loop → seamless
phase = rng.uniform(0, 2 * math.pi, (N, 2))
kind = rng.random(N)                              # a few bone-white nodes, one volt accent
volt_idx = int(rng.integers(0, N))

# Edges: nearest neighbours on the base layout (stable topology across frames).
pairs = set()
for i in range(N):
    d = np.hypot(*(base - base[i]).T)
    for j in np.argsort(d)[1:4]:
        if d[j] < 0.2:
            pairs.add((min(i, int(j)), max(i, int(j))))
edges = sorted(pairs)
pulse_phase = rng.random(len(edges))
pulse_on = rng.random(len(edges)) > 0.55

try:
    FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15 * SS)
except OSError:
    FONT = ImageFont.load_default()


def positions(t: float) -> np.ndarray:
    a = 2 * math.pi * t
    return base + amp * np.sin(a * freq + phase)


def render(frame: int) -> Image.Image:
    t = frame / N_FRAMES
    p = positions(t) * np.array([W * SS, H * SS])
    img = Image.new("RGB", (W * SS, H * SS), BG)
    d = ImageDraw.Draw(img, "RGBA")

    # soft vignette-ish centre glow (cheap: a few translucent discs)
    cx, cy = W * SS * 0.5, H * SS * 0.5
    for r, a in ((520, 5), (380, 6), (240, 7)):
        rr = r * SS
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(225, 29, 63, a))

    for k, (i, j) in enumerate(edges):
        x0, y0 = p[i]
        x1, y1 = p[j]
        d.line([x0, y0, x1, y1], fill=(225, 29, 63, 90), width=SS)
        if pulse_on[k]:
            s = (t * 2 + pulse_phase[k]) % 1.0          # 2 passes per loop → seamless
            px, py = x0 + (x1 - x0) * s, y0 + (y1 - y0) * s
            r = 3.2 * SS
            d.ellipse([px - r * 2.2, py - r * 2.2, px + r * 2.2, py + r * 2.2], fill=(240, 237, 230, 26))
            d.ellipse([px - r, py - r, px + r, py + r], fill=(240, 237, 230, 230))

    for i in range(N):
        x, y = p[i]
        if i == volt_idx:
            col, r = tuple(int(c) for c in VOLT), 6.5 * SS
        elif kind[i] > 0.93:
            col, r = tuple(int(c) for c in BONE), 5 * SS
        else:
            col, r = tuple(int(c) for c in CRIMSON), (2.6 + 2.2 * kind[i] ** 3) * SS
        d.ellipse([x - r * 2, y - r * 2, x + r * 2, y + r * 2], fill=col + (28,))
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (255,))

    # Right-aligned: the page's play/pause button sits bottom-left of the screen.
    label = "PLACEHOLDER FOOTAGE"
    d.text(((W - 24) * SS, (H - 22) * SS), label, font=FONT, fill=(160, 158, 168, 255), anchor="rs")
    return img.resize((W, H), Image.LANCZOS)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    mp4 = OUT / "showcase.mp4"
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "30",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    poster = None
    for f in range(N_FRAMES):
        im = render(f)
        if f == 18:                                   # a frame with pulses mid-flight
            poster = im.copy()
        proc.stdin.write(im.tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        print("ffmpeg failed", file=sys.stderr)
        return 1
    assert poster is not None
    poster.save(OUT / "showcase-poster.jpg", quality=82, optimize=True, progressive=True)
    print(f"wrote {mp4} ({mp4.stat().st_size // 1024} kB) and showcase-poster.jpg")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
