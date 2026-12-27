"""Measure a render. uv run -q --with faster-whisper python3 tools/medir.py video.mp4 tiempos.json
With --imagen only the picture is checked (drafts): plain python3, no audio, no extra packages."""
import difflib, json, re, subprocess, sys, unicodedata

video, tiempos = sys.argv[1], json.load(open(sys.argv[2]))
imagen = "--imagen" in sys.argv


def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", video, *args, "-f", "null", "-"], capture_output=True, text=True).stderr


bad, notes = [], []
# our backgrounds are dark: with pix_th 0.1 a scene with nothing on it counts as black
black = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", ff("-an", "-vf", "blackdetect=d=0.3:pix_th=0.1"))
if black:
    bad.append(f"pantalla vacía (de, a) en {black}")
frozen = re.findall(r"freeze_start: ([\d.]+)", ff("-an", "-vf", "freezedetect=n=0.0008:d=3"))
if frozen:
    bad.append(f"imagen congelada más de 3 s desde {frozen}")
if re.search(r"freeze_start", ff("-an", "-t", "2", "-vf", "freezedetect=n=0.0008:d=1")):
    bad.append("nada se mueve durante 1 s dentro de los 2 primeros: gancho quieto")
if imagen:
    for b in bad:
        print(f"✗ {b}")
    print("" if bad else "imagen: sin pantallas vacías ni congeladas")
    sys.exit(1 if bad else 0)
audio = ff("-vn", "-af", "ebur128=peak=true")
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", audio)[-1])
peak = float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", audio)[-1])
silent = lufs < -60
if not silent and abs(lufs + 14) > 1.5:
    bad.append(f"volumen {lufs} LUFS (objetivo -14)")
if peak > -0.5:
    bad.append(f"pico {peak} dBFS")
cuts = [float(t) for t in re.findall(r"pts_time:([\d.]+)", ff("-an", "-vf", "select='gt(scene,0.25)',showinfo"))]

heard_ratio = offset = None
# compare where words end: after a pause, whisper places a word's start early, inside the silence
script = [(w["t"], sc["inicio"] + w["e"]) for sc in tiempos["escenas"] for w in sc["palabras"]]
if not silent and script:
    from faster_whisper import WhisperModel
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
    import numpy as np
    model = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(np.frombuffer(pcm, dtype=np.float32), language=tiempos.get("idioma", "es"), word_timestamps=True, condition_on_previous_text=False)
    heard = [(w.word, w.end) for s in segs for w in s.words]
    norm = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", w.lower()))
    m = difflib.SequenceMatcher(None, [norm(w) for w, _ in script], [norm(w) for w, _ in heard], autojunk=False)
    pairs = [(script[i + n], heard[j + n]) for i, j, k in m.get_matching_blocks() for n in range(k)]
    heard_ratio = len(pairs) / len(script)
    d = sorted(abs(a[1] - b[1]) for a, b in pairs) or [9]
    offset = d[int(len(d) * 0.95)]
    if heard_ratio < 0.85:
        bad.append(f"solo se entiende el {heard_ratio:.0%} del guion")
    if offset > 0.5:
        notes.append(f"subtítulos desfasados {offset:.2f} s (p95)")

print("| Medida | Valor |\n|---|---|")
print(f"| Duración | {tiempos['total']:.1f} s |")
print(f"| Primer corte | {cuts[0] if cuts else '-'} s |")
print(f"| Cortes detectados | {len(cuts)} |")
print(f"| Volumen | {'sin voz (borrador)' if silent else f'{lufs} LUFS, pico {peak} dBFS'} |")
if heard_ratio is not None:
    print(f"| Guion reconocido por ASR | {heard_ratio:.0%} |\n| Desfase de subtítulos p95 | {offset:.2f} s |")
for n in notes:
    print(f"\n- aviso: {n}")
for b in bad:
    print(f"\n- ✗ {b}")
sys.exit(1 if bad else 0)
