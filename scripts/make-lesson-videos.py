#!/usr/bin/env python3
"""Render real narrated lesson videos (Lesson 1 of each course) as MP4s.

Pipeline per lesson: PIL gradient scenes (course artwork, slow zoom) ->
macOS `say` narration (Anna de_DE / Samantha en_US) -> ffmpeg (video))
from imageio-ffmpeg) muxes H.264 + AAC.

Output: web/public/lessons/{de-a1,en-a1,es-a1,fr-a1}-lesson1.mp4
Referenced from LESSON_CONTENT[...].videoSrc in src/lib/courses.ts.

Run:  python3 scripts/make-lesson-videos.py
Deps: Pillow, imageio-ffmpeg (pip install --user imageio-ffmpeg), macOS `say`.
"""

import math
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

try:
    import imageio_ffmpeg

    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = "ffmpeg"

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "lessons"
FPS = 30
W, H = 1280, 720
BW, BH = 1536, 864  # base canvas (crop window pans/zooms inside it)
TAIL_SEC = 0.9

GEORGIA = "/System/Library/Fonts/Supplemental/Georgia.ttf"
GEORGIA_BOLD = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
HELVETICA = "/System/Library/Fonts/Helvetica.ttc"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def lerp_color(stops, t):
    if t <= 0:
        return stops[0]
    if t >= 1:
        return stops[-1]
    seg = t * (len(stops) - 1)
    i = int(seg)
    f = seg - i
    a, b = stops[i], stops[i + 1]
    return tuple(round(a[k] + (b[k] - a[k]) * f) for k in range(3))


def make_base(colors, glow_a, glow_b):
    """Vertical multi-stop gradient, gently rotated, with two soft glows."""
    strip = Image.new("RGB", (1, 256))
    px = strip.load()
    for y in range(256):
        px[0, y] = lerp_color(colors, y / 255)
    img = strip.resize((BW + 400, BH + 400), Image.BICUBIC).rotate(
        16, center=(0, 0), fillcolor=colors[len(colors) // 2]
    )
    # center-crop back to base size
    left = (img.width - BW) // 2
    top = (img.height - BH) // 2
    img = img.crop((left, top, left + BW, top + BH)).convert("RGBA")

    glow = Image.new("RGBA", (BW, BH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([BW * 0.45, BH * 0.45, BW * 1.25, BH * 1.25], fill=glow_a + (170,))
    gd.ellipse([-BW * 0.25, -BH * 0.75, BW * 0.55, BH * 0.35], fill=glow_b + (140,))
    glow = glow.filter(ImageFilter.GaussianBlur(110))
    return Image.alpha_composite(img, glow).convert("RGB")


def wrap(draw, text, fnt, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=fnt) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_scene(base, lesson, scene_idx, n_scenes, line):
    img = base.copy()
    d = ImageDraw.Draw(img, "RGBA")
    cx = BW // 2

    # header
    d.text((56, 44), "K I E Z   A C A D E M Y", font=font(HELVETICA, 25),
           fill=(255, 255, 255, 200), stroke_width=1, stroke_fill=(255, 255, 255, 200))
    label = lesson["course_label"].upper()
    tw = d.textlength(label, font=font(HELVETICA, 23))
    d.text((BW - 56 - tw, 46), label, font=font(HELVETICA, 23), fill=(255, 255, 255, 170))

    y = 258 if scene_idx == 0 else 300
    if scene_idx == 0:
        title_f = font(GEORGIA_BOLD, 52)
        tw = d.textlength(lesson["lesson_title"], font=title_f)
        d.text((cx - tw / 2 + 2, y + 3), lesson["lesson_title"], font=title_f,
               fill=(0, 0, 0, 110))
        d.text((cx - tw / 2, y), lesson["lesson_title"], font=title_f, fill=(255, 255, 255, 255))
        y += 86

    # skill pill
    skill_f = font(HELVETICA, 27)
    sw = d.textlength(lesson["skill"], font=skill_f)
    pill_w, pill_h = sw + 84, 56
    px0, py0 = cx - pill_w / 2, y
    d.rounded_rectangle([px0, py0, px0 + pill_w, py0 + pill_h], radius=28,
                        outline=(255, 255, 255, 220), width=3)
    d.ellipse([px0 + 16, py0 + 15, px0 + 42, py0 + 41], outline=(255, 255, 255, 230), width=3)
    d.line([px0 + 23, py0 + 29, px0 + 28, py0 + 34, px0 + 37, py0 + 22],
           fill=(255, 255, 255, 230), width=3)
    d.text((px0 + 54, py0 + 13), lesson["skill"], font=skill_f, fill=(255, 255, 255, 240))
    y += pill_h + 44

    # caption (the spoken line)
    cap_f = font(GEORGIA, 55)
    for ln in wrap(d, line, cap_f, 1040):
        tw = d.textlength(ln, font=cap_f)
        d.text((cx - tw / 2 + 2, y + 3), ln, font=cap_f, fill=(0, 0, 0, 120))
        d.text((cx - tw / 2, y), ln, font=cap_f, fill=(255, 255, 255, 255))
        y += 70

    # scene dots
    dot_d = 17
    total_w = n_scenes * dot_d + (n_scenes - 1) * 16
    x = cx - total_w / 2
    for i in range(n_scenes):
        col = (255, 255, 255, 255) if i == scene_idx else (255, 255, 255, 110)
        d.ellipse([x, BH - 64, x + dot_d, BH - 64 + dot_d], fill=col)
        x += dot_d + 16
    return img


def narrate_wav(text, voice, rate, out_wav):
    """macOS `say` -> aiff -> wav (44.1k mono s16). Returns duration sec."""
    with tempfile.TemporaryDirectory() as td:
        aiff = os.path.join(td, "line.aiff")
        subprocess.run(["say", "-v", voice, "-r", str(rate), "-o", aiff, text], check=True)
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", aiff, "-ac", "1", "-ar", "44100",
             "-c:a", "pcm_s16le", out_wav],
            check=True,
        )
    with wave.open(out_wav, "rb") as w:
        return w.getnframes() / w.getframerate(), w.getparams()


def render(lesson):
    out = OUT_DIR / f"{lesson['slug']}.mp4"
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"== {lesson['slug']} ({lesson['voice']})", flush=True)
    base = make_base(lesson["colors"], lesson["glow_a"], lesson["glow_b"])

    scenes = []          # (image, audio_wav_path, duration_sec)
    full_audio = []      # raw PCM16 chunks (with tail silence)
    tmpdir = tempfile.mkdtemp(prefix="lessonvid-")
    for i, line in enumerate(lesson["lines"]):
        wav_path = os.path.join(tmpdir, f"line{i}.wav")
        dur, params = narrate_wav(line, lesson["voice"], lesson["rate"], wav_path)
        img = draw_scene(base, lesson, i, len(lesson["lines"]), line)
        scenes.append((img, wav_path, dur + TAIL_SEC))
        with wave.open(wav_path, "rb") as w:
            full_audio.append(w.readframes(w.getnframes()))
        full_audio.append(b"\x00" * int(params.framerate * TAIL_SEC * 2))
        print(f"  scene {i}: {dur:.2f}s narration + tail", flush=True)

    audio_wav = os.path.join(tmpdir, "full.wav")
    with wave.open(audio_wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(44100)
        w.writeframes(b"".join(full_audio))

    cmd = [
        FFMPEG, "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", audio_wav,
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-shortest", str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for img, _wav, dur in scenes:
            n_frames = max(1, math.ceil(dur * FPS))
            for f in range(n_frames):
                t = f / max(1, n_frames - 1)
                # slow zoom-in with a gentle left->right pan
                cw = round(BW - (BW - W) * t) if False else round(W + (BW - W) * (1 - t))
                ch = round(cw * H / W)
                x0 = round((BW - cw) * (0.25 + 0.5 * t))
                y0 = round((BH - ch) / 2)
                frame = img.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.BICUBIC)
                proc.stdin.write(frame.tobytes())
    finally:
        if proc.stdin:
            proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise SystemExit(f"ffmpeg failed for {out} (rc={proc.returncode})")
    mb = out.stat().st_size / 1e6
    print(f"  wrote {out} ({mb:.1f} MB)", flush=True)
    return out


LESSONS = [
    {
        "slug": "de-a1-lesson1",
        "course_label": "Deutsch A1 · Café in Berlin",
        "lesson_title": "Hallo! Greeting Mia",
        "skill": "Greet someone",
        "voice": "Anna",
        "rate": 150,
        "colors": [(4, 50, 59), (10, 85, 99), (20, 96, 127), (47, 111, 184), (111, 116, 201)],
        "glow_a": (217, 70, 239),
        "glow_b": (34, 211, 238),
        "lines": [
            "Hallo! Willkommen in meinem Café.",
            "Ich bin Mia. Und du, wie heißt du?",
            "Schön! Freut mich. Möchtest du einen Kaffee oder einen Tee?",
        ],
    },
    {
        "slug": "en-a1-lesson1",
        "course_label": "English A1 · Everyday Speaking",
        "lesson_title": "Hello! Meeting people",
        "skill": "Introduce yourself",
        "voice": "Samantha",
        "rate": 175,
        "colors": [(43, 16, 85), (91, 33, 182), (219, 39, 119), (245, 158, 11)],
        "glow_a": (251, 113, 133),
        "glow_b": (129, 140, 248),
        "lines": [
            "Hello! Welcome in. My name is Sarah. And you?",
            "Where are you from?",
            "Nice to meet you. Lovely to meet you too.",
        ],
    },
    {
        "slug": "es-a1-lesson1",
        "course_label": "Español A1 · Everyday Speaking",
        "lesson_title": "¡Hola! Meeting people",
        "skill": "Introduce yourself",
        "voice": "Eddy (Spanish (Spain))",
        "rate": 165,
        "colors": [(43, 16, 85), (91, 33, 182), (219, 39, 119), (245, 158, 11)],
        "glow_a": (251, 113, 133),
        "glow_b": (129, 140, 248),
        "lines": [
            "¡Hola! Bienvenido. Me llamo Lucía. ¿Y tú?",
            "¿De dónde eres?",
            "Mucho gusto.",
        ],
    },
    {
        "slug": "fr-a1-lesson1",
        "course_label": "Français A1 · Everyday Speaking",
        "lesson_title": "Bonjour ! Meeting people",
        "skill": "Introduce yourself",
        "voice": "Eddy (French (France))",
        "rate": 165,
        "colors": [(6, 42, 51), (11, 85, 99), (21, 94, 138), (37, 99, 235), (124, 111, 208)],
        "glow_a": (224, 64, 154),
        "glow_b": (45, 212, 191),
        "lines": [
            "Bonjour ! Bienvenue. Je m'appelle Camille. Et toi ?",
            "Tu es d'où ?",
            "Enchantée de te rencontrer.",
        ],
    },
]


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for lesson in LESSONS:
        if only and only not in lesson["slug"]:
            continue
        render(lesson)
    print("done")


if __name__ == "__main__":
    main()
