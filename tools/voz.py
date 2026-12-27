"""Narration to mp3 + the time of every word. Reads a JSON list of jobs on stdin.

proveedor "edge": Microsoft's online voices through edge-tts, an UNOFFICIAL route (see README).
proveedor "archivos": your own recording; words are timed with faster-whisper.
"""
import asyncio, json, shutil, sys


async def edge(job):
    import edge_tts
    words = []
    c = edge_tts.Communicate(job["texto"], job["voz"], rate=job.get("ritmo", "+0%"), boundary="WordBoundary")
    with open(job["mp3"], "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"t": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    return words


def archivos(job, model):
    shutil.copy(job["origen"], job["mp3"])
    segs, _ = model.transcribe(job["wav"], language=job["idioma"], word_timestamps=True, condition_on_previous_text=False)
    return [{"t": w.word.strip(), "s": w.start, "e": w.end} for s in segs for w in s.words]


def main():
    jobs, model = json.load(sys.stdin), None
    for job in jobs:
        if job["proveedor"] == "edge":
            words = asyncio.run(edge(job))
        else:
            if model is None:
                from faster_whisper import WhisperModel
                model = WhisperModel("small", device="cpu", compute_type="int8")
            words = archivos(job, model)
        if not words:
            sys.exit(f"voz: no words for {job['id']}")
        with open(job["json"], "w") as f:
            json.dump(words, f, ensure_ascii=False)


main()
