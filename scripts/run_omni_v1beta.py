#!/usr/bin/env python3
"""
Sequential, quota-friendly background-polling runner for gemini-omni-1.2-flash on v1beta:
- Runs 1 video job at a time (max_workers=1) so per-minute video concurrency quota
  never triggers RESOURCE_EXHAUSTED!
- Normalizes File API URIs (`https://generativelanguage.googleapis.com/files/<id>`)
  exactly as required by Gemini Omni Flash.
- Uses `background=True` + short `interactions.get(id)` polling so long renders never
  drop due to idle SSL socket timeouts.
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from google import genai
from google.genai import types

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)


def normalize_file_uri(uri):
    match = re.search(r"files/([a-zA-Z0-9]+)", str(uri or ""))
    if match:
        return f"https://generativelanguage.googleapis.com/files/{match.group(1)}"
    return str(uri or "").split("?")[0]


def make_client(timeout_ms=60_000):
    return genai.Client(
        api_key=os.environ["GEMINI_API_KEY"],
        http_options=types.HttpOptions(api_version="v1beta", timeout=timeout_ms),
    )


def upload_start_frame(local_path):
    for attempt in range(1, 5):
        try:
            client = make_client(90_000)
            uploaded = client.files.upload(file=local_path)
            fname = uploaded.name
            for _ in range(30):
                meta = client.files.get(name=fname)
                state = str(getattr(meta, "state", "")).upper()
                if "ACTIVE" in state:
                    uri = normalize_file_uri(getattr(meta, "uri", None))
                    mime = getattr(meta, "mime_type", None) or "image/jpeg"
                    return uri, mime
                time.sleep(2)
        except Exception as e:
            print(f"  [upload retry {attempt}] {type(e).__name__}: {str(e)[:120]}")
            time.sleep(3 * attempt)
    raise RuntimeError(f"Failed to upload {local_path}")


def download_video_with_retry(video_ref, raw_out):
    target = getattr(video_ref, "uri", video_ref)
    for attempt in range(1, 5):
        try:
            client = make_client(180_000)
            video_bytes = client.files.download(file=target)
            os.makedirs(os.path.dirname(raw_out), exist_ok=True)
            with open(raw_out, "wb") as f:
                f.write(video_bytes)
            return True
        except Exception as e:
            print(f"  [download retry {attempt}] {type(e).__name__}: {str(e)[:120]}")
            time.sleep(4 * attempt)
    return False


def update_available_manifest(pub_flow_dir):
    avail_path = Path(pub_flow_dir).parent / "art" / "available.json"
    if avail_path.exists():
        data = json.loads(avail_path.read_text(encoding="utf-8"))
        data["flowFiles"] = sorted(
            f.name for f in Path(pub_flow_dir).iterdir() if f.suffix.lower() in (".mp4", ".webm")
        )
        avail_path.write_text(json.dumps(data, indent=2), encoding="utf-8")


def run_single_scene(job):
    scene_id = job["id"]
    raw_out = job["output"]
    flow_out = job["flow_out"]
    pub_out = job["pub_out"]

    if os.path.exists(flow_out) and os.path.getsize(flow_out) > 50_000:
        print(f"[SKIP] {scene_id} already exists ({os.path.getsize(flow_out) // 1024} KB)")
        return True

    f_uri, f_mime = upload_start_frame(job["first_frame"])

    for job_attempt in range(1, 5):
        try:
            print(f"[{scene_id}] Attempt {job_attempt}/4 -> creating 5s video job on v1beta...")
            client = make_client(60_000)
            inter = client.interactions.create(
                model="gemini-omni-1.2-flash",
                input=[
                    {"type": "image", "uri": f_uri, "mime_type": f_mime},
                    {"type": "text", "text": job["prompt"]},
                ],
                response_format={
                    "type": "video",
                    "delivery": "uri",
                    "aspect_ratio": "16:9",
                    "duration": "5s",
                    "resolution": "720p",
                },
                background=True,
            )
            interaction_id = inter.id
            print(f"[{scene_id}] Polling {interaction_id}...")

            t0 = time.time()
            while time.time() - t0 < 540:
                time.sleep(6)
                try:
                    poll_client = make_client(35_000)
                    cur = poll_client.interactions.get(interaction_id)
                except Exception as pe:
                    print(f"  [{scene_id}] transient poll hiccup ({type(pe).__name__}), continuing...")
                    continue

                status = str(getattr(cur, "status", "")).lower()
                if status == "completed":
                    out_vid = getattr(cur, "output_video", None)
                    if not out_vid or not getattr(out_vid, "uri", None):
                        raise RuntimeError("Completed without output_video URI")
                    print(f"[{scene_id}] Completed in {int(time.time() - t0)}s! Downloading...")
                    if not download_video_with_retry(out_vid, raw_out):
                        raise RuntimeError("Download failed")
                    cmd = [
                        "ffmpeg", "-y", "-i", raw_out,
                        "-an",
                        "-vf", "crop=960:720:160:0,fps=24",
                        "-c:v", "libx264", "-profile:v", "main",
                        "-pix_fmt", "yuv420p", "-crf", "22",
                        "-movflags", "+faststart",
                        flow_out,
                    ]
                    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=True)
                    os.makedirs(os.path.dirname(pub_out), exist_ok=True)
                    with open(flow_out, "rb") as sf, open(pub_out, "wb") as df:
                        df.write(sf.read())
                    update_available_manifest(os.path.dirname(pub_out))
                    print(f"✅ [READY] {scene_id} -> {flow_out} ({os.path.getsize(flow_out) // 1024} KB)")
                    return True
                elif status in ("failed", "cancelled", "incomplete"):
                    errs = getattr(cur, "errors", None) or getattr(cur, "error", None)
                    raise RuntimeError(f"status={status} errors={errs}")
        except Exception as err:
            msg = str(err)
            print(f"[WARN] {scene_id} attempt {job_attempt}: {msg[:200]}")
            backoff = 22 * job_attempt if "RESOURCE_EXHAUSTED" in msg else 6 * job_attempt
            print(f"  Cooling down {backoff}s before retry...")
            time.sleep(backoff)

    return False


def main():
    jobs_path = sys.argv[1]
    jobs = json.loads(Path(jobs_path).read_text(encoding="utf-8"))
    ok_count = 0
    for j in jobs:
        if run_single_scene(j):
            ok_count += 1
        time.sleep(4)
    print(f"\n=== Summary: {ok_count}/{len(jobs)} animated watercolor clips ready ===")
    sys.exit(0 if ok_count == len(jobs) else 1)


if __name__ == "__main__":
    main()
