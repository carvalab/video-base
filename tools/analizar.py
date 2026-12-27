#!/usr/bin/env python3
"""Measures a video shot by shot: cuts, first change, speech pace, loudness, and a frame sheet.

    uv run -q --with faster-whisper python3 tools/analizar.py VIDEO [...]  [--sheets DIR]
"""
import argparse, json, pathlib, re, statistics, subprocess


def run(*a):
    return subprocess.run(a, capture_output=True, text=True, check=True)


def measure(path, sheets, model):
    info = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height",
                          "-of", "json", path).stdout)
    dur = float(info["format"]["duration"])
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    audio = any(s["codec_type"] == "audio" for s in info["streams"])
    log = run("ffmpeg", "-hide_banner", "-nostats", "-i", path, "-an", "-vf", "select='gt(scene,0.2)',showinfo",
              "-f", "null", "-").stderr
    cuts = []
    for t in (float(x) for x in re.findall(r"pts_time:([\d.]+)", log)):
        if not cuts or t - cuts[-1] > 0.3:          # a fast transition counts once
            cuts.append(t)
    shots = [b - a for a, b in zip([0, *cuts], [*cuts, dur])]
    out = {"video": pathlib.Path(path).name, "seconds": round(dur, 1), "size": f"{v['width']}x{v['height']}",
           "cuts": len(cuts), "first_cut_s": round(cuts[0], 1) if cuts else None,
           "median_shot_s": round(statistics.median(shots), 2), "longest_shot_s": round(max(shots), 1)}
    if audio:
        e = run("ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
        summary = e[e.rfind("Summary:"):]
        out["lufs"] = float(re.search(r"I:\s+(-?[\d.]+)", summary)[1])
        out["peak_dbfs"] = float(re.search(r"Peak:\s+(-?[\d.]+)", summary)[1])
        if model:
            import numpy as np          # decoded by ffmpeg: faster-whisper's own decoder breaks with newer PyAV
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                                 capture_output=True, check=True).stdout
            segs, meta = model.transcribe(np.frombuffer(raw, np.float32).copy(), word_timestamps=True, vad_filter=True)
            words = [w for s in segs for w in s.words]
            out["words"] = len(words)
            out["words_per_min"] = round(len(words) / dur * 60)
            out["first_word_s"] = round(words[0].start, 1) if words else None
            out["opening"] = "".join(w.word for w in words[:14]).strip()
            out["language"] = meta.language
    if sheets:
        d = pathlib.Path(sheets)
        d.mkdir(parents=True, exist_ok=True)
        name = pathlib.Path(path).stem
        # first 3 seconds, four frames per second; then the whole video, one frame every 2 s
        run("ffmpeg", "-v", "error", "-y", "-t", "3", "-i", path, "-vf", "fps=4,scale=384:-2,tile=4x3",
            "-frames:v", "1", str(d / f"{name}-gancho.jpg"))
        cols, rows = 5, -(-int(dur / 2 + 1) // 5)
        run("ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"fps=1/2,scale=384:-2,tile={cols}x{rows}",
            "-frames:v", "1", str(d / f"{name}-todo.jpg"))
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("videos", nargs="+")
    ap.add_argument("--sheets")
    ap.add_argument("--no-speech", action="store_true")
    a = ap.parse_args()
    model = None
    if not a.no_speech:
        from faster_whisper import WhisperModel
        model = WhisperModel("small", device="cpu", compute_type="int8")
    for p in a.videos:
        print(json.dumps(measure(p, a.sheets, model), ensure_ascii=False))
