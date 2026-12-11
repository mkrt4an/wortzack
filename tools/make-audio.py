#!/usr/bin/env python3
"""Makes audio for every verb in data/verbs.json with the Piper voice Thorsten (CC0):
  audio/<word>.mp3 and audio/slow/<word>.mp3          the word, normal and slow
  audio/ex/<word>.mp3 and audio/ex/slow/<word>.mp3    its example sentence, normal and slow

Set up once (any folder outside the repo):
  python3 -m venv pv && ./pv/bin/pip install piper-tts
  curl -L -O https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx
  curl -L -O https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx.json
Run from the repo root (needs ffmpeg):
  ./pv/bin/python tools/make-audio.py path/to/de_DE-thorsten-medium.onnx [--only-new]

The file name comes from the word: lower case, ä ö ü ß as ae oe ue ss, anything else as _ (see audioName in js/audio.js).
"""
import json, os, re, subprocess, sys, tempfile, wave

from piper import PiperVoice
from piper.config import SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
# (folder, how much longer each sound lasts, where the text comes from)
SPEEDS = [
    (OUT, 1.0, lambda v: v["de"]),
    (os.path.join(OUT, "slow"), 1.7, lambda v: v["de"]),
    (os.path.join(OUT, "ex"), 1.0, lambda v: v["example"]["de"]),
    (os.path.join(OUT, "ex", "slow"), 1.7, lambda v: v["example"]["de"]),
]


def slug(de):
    s = de.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


def main():
    model = sys.argv[1]
    only_new = "--only-new" in sys.argv
    for folder, _, _ in SPEEDS:
        os.makedirs(folder, exist_ok=True)
    with open(os.path.join(ROOT, "data", "verbs.json"), encoding="utf-8") as f:
        verbs = json.load(f)
    words = [v["de"] for v in verbs]
    names = [slug(w) for w in words]
    assert len(set(names)) == len(names), "two words share a file name"
    voice = PiperVoice.load(model)
    tmp = tempfile.mkdtemp()
    trim = "silenceremove=start_periods=1:start_threshold=-45dB"
    for v, n in zip(verbs, names):
        for folder, scale, text in SPEEDS:
            target = os.path.join(folder, n + ".mp3")
            if only_new and os.path.exists(target):
                continue
            wav = os.path.join(tmp, n + ".wav")
            with wave.open(wav, "wb") as f:
                voice.synthesize_wav(text(v), f, SynthesisConfig(length_scale=scale))
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", wav, "-af",
                 f"{trim},areverse,{trim},areverse,loudnorm=I=-18:TP=-2",
                 "-ac", "1", "-ar", "22050", "-c:a", "libmp3lame", "-b:a", "48k", target],
                check=True,
            )
            os.remove(wav)
    print("done", len(verbs))


main()
