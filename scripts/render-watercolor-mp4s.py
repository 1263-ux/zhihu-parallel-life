#!/usr/bin/env python3
"""
scripts/render-watercolor-mp4s.py
Pure PIL + NumPy + FFmpeg renderer (zero cv2 dependency).
Renders all 7 hand-painted watercolor scenes into genuine, unmistakable 24fps H.264 `.mp4`
animated clips (6.0s = 144 frames, seamless cyclical loop) in `media/flow/` & `web/public/flow/`:
- 2.5D foreground/background depth parallax camera
- Articulated localized bilinear mesh deformation (fox head-tilt & tail-wag, hand writing with pen,
  walking step cadence, chopsticks lifting, window breeze push, ginkgo canopy wind wave)
- Vivid watercolor weather & world motion (zipping train-window poles & clouds, gliding street
  headlights in rain, tumbling golden ginkgo leaves, curling steam plumes, lamp light cones & dust motes)
"""
import concurrent.futures
import glob
import json
import math
import os
import shutil
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets-pack"
FLOW_DIR = ROOT / "media" / "flow"
PUB_FLOW_DIR = ROOT / "web" / "public" / "flow"

W, H = 960, 720
FPS = 24
DURATION_SEC = 6
TOTAL_FRAMES = FPS * DURATION_SEC  # 144 frames -> exact 2*pi seamless loop

FLOW_DIR.mkdir(parents=True, exist_ok=True)
PUB_FLOW_DIR.mkdir(parents=True, exist_ok=True)


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    local_app_data = os.environ.get("LOCALAPPDATA", "")
    if local_app_data:
        candidates = glob.glob(
            os.path.join(local_app_data, "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg_*", "**", "ffmpeg.exe"),
            recursive=True,
        )
        if candidates:
            return candidates[0]
    raise RuntimeError("ffmpeg executable not found in PATH or WinGet packages")


FFMPEG_BIN = find_ffmpeg()


def make_gaussian_blob(cx: float, cy: float, rx: float, ry: float) -> np.ndarray:
    y, x = np.ogrid[:H, :W]
    val = ((x - cx) / float(rx)) ** 2 + ((y - cy) / float(ry)) ** 2
    return np.exp(-0.5 * val).astype(np.float32)


BASE_X, BASE_Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))

# Soft vignette depth map (foreground subject moves more than outer frame for 2.5D parallax)
DEPTH_MAP = make_gaussian_blob(W * 0.52, H * 0.56, W * 0.34, H * 0.36)


def remap_bilinear(base_rgb_f32: np.ndarray, src_x: np.ndarray, src_y: np.ndarray) -> np.ndarray:
    """Fast vectorized bilinear sampler in pure NumPy."""
    sx = np.clip(src_x, 0.0, W - 1.001)
    sy = np.clip(src_y, 0.0, H - 1.001)
    x0 = sx.astype(np.int32)
    y0 = sy.astype(np.int32)
    x1 = x0 + 1
    y1 = y0 + 1
    wx = (sx - x0)[:, :, None]
    wy = (sy - y0)[:, :, None]

    top = base_rgb_f32[y0, x0] * (1.0 - wx) + base_rgb_f32[y0, x1] * wx
    bot = base_rgb_f32[y1, x0] * (1.0 - wx) + base_rgb_f32[y1, x1] * wx
    return top * (1.0 - wy) + bot * wy


def add_soft_glow(frame_f32: np.ndarray, cx: float, cy: float, rx: float, ry: float, rgb_tint, strength: float) -> np.ndarray:
    if strength <= 0.005:
        return frame_f32
    mask = make_gaussian_blob(cx, cy, rx, ry)[:, :, None] * float(strength)
    tint = np.array(rgb_tint, dtype=np.float32).reshape((1, 1, 3))
    return np.clip(frame_f32 * (1.0 - mask * 0.38) + tint * mask, 0.0, 255.0)


def draw_ginkgo_leaf(draw: ImageDraw.ImageDraw, x: float, y: float, size: float, angle_deg: float, rgb_color, alpha: float):
    if alpha <= 0.02 or x < -35 or x > W + 35 or y < -35 or y > H + 35:
        return
    rad = math.radians(angle_deg)
    c, s = math.cos(rad), math.sin(rad)

    pts_local = [
        (0.0, 0.40),
        (-0.78, -0.35),
        (-0.98, -0.88),
        (-0.26, -1.02),
        (0.0, -0.68),
        (0.26, -1.02),
        (0.98, -0.88),
        (0.78, -0.35),
    ]
    pts = []
    for lx, ly in pts_local:
        px = x + (lx * c - ly * s) * size
        py = y + (lx * s + ly * c) * size
        pts.append((px, py))

    a_int = int(max(0, min(255, round(alpha * 255))))
    outline_a = int(max(0, min(255, round(alpha * 155))))
    draw.polygon(pts, fill=(rgb_color[0], rgb_color[1], rgb_color[2], a_int), outline=(145, 92, 38, outline_a))


def draw_steam_plume(steam_draw: ImageDraw.ImageDraw, base_x: float, base_y: float, phase: float, height_px=78.0, spread=9.5, opacity=0.52):
    for p_idx in range(3):
        prog = (phase + p_idx * 0.3333) % 1.0
        local_alpha = math.sin(prog * math.pi) * opacity
        if local_alpha <= 0.02:
            continue
        pts = []
        for s_i in range(12):
            u = s_i / 11.0
            yy = base_y - (prog * 0.52 + u * 0.68) * height_px
            xx = base_x + (p_idx - 1) * 7.5 + math.sin(u * 4.4 + phase * 2.0 * math.pi + p_idx) * spread * (0.4 + u)
            pts.append((xx, yy))
        a_int = int(max(0, min(255, round(local_alpha * 255))))
        steam_draw.line(pts, fill=(255, 252, 246, a_int), width=5)


def blend_rgba_onto_rgb_f32(frame_f32: np.ndarray, overlay_img: Image.Image) -> np.ndarray:
    ov = np.asarray(overlay_img, dtype=np.float32)
    alpha = ov[:, :, 3:4] / 255.0
    return frame_f32 * (1.0 - alpha) + ov[:, :, :3] * alpha


# Dynamic motion preset registry for all 18 new choice-specific v6 scenes
NEW_SCENE_PRESETS = {
    "phd-a1-stay": {
        "motion": "write_left",
        "glow": (785, 365, 160, 130, (255, 208, 125), 0.24),
        "steam": (815, 445, 62, 0.44),
        "twinkle": [(645, 290), (705, 255), (765, 235), (840, 275), (670, 340)],
    },
    "phd-a2-stay": {
        "motion": "walk",
        "glow": (620, 210, 220, 175, (255, 226, 158), 0.24),
        "leaves": ("ginkgo", 14, 150, 740),
    },
    "phd-a2-go": {
        "motion": "desk_focus",
        "glow": (395, 295, 180, 145, (255, 208, 128), 0.28),
        "motes": (250, 480, 14),
        "dawn": (680, 195, 210, 140),
    },
    "phd-a3-stay": {
        "motion": "calm_sit",
        "glow": (475, 180, 200, 155, (255, 214, 136), 0.28),
        "steam": (475, 435, 76, 0.54),
    },
    "phd-a3-go": {
        "motion": "breeze_stand",
        "glow": (520, 190, 235, 185, (255, 226, 148), 0.28),
        "leaves": ("ginkgo", 24, 120, 780),
    },
    "t1h-a0-stay": {
        "motion": "write_center",
        "glow": (460, 300, 165, 135, (255, 206, 124), 0.26),
        "rain": (110, 420, 32),
        "twinkle": [(185, 255), (245, 225), (310, 275), (365, 240)],
    },
    "t1h-a1-stay": {
        "motion": "desk_focus",
        "glow": (440, 320, 170, 135, (255, 205, 125), 0.24),
        "twinkle": [(175, 210), (245, 185), (320, 245), (710, 205), (780, 235), (820, 295)],
        "car_light": (160, 365, 240),
    },
    "t1h-a1-go": {
        "motion": "breeze_room",
        "glow": (520, 220, 235, 180, (255, 228, 152), 0.28),
        "steam": (615, 445, 68, 0.48),
        "motes": (280, 520, 16),
    },
    "t1h-a2-go": {
        "motion": "walk",
        "glow": (490, 250, 220, 165, (255, 204, 120), 0.28),
        "twinkle": [(260, 215), (390, 195), (565, 205), (695, 225)],
        "motes": (240, 490, 12),
    },
    "t1h-a3-go": {
        "motion": "walk",
        "glow": (480, 240, 250, 160, (255, 194, 138), 0.28),
        "twinkle": [(215, 345), (305, 355), (415, 340), (545, 350), (655, 345), (745, 355)],
        "water_glint": True,
    },
    "cvp-a0-stay": {
        "motion": "write_center",
        "glow": (495, 210, 230, 175, (255, 232, 168), 0.24),
        "motes": (240, 510, 15),
    },
    "cvp-a0-go": {
        "motion": "write_center",
        "glow": (455, 285, 185, 145, (255, 210, 120), 0.30),
        "motes": (260, 480, 14),
        "twinkle": [(220, 165), (275, 145), (705, 160), (755, 190)],
    },
    "cvp-a1-stay": {
        "motion": "desk_focus",
        "glow": (495, 315, 180, 140, (255, 208, 128), 0.24),
        "steam": (365, 455, 66, 0.48),
        "twinkle": [(655, 235), (735, 250), (800, 270)],
    },
    "cvp-a1-go": {
        "motion": "calm_sit",
        "glow": (510, 225, 220, 175, (255, 230, 162), 0.24),
        "steam": (370, 450, 68, 0.48),
        "motes": (280, 480, 12),
    },
    "cvp-a2-stay": {
        "motion": "breeze_stand",
        "glow": (540, 215, 235, 170, (255, 232, 172), 0.22),
        "clouds": True,
    },
    "cvp-a2-go": {
        "motion": "cycle",
        "glow": (535, 205, 240, 180, (255, 218, 138), 0.28),
        "leaves": ("ginkgo", 24, 140, 760),
    },
    "cvp-a3-stay": {
        "motion": "walk",
        "glow": (510, 210, 250, 180, (255, 230, 160), 0.26),
        "clouds": True,
        "motes": (220, 520, 14),
    },
    "cvp-a3-go": {
        "motion": "calm_sit",
        "glow": (495, 215, 235, 180, (255, 224, 146), 0.28),
        "steam": (480, 445, 74, 0.52),
        "motes": (260, 500, 14),
    },
}


def render_scene(scene_id: str, src_filename: str, force: bool = False):
    src_path = ASSETS_DIR / src_filename
    if not src_path.exists():
        raise FileNotFoundError(f"Missing {src_path}")

    out_flow = FLOW_DIR / f"{scene_id}.mp4"
    out_pub = PUB_FLOW_DIR / f"{scene_id}.mp4"
    if not force and out_flow.exists() and out_flow.stat().st_size > 50_000 and out_pub.exists():
        print(f"SKIP existing MP4: {out_flow.name}")
        return

    pil_src = Image.open(src_path).convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    base_rgb_f32 = np.asarray(pil_src, dtype=np.float32)

    preset = NEW_SCENE_PRESETS.get(scene_id)

    # Precompute localized deformation masks per scene
    masks = {}
    if scene_id == "cover-ginkgo":
        masks["canopy"] = make_gaussian_blob(330, 160, 220, 125)
        masks["fox_head"] = make_gaussian_blob(556, 405, 62, 56)
        masks["fox_tail"] = make_gaussian_blob(642, 535, 66, 48)
        masks["book_page"] = make_gaussian_blob(375, 435, 72, 44)
    elif scene_id == "night-desk":
        masks["head"] = make_gaussian_blob(595, 258, 75, 70)
        masks["torso"] = make_gaussian_blob(595, 445, 118, 112)
        masks["arm_mug"] = make_gaussian_blob(435, 455, 88, 58)
    elif scene_id == "pack-box":
        masks["walker"] = make_gaussian_blob(482, 435, 98, 198)
        masks["trees_r"] = make_gaussian_blob(695, 255, 180, 170)
    elif scene_id == "lab-lamp":
        masks["head"] = make_gaussian_blob(625, 295, 80, 76)
        masks["hand_pen"] = make_gaussian_blob(515, 475, 66, 46)
        masks["trees_win"] = make_gaussian_blob(470, 235, 92, 98)
    elif scene_id == "rain-convenience":
        masks["head"] = make_gaussian_blob(425, 315, 68, 64)
        masks["arm_chop"] = make_gaussian_blob(495, 395, 62, 56)
        masks["pendants"] = make_gaussian_blob(295, 165, 165, 68)
    elif scene_id == "train-sunset":
        masks["rider"] = make_gaussian_blob(685, 395, 118, 178)
        masks["clouds"] = make_gaussian_blob(395, 225, 200, 110)
        masks["win_mask"] = make_gaussian_blob(395, 265, 180, 118)[:, :, None]
    elif scene_id == "morning-window":
        masks["person"] = make_gaussian_blob(635, 435, 118, 178)
        masks["win_left"] = make_gaussian_blob(365, 295, 68, 168)
        masks["outside"] = make_gaussian_blob(485, 265, 98, 148)
    elif preset is not None:
        masks["subject"] = make_gaussian_blob(500, 395, 130, 180)
        masks["hand"] = make_gaussian_blob(430, 420, 75, 60)
        masks["bg_top"] = make_gaussian_blob(480, 185, 280, 130)

    ffmpeg_cmd = [
        FFMPEG_BIN,
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-an",
        "-c:v",
        "libx264",
        "-profile:v",
        "main",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "20",
        "-movflags",
        "+faststart",
        str(out_flow),
    ]

    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    for f in range(TOTAL_FRAMES):
        u = f / float(TOTAL_FRAMES)  # [0..1)
        theta = 2.0 * math.pi * u
        s1 = math.sin(theta)
        c1 = math.cos(theta)
        s2 = math.sin(2.0 * theta)
        c2 = math.cos(2.0 * theta)

        # Global 2.5D gentle camera glide + foreground/background depth parallax
        dx = (c1 * 6.5) * (0.42 + 0.90 * DEPTH_MAP)
        dy = (s1 * 4.2) * (0.42 + 0.90 * DEPTH_MAP)

        # Scene-specific articulated motion fields
        if scene_id == "cover-ginkgo":
            dx += masks["canopy"] * (s1 * 9.5 + s2 * 3.2)
            dy += masks["canopy"] * (c2 * 3.8)
            dx += masks["fox_head"] * (s1 * 6.8)
            dy += masks["fox_head"] * (c1 * 4.5)
            dx += masks["fox_tail"] * (s2 * 13.5)
            dy -= masks["book_page"] * (0.5 + 0.5 * s2) * 8.2

        elif scene_id == "night-desk":
            dx += masks["head"] * (s1 * 6.8)
            dy += masks["head"] * (c1 * 4.0)
            dy += masks["torso"] * (s1 * 5.0)
            dx -= masks["arm_mug"] * (0.5 + 0.5 * s1) * 7.2
            dy -= masks["arm_mug"] * (0.5 + 0.5 * s1) * 5.5

        elif scene_id == "pack-box":
            # Two-step walking cadence per 6s loop (4 distinct footfalls)
            walk_bob = abs(math.sin(2.0 * theta)) * 9.5 - 4.5
            walk_sway = math.sin(2.0 * theta) * 6.8
            dx += masks["walker"] * walk_sway
            dy += masks["walker"] * walk_bob
            dx += masks["trees_r"] * (s1 * 8.5)

        elif scene_id == "lab-lamp":
            # Fountain pen actively writing across notebook lines + subtle reading nod
            pen_x = math.sin(3.0 * theta) * 11.5
            pen_y = math.cos(6.0 * theta) * 3.8
            dx += masks["hand_pen"] * pen_x
            dy += masks["hand_pen"] * pen_y
            dy += masks["head"] * (s1 * 5.2)
            dx += masks["head"] * (c1 * 3.6)
            dx += masks["trees_win"] * (s1 * 5.5)

        elif scene_id == "rain-convenience":
            # Lifting chopsticks from hot bowl + breathing + pendant light sway
            lift = 0.5 + 0.5 * s1
            dx += masks["arm_chop"] * (lift * 8.0)
            dy += masks["arm_chop"] * (lift * 9.2)
            dy += masks["head"] * (-lift * 4.2)
            dx += masks["pendants"] * (s1 * 4.8)

        elif scene_id == "train-sunset":
            # Subtle rhythmic high-speed rail vibration + fast drifting clouds outside window
            rail_bump = math.sin(3.0 * theta) * 3.4 + math.sin(6.0 * theta) * 1.4
            dy += masks["rider"] * rail_bump
            dx += masks["clouds"] * (s1 * 18.0)

        elif scene_id == "morning-window":
            # Pushing window open wider into morning breeze + breathing
            push = 0.5 + 0.5 * s1
            dx -= masks["win_left"] * (push * 9.0)
            dx -= masks["person"] * (push * 5.2)
            dy += masks["person"] * (c1 * 4.2)
            dx += masks["outside"] * (s1 * 6.5)

        elif preset is not None:
            mtype = preset.get("motion", "calm_sit")
            if mtype == "walk":
                dx += masks["subject"] * (math.sin(2.0 * theta) * 6.2)
                dy += masks["subject"] * (abs(math.sin(2.0 * theta)) * 8.0 - 4.0)
                dx += masks["bg_top"] * (s1 * 7.5)
            elif mtype == "cycle":
                dx += masks["subject"] * (s2 * 5.2)
                dy += masks["subject"] * (math.sin(3.0 * theta) * 4.6)
                dx += masks["bg_top"] * (s1 * 12.0)
            elif mtype in ("write_left", "write_center"):
                dx += masks["hand"] * (math.sin(3.0 * theta) * 9.5)
                dy += masks["hand"] * (math.cos(6.0 * theta) * 3.5)
                dy += masks["subject"] * (s1 * 4.2)
            elif mtype == "desk_focus":
                dx += masks["subject"] * (s1 * 5.0)
                dy += masks["subject"] * (c1 * 4.0)
            elif mtype == "breeze_room":
                dx += masks["bg_top"] * (s1 * 9.5 + s2 * 2.5)
                dy += masks["subject"] * (s1 * 4.0)
            elif mtype == "breeze_stand":
                dx += masks["bg_top"] * (s1 * 8.5)
                dx += masks["subject"] * (s1 * 4.2)
                dy += masks["subject"] * (c1 * 3.8)
            else:
                dx += masks["subject"] * (s1 * 4.2)
                dy += masks["subject"] * (c1 * 3.6)
                dx += masks["bg_top"] * (s1 * 5.5)

        frame_f32 = remap_bilinear(base_rgb_f32, BASE_X - dx, BASE_Y - dy)

        # Overlay sharp & blurred weather/world layers
        sharp_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sharp_draw = ImageDraw.Draw(sharp_ov, "RGBA")
        soft_ov = None

        if scene_id == "cover-ginkgo":
            glow_str = 0.24 + 0.16 * (0.5 + 0.5 * s2)
            frame_f32 = add_soft_glow(frame_f32, 425, 195, 165, 145, (255, 218, 142), glow_str)
            for i in range(22):
                p = (u * (1.0 if i % 2 == 0 else 2.0) + i * 0.045) % 1.0
                lx = 165 + ((i * 47) % 580) - p * 155 + math.sin(theta + i) * 26
                ly = 45 + p * 590
                ang = p * 250 + math.sin(theta * 2 + i) * 38
                al = math.sin(p * math.pi) * 0.88
                color = (242, 186, 58) if i % 2 == 0 else (228, 154, 42)
                draw_ginkgo_leaf(sharp_draw, lx, ly, 11.5 + (i % 4) * 2.5, ang, color, al)

        elif scene_id == "night-desk":
            glow_str = 0.25 + 0.16 * (0.5 + 0.5 * s2)
            frame_f32 = add_soft_glow(frame_f32, 418, 285, 150, 130, (255, 202, 120), glow_str)
            mon_str = 0.12 + 0.10 * (0.5 + 0.5 * math.sin(3.0 * theta))
            frame_f32 = add_soft_glow(frame_f32, 795, 325, 105, 72, (155, 205, 248), mon_str)
            # Passing distant car light on rainy glass
            car_p = (u * 1.0) % 1.0
            frame_f32 = add_soft_glow(
                frame_f32,
                130 + car_p * 235,
                345 - car_p * 18,
                48,
                30,
                (145, 205, 255),
                math.sin(car_p * math.pi) * 0.28,
            )
            for i in range(36):
                speed = 2 if i % 2 == 0 else 3
                p = (u * speed + i * 0.061) % 1.0
                rx = 115 + ((i * 31) % 275) - p * 28
                ry = 78 + p * 370
                al = math.sin(p * math.pi) * 0.58
                if al > 0.08:
                    a_int = int(round(al * 255))
                    sharp_draw.line([(rx, ry), (rx - 8, ry + 38)], fill=(215, 234, 252, a_int), width=2 if i % 3 == 0 else 1)

            soft_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            draw_steam_plume(ImageDraw.Draw(soft_ov, "RGBA"), 358, 415, (u * 2.0) % 1.0, height_px=72, opacity=0.48)
            soft_ov = soft_ov.filter(ImageFilter.GaussianBlur(radius=3.0))

        elif scene_id == "pack-box":
            glow_str = 0.24 + 0.16 * (0.5 + 0.5 * s1)
            frame_f32 = add_soft_glow(frame_f32, 685, 225, 230, 195, (255, 222, 145), glow_str)
            for i in range(24):
                p = (u * (1.0 if i % 3 else 2.0) + i * 0.042) % 1.0
                lx = 500 + ((i * 37) % 360) - p * 215 + math.sin(theta * 2 + i) * 28
                ly = 45 + p * 600
                ang = p * 280 + i * 25
                al = math.sin(p * math.pi) * 0.90
                color = (244, 188, 54) if i % 2 == 0 else (232, 158, 40)
                draw_ginkgo_leaf(sharp_draw, lx, ly, 11 + (i % 4) * 2.6, ang, color, al)

        elif scene_id == "lab-lamp":
            glow_str = 0.30 + 0.18 * (0.5 + 0.5 * s2)
            frame_f32 = add_soft_glow(frame_f32, 325, 365, 195, 150, (255, 210, 118), glow_str)
            # Twinkling night stars outside window
            for sx, sy, ph in [(415, 152, 0.0), (455, 128, 1.4), (522, 146, 2.5), (552, 182, 3.8)]:
                tw = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(2.0 * theta + ph))
                r = 2.0 + tw * 1.8
                sharp_draw.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 250, 236, int(tw * 220)))
            # Floating golden dust motes in banker's lamp beam
            for m_i in range(16):
                mp = (u + m_i * 0.0625) % 1.0
                mx = 240 + ((m_i * 29) % 255) + math.sin(theta + m_i) * 18
                my = 475 - mp * 195
                al = math.sin(mp * math.pi) * 0.68
                r = 2.2 + (m_i % 2) * 1.2
                sharp_draw.ellipse([mx - r, my - r, mx + r, my + r], fill=(255, 228, 152, int(al * 255)))

        elif scene_id == "rain-convenience":
            glow_str = 0.22 + 0.15 * (0.5 + 0.5 * s1)
            frame_f32 = add_soft_glow(frame_f32, 495, 175, 165, 100, (255, 214, 132), glow_str)
            # Gliding car headlights & warm taillights across wet convenience-store window!
            car_p = (u * 1.0) % 1.0
            car_x = 865 - car_p * 225
            car_y = 375 + car_p * 24
            car_alpha = math.sin(car_p * math.pi) * 0.42
            frame_f32 = add_soft_glow(frame_f32, car_x, car_y, 64, 38, (255, 228, 158), car_alpha)
            car2_p = (u * 1.0 + 0.5) % 1.0
            frame_f32 = add_soft_glow(
                frame_f32,
                640 + car2_p * 210,
                390 - car2_p * 16,
                52,
                30,
                (255, 132, 112),
                math.sin(car2_p * math.pi) * 0.30,
            )

            for i in range(34):
                speed = 2 if i % 2 == 0 else 3
                p = (u * speed + i * 0.059) % 1.0
                rx = 530 + ((i * 29) % 345) - p * 22
                ry = 78 + p * 375
                al = math.sin(p * math.pi) * 0.56
                if al > 0.08:
                    sharp_draw.line([(rx, ry), (rx - 7, ry + 34)], fill=(224, 238, 250, int(al * 255)), width=2 if i % 3 == 0 else 1)

            soft_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            draw_steam_plume(ImageDraw.Draw(soft_ov, "RGBA"), 558, 412, (u * 2.0) % 1.0, height_px=84, spread=10.5, opacity=0.55)
            soft_ov = soft_ov.filter(ImageFilter.GaussianBlur(radius=3.2))

        elif scene_id == "train-sunset":
            glow_str = 0.24 + 0.16 * (0.5 + 0.5 * s1)
            frame_f32 = add_soft_glow(frame_f32, 385, 245, 220, 140, (255, 192, 142), glow_str)
            # Passing catenary poles & sunset light streaks zipping rapidly outside train window
            win_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            win_draw = ImageDraw.Draw(win_ov, "RGBA")
            for k in range(4):
                p = (u * 4.0 + k * 0.25) % 1.0
                px = 610 - p * 420
                al = math.sin(p * math.pi)
                if al > 0.10:
                    # Motion-blurred golden reflection streak + passing pole silhouette
                    win_draw.polygon(
                        [(px, 118), (px + 32, 118), (px - 18, 408), (px - 50, 408)],
                        fill=(255, 236, 208, int(al * 95)),
                    )
                    pole_x = px - 14
                    win_draw.polygon(
                        [(pole_x, 122), (pole_x + 7, 122), (pole_x - 8, 408), (pole_x - 15, 408)],
                        fill=(96, 78, 92, int(al * 85)),
                    )
            win_ov = win_ov.filter(ImageFilter.GaussianBlur(radius=4.0))
            ov_arr = np.asarray(win_ov, dtype=np.float32)
            eff_alpha = (ov_arr[:, :, 3:4] / 255.0) * np.clip(masks["win_mask"] * 1.35, 0.0, 1.0)
            frame_f32 = frame_f32 * (1.0 - eff_alpha) + ov_arr[:, :, :3] * eff_alpha

        elif scene_id == "morning-window":
            glow_str = 0.30 + 0.18 * (0.5 + 0.5 * s1)
            frame_f32 = add_soft_glow(frame_f32, 485, 255, 205, 185, (255, 228, 148), glow_str)
            for i in range(18):
                p = (u * (1.0 if i % 2 == 0 else 2.0) + i * 0.056) % 1.0
                lx = 540 - p * 195 + math.sin(theta * 2 + i) * 22
                ly = 85 + p * 415
                ang = -35 + p * 215
                al = math.sin(p * math.pi) * 0.88
                color = (244, 190, 58) if i % 2 == 0 else (230, 158, 44)
                draw_ginkgo_leaf(sharp_draw, lx, ly, 10.5 + (i % 3) * 2.6, ang, color, al)

            soft_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            draw_steam_plume(ImageDraw.Draw(soft_ov, "RGBA"), 342, 502, (u * 2.0) % 1.0, height_px=76, opacity=0.52)
            soft_ov = soft_ov.filter(ImageFilter.GaussianBlur(radius=3.0))

        elif preset is not None:
            if "glow" in preset:
                gx, gy, grx, gry, gcol, gbase = preset["glow"]
                frame_f32 = add_soft_glow(frame_f32, gx, gy, grx, gry, gcol, gbase + 0.14 * (0.5 + 0.5 * s2))
            if "dawn" in preset:
                dx0, dy0, drx, dry = preset["dawn"]
                frame_f32 = add_soft_glow(frame_f32, dx0, dy0, drx, dry, (255, 196, 178), 0.18 + 0.14 * (0.5 + 0.5 * s1))
            if "car_light" in preset:
                cx0, cy0, span = preset["car_light"]
                car_p = (u * 1.0) % 1.0
                frame_f32 = add_soft_glow(
                    frame_f32,
                    cx0 + car_p * span,
                    cy0 - car_p * 14,
                    54,
                    32,
                    (255, 224, 150),
                    math.sin(car_p * math.pi) * 0.30,
                )
            if "rain" in preset:
                rx_min, rx_max, count = preset["rain"]
                for i in range(count):
                    speed = 2 if i % 2 == 0 else 3
                    p = (u * speed + i * 0.063) % 1.0
                    rx = rx_min + ((i * 37) % max(40, rx_max - rx_min)) - p * 26
                    ry = 76 + p * 375
                    al = math.sin(p * math.pi) * 0.56
                    if al > 0.08:
                        sharp_draw.line([(rx, ry), (rx - 7, ry + 36)], fill=(215, 234, 252, int(al * 255)), width=2 if i % 3 == 0 else 1)
            if "leaves" in preset:
                _, count, lx_min, lx_max = preset["leaves"]
                for i in range(count):
                    p = (u * (1.0 if i % 2 == 0 else 2.0) + i * (1.0 / count)) % 1.0
                    lx = lx_min + ((i * 47) % max(80, lx_max - lx_min)) - p * 165 + math.sin(theta * 2 + i) * 24
                    ly = 50 + p * 575
                    ang = p * 255 + i * 22
                    al = math.sin(p * math.pi) * 0.88
                    color = (244, 188, 56) if i % 2 == 0 else (230, 156, 42)
                    draw_ginkgo_leaf(sharp_draw, lx, ly, 10.5 + (i % 4) * 2.4, ang, color, al)
            if "twinkle" in preset:
                for idx_t, (tx, ty) in enumerate(preset["twinkle"]):
                    tw = 0.30 + 0.70 * (0.5 + 0.5 * math.sin(2.0 * theta + idx_t * 1.3))
                    r = 2.2 + tw * 2.4
                    sharp_draw.ellipse([tx - r, ty - r, tx + r, ty + r], fill=(255, 240, 198, int(tw * 215)))
            if "motes" in preset:
                mx_min, mx_max, mcount = preset["motes"]
                for m_i in range(mcount):
                    mp = (u + m_i / float(mcount)) % 1.0
                    mx = mx_min + ((m_i * 41) % max(60, mx_max - mx_min)) + math.sin(theta + m_i) * 20
                    my = 490 - mp * 240
                    al = math.sin(mp * math.pi) * 0.68
                    r = 2.2 + (m_i % 2) * 1.3
                    sharp_draw.ellipse([mx - r, my - r, mx + r, my + r], fill=(255, 232, 165, int(al * 255)))
            if preset.get("water_glint"):
                for g_i in range(14):
                    gp = (u * 2.0 + g_i * 0.071) % 1.0
                    gx = 170 + ((g_i * 53) % 610) + math.sin(theta + g_i) * 10
                    gy = 415 + ((g_i * 19) % 105)
                    al = math.sin(gp * math.pi) * 0.52
                    if al > 0.08:
                        w_bar = 14 + (g_i % 3) * 8
                        sharp_draw.line([(gx - w_bar, gy), (gx + w_bar, gy)], fill=(255, 230, 178, int(al * 255)), width=2)
            if preset.get("clouds"):
                for c_i in range(3):
                    cp = (u + c_i * 0.333) % 1.0
                    cx = 160 + cp * 640
                    cy = 155 + c_i * 38
                    al = math.sin(cp * math.pi) * 0.16
                    frame_f32 = add_soft_glow(frame_f32, cx, cy, 130, 42, (255, 252, 244), al)
            if "steam" in preset:
                sx, sy, sh, sop = preset["steam"]
                soft_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                draw_steam_plume(ImageDraw.Draw(soft_ov, "RGBA"), sx, sy, (u * 2.0) % 1.0, height_px=sh, opacity=sop)
                soft_ov = soft_ov.filter(ImageFilter.GaussianBlur(radius=3.0))

        if soft_ov is not None:
            frame_f32 = blend_rgba_onto_rgb_f32(frame_f32, soft_ov)
        frame_f32 = blend_rgba_onto_rgb_f32(frame_f32, sharp_ov)

        canvas_u8 = np.clip(frame_f32, 0.0, 255.0).astype(np.uint8)
        proc.stdin.write(canvas_u8.tobytes())

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else ""
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg failed for {scene_id}: {stderr_out[-400:]}")

    out_pub.write_bytes(out_flow.read_bytes())
    print(f"OK Rendered 24fps seamless animated MP4: {out_flow.name} ({out_flow.stat().st_size // 1024} KB)")


def _render_worker(item):
    sid, fname = item
    render_scene(sid, fname)
    return sid


def main():
    scenes = [
        ("cover-ginkgo", "cover-ginkgo.v6.jpg"),
        ("night-desk", "night-desk.v6.jpg"),
        ("pack-box", "pack-box.v6.jpg"),
        ("lab-lamp", "lab-lamp.v6.jpg"),
        ("rain-convenience", "rain-convenience.v6.jpg"),
        ("train-sunset", "train-sunset.v6.jpg"),
        ("morning-window", "morning-window.v6.jpg"),
        # 18 choice-specific v6 scenes (3 playable topics x 8 choices total)
        ("phd-a1-stay", "phd-a1-stay.v6.jpg"),
        ("phd-a2-stay", "phd-a2-stay.v6.jpg"),
        ("phd-a2-go", "phd-a2-go.v6.jpg"),
        ("phd-a3-stay", "phd-a3-stay.v6.jpg"),
        ("phd-a3-go", "phd-a3-go.v6.jpg"),
        ("t1h-a0-stay", "t1h-a0-stay.v6.jpg"),
        ("t1h-a1-stay", "t1h-a1-stay.v6.jpg"),
        ("t1h-a1-go", "t1h-a1-go.v6.jpg"),
        ("t1h-a2-go", "t1h-a2-go.v6.jpg"),
        ("t1h-a3-go", "t1h-a3-go.v6.jpg"),
        ("cvp-a0-stay", "cvp-a0-stay.v6.jpg"),
        ("cvp-a0-go", "cvp-a0-go.v6.jpg"),
        ("cvp-a1-stay", "cvp-a1-stay.v6.jpg"),
        ("cvp-a1-go", "cvp-a1-go.v6.jpg"),
        ("cvp-a2-stay", "cvp-a2-stay.v6.jpg"),
        ("cvp-a2-go", "cvp-a2-go.v6.jpg"),
        ("cvp-a3-stay", "cvp-a3-stay.v6.jpg"),
        ("cvp-a3-go", "cvp-a3-go.v6.jpg"),
    ]
    workers = min(6, max(1, (os.cpu_count() or 4)))
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
        list(ex.map(_render_worker, scenes))

    pub_art_dir = ROOT / "web" / "public" / "art"
    avail_path = pub_art_dir / "available.json"
    if avail_path.exists():
        data = json.loads(avail_path.read_text(encoding="utf-8"))
        data["artFiles"] = sorted(
            f.name
            for f in pub_art_dir.iterdir()
            if f.is_file() and f.suffix.lower() in (".jpg", ".png", ".webp", ".svg", ".wav", ".mp3")
        )
        data["flowFiles"] = sorted(
            f.name for f in PUB_FLOW_DIR.iterdir() if f.suffix.lower() in (".mp4", ".webm")
        )
        avail_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
        print(
            f"Synced available.json ({len(data['artFiles'])} artFiles, {len(data['flowFiles'])} MP4 animations)"
        )


if __name__ == "__main__":
    main()
