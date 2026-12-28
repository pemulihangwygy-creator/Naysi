#!/usr/bin/env python3
"""VO timing + SFX/music synthesis for Naysi Short. Outputs mp3 only."""
import json, math, os, struct, subprocess, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "node_modules/@ffmpeg-installer/linux-x64/ffmpeg")
SR = 44100
FPS = 60
TEMPO = 0.88
INTRO = 0.5
TAIL = 0.9
OUTRO_HOLD = 2.0

def run(*args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-3000:]); sys.exit(1)
    return r

def write_wav(path, samples):
    samples = np.clip(samples, -1, 1)
    data = (samples * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())

def to_mp3(wav_path, mp3_path, vol=1.0):
    vf = f"volume={vol}" if vol != 1.0 else "anull"
    run(FFMPEG, "-y", "-v", "error", "-i", wav_path, "-af", vf, "-codec:a", "libmp3lame", "-b:a", "192k", mp3_path)
    os.remove(wav_path)

def t_peak(s):
    return s / (np.max(np.abs(s)) + 1e-9)

def env_decay(n, a=0.004, d=0.12):
    t = np.arange(n) / SR
    return (1 - np.exp(-t / max(a, 1e-4))) * np.exp(-t / d)

def lowpass_simple(x, alpha):
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += alpha * (v - acc); y[i] = acc
    return y

rng = np.random.default_rng(7)

def make_tones():
    os.makedirs(os.path.join(ROOT, "public/sfx"), exist_ok=True)
    tmp = "/tmp/sfx"; os.makedirs(tmp, exist_ok=True)
    t_peak = lambda s: s / np.max(np.abs(s) + 1e-9)

    # pop: pitch-drop sine + harmonic, soft attack
    n = int(0.16 * SR); t = np.arange(n) / SR
    f = 540 * np.exp(-t * 14) + 170
    ph = np.cumsum(2 * np.pi * f / SR)
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * env_decay(n, 0.003, 0.045)
    write_wav(f"{tmp}/pop.wav", t_peak(x) * 0.8); to_mp3(f"{tmp}/pop.wav", f"{ROOT}/public/sfx/pop.mp3")

    # tick: short filtered click for counters (sparingly used)
    n = int(0.05 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 220) + rng.normal(0, 0.25, n) * np.exp(-t * 400)
    write_wav(f"{tmp}/tick.wav", t_peak(x) * 0.5); to_mp3(f"{tmp}/tick.wav", f"{ROOT}/public/sfx/tick.mp3")

    # whoosh: band-swept noise swell
    n = int(0.45 * SR); t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # crude sweeping resonant filter via one-pole cascade with time-varying alpha
    y = np.zeros(n); s1 = s2 = 0.0
    for i in range(n):
        a = 0.02 + 0.22 * (i / n) * (1 - i / n) * 4 * 0.25 + 0.01
        s1 += a * (noise[i] - s1); s2 += a * (s1 - s2); y[i] = s2
    x = y * (np.sin(np.pi * np.clip(t / 0.45, 0, 1)) ** 1.5)
    write_wav(f"{tmp}/whoosh.wav", t_peak(x) * 0.7); to_mp3(f"{tmp}/whoosh.wav", f"{ROOT}/public/sfx/whoosh.mp3")

    # slide: paper/card slide (short noise, lowpass, fast)
    n = int(0.28 * SR); t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    x1 = lowpass_simple(noise, 0.18)
    x = x1 * (np.sin(np.pi * np.clip(t / 0.28, 0, 1)) ** 2)
    write_wav(f"{tmp}/slide.wav", t_peak(x) * 0.55); to_mp3(f"{tmp}/slide.wav", f"{ROOT}/public/sfx/slide.mp3")

    # stamp: low thud + noise burst
    n = int(0.32 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 16) * (1 - np.exp(-t / 0.004))
    x += lowpass_simple(rng.normal(0, 1, n), 0.08) * np.exp(-t * 30) * 0.7
    x += np.sin(2 * np.pi * 210 * t) * np.exp(-t * 28) * 0.3
    write_wav(f"{tmp}/stamp.wav", t_peak(x) * 0.9); to_mp3(f"{tmp}/stamp.wav", f"{ROOT}/public/sfx/stamp.mp3")

    # chime: two soft triangle-ish notes
    n = int(0.9 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f0, t0 in [(659.25, 0.0), (987.77, 0.14)]:
        m = t >= t0; tt = t[m] - t0
        x[m] += (np.sin(2 * np.pi * f0 * tt) + 0.4 * np.sin(4 * np.pi * f0 * tt) + 0.15 * np.sin(6 * np.pi * f0 * tt)) * np.exp(-tt * 4.5) * (1 - np.exp(-tt / 0.005))
    write_wav(f"{tmp}/chime.wav", t_peak(x) * 0.4); to_mp3(f"{tmp}/chime.wav", f"{ROOT}/public/sfx/chime.mp3")

    # riser: gentle swell before reveal
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 220 + 500 * (t / 0.9) ** 2
    ph = np.cumsum(2 * np.pi * f / SR)
    x = np.sin(ph) * 0.25 * (t / 0.9) ** 2 + lowpass_simple(rng.normal(0, 1, n), 0.05) * (t / 0.9) ** 2 * 0.5
    write_wav(f"{tmp}/riser.wav", t_peak(x) * 0.5); to_mp3(f"{tmp}/riser.wav", f"{ROOT}/public/sfx/riser.mp3")

    # ding: subscribe bell
    n = int(0.8 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f0, g in [(880, 1.0), (1318.5, 0.45), (1760, 0.22), (2637, 0.08)]:
        x += g * np.sin(2 * np.pi * f0 * t) * np.exp(-t * 3.2) * (1 - np.exp(-t / 0.004))
    write_wav(f"{tmp}/ding.wav", t_peak(x) * 0.5); to_mp3(f"{tmp}/ding.wav", f"{ROOT}/public/sfx/ding.mp3")

    # paper: page-turn rustle (bright crackle + soft body swell)
    n = int(0.5 * SR); t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    hp = noise - lowpass_simple(noise, 0.22)
    env = (np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 1.2) * (0.78 + 0.22 * np.sin(2 * np.pi * 6.5 * t))
    x = hp * env + lowpass_simple(noise, 0.10) * env * 0.45
    write_wav(f"{tmp}/paper.wav", t_peak(x) * 0.55); to_mp3(f"{tmp}/paper.wav", f"{ROOT}/public/sfx/paper.mp3")

def make_music():
    """Soft editorial pluck+pad loop, 16s (Am7 Fmaj7 Cmaj7 Gadd9), designed to loop."""
    tmp = "/tmp/music.wav"
    chords = [
        [220.00, 261.63, 329.63, 392.00],   # Am7
        [174.61, 220.00, 261.63, 329.63],   # Fmaj7
        [196.00, 246.94, 293.66, 329.63],   # Cmaj7/G-ish voicing
        [196.00, 246.94, 440.00, 493.88],   # G
    ]
    chord_dur = 4.0
    total = chord_dur * 4
    n = int(total * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for ci, chord in enumerate(chords):
        start = ci * chord_dur
        # pad
        for f0 in chord[:2]:
            m = (t >= start) & (t < start + chord_dur)
            tt = t[m] - start
            fade = np.minimum(1, tt / 0.8) * np.minimum(1, (chord_dur - tt) / 0.8)
            x[m] += 0.05 * np.sin(2 * np.pi * f0 * tt) * fade + 0.02 * np.sin(4 * np.pi * f0 * tt) * fade
        # pluck arpeggio, 8ths at ~90bpm feel
        notes = chord + [chord[1] * 2, chord[2] * 2]
        for step in range(8):
            f0 = notes[step % len(notes)]
            t0 = start + step * 0.5
            m = t >= t0
            tt = t[m] - t0
            sel = tt < 1.2
            seg = np.zeros(int(np.sum(m)))
            seg[sel] = (np.sin(2 * np.pi * f0 * tt[sel]) + 0.35 * np.sin(4 * np.pi * f0 * tt[sel]) + 0.1 * np.sin(6 * np.pi * f0 * tt[sel])) * np.exp(-tt[sel] * 3.0) * (1 - np.exp(-tt[sel] / 0.004))
            idx = np.where(m)[0]
            x[idx] += 0.055 * seg[:len(idx)]
    # gentle loop crossfade ends
    cf = int(0.8 * SR)
    x[:cf] *= np.linspace(0.4, 1, cf)
    x[-cf:] *= np.linspace(1, 0.4, cf)
    x = t_peak(x) * 0.55
    write_wav(tmp, x)
    to_mp3(tmp, f"{ROOT}/public/music.mp3")

def process_vo():
    src_dir = os.path.join(ROOT, "public/vo")
    dst_dir = os.path.join(ROOT, "public/vo-final")
    os.makedirs(dst_dir, exist_ok=True)
    durations = []
    for i in range(1, 11):
        src = f"{src_dir}/scene-{i:02d}.mp3"
        dst = f"{dst_dir}/scene-{i:02d}.mp3"
        run(FFMPEG, "-y", "-v", "error", "-i", src,
            "-af", f"atempo={TEMPO},loudnorm=I=-16:TP=-1.5:LRA=11",
            "-codec:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", dst)
        # measure with mutagen if present else ffmpeg stderr
        try:
            from mutagen.mp3 import MP3
            d = MP3(dst).info.length
        except Exception:
            r = subprocess.run([FFMPEG.replace("ffmpeg", "ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "json", dst], capture_output=True, text=True)
            d = float(json.loads(r.stdout)["format"]["duration"])
        durations.append(round(float(d), 3))
        print(f"scene-{i:02d}: {d:.3f}s")
    starts, total = [], 0.0
    cursor = INTRO
    for d in durations:
        starts.append(round(cursor, 3)); cursor += d + TAIL
    total = round(cursor - TAIL + OUTRO_HOLD, 3)
    data = {"fps": FPS, "tempo": TEMPO, "intro": INTRO, "tail": TAIL, "outroHold": OUTRO_HOLD,
            "durations": durations,
            "startsSec": starts,
            "sceneDurationsSec": [round(d + TAIL, 3) for d in durations[:-1]] + [round(durations[-1] + OUTRO_HOLD, 3)],
            "totalSec": total, "totalFrames": int(round(total * FPS))}
    with open(os.path.join(ROOT, "src/timings.json"), "w") as f:
        json.dump(data, f, indent=2)
    print("TOTAL", total, "s =", total // 60, "m", round(total % 60, 1), "s  frames:", data["totalFrames"])
    return data

if __name__ == "__main__":
    make_tones()
    make_music()
    process_vo()
    print("AUDIO DONE")
