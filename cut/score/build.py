"""Builds the score, "Deep", into deep.m4a beside this file, or where it is told to.

    python cut/score/build.py [out.m4a]

It is made with Surge XT and Setloom, and needs both, and ffmpeg; run it with the Python that Setloom is installed in. The file that is
kept here is the take that was listened to and chosen: a rebuild sounds and measures the same, but Surge's oscillators
start where they please, so it is not the same to the bit.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

import deep
import kit as k
import patches_deep

out = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name("deep.m4a"))
patches_deep.build()
parts = k.balance(deep.render(), deep.FADERS)
music, _, _ = k.master(sum(parts.values()), deep.GAIN)
assert len(music) == k.N == 960_000  # twelve bars, twenty seconds, to the sample
# AAC-LC at 256 kb/s. The edit list tells a player to leave out what the encoder puts before the music.
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(k.SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-aac_coder", "fast",
                "-aac_pns", "0", "-aac_is", "0", "-b:a", "256k", "-cutoff", "18000", "-movflags", "+faststart", str(out)],
               input=np.clip(music, -1, 1).astype("<f8").tobytes(), check=True)
print(f"{out}: {len(music) / k.SR:.3f} s")
