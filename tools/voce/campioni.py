# Genera 3 voci di prova da "personal trainer" con Qwen3-TTS (Apache-2.0), su CPU.
# Ogni voce viene prima disegnata da una descrizione, poi clonata per dire tutte le frasi con lo stesso timbro.
import os, sys, time
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

OUT = sys.argv[1] if len(sys.argv) > 1 else "campioni"
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)

BASE = "Italian man in his late 30s, native Italian speaker from northern Italy, real person talking in a gym, not a narrator or announcer. Arrogant, cold and superior strength coach, unimpressed and slightly sarcastic, low deep voice. "
VOCI = {
    "glaciale_naturale": BASE + "Very natural conversational delivery with real breaths, small hesitations and relaxed casual intonation, like talking to someone standing next to him; dry, confident, effortless.",
    "glaciale_vicino": BASE + "Close to the microphone, quieter and intimate, audible breathing and natural pauses, half-whispered contempt, very human and realistic, like a voice message recorded on a phone.",
    "glaciale_ironico": BASE + "Natural human speech with a short amused exhale, a faint smirk in the voice, irregular natural rhythm, mocking but warm underneath, speaks casually like a real friend who trains you.",
}
FRASI = [
    "Mh. Tutto qui? Pensavo fossi più forte. Dai... ultima serie. Fammi vedere qualcosa.",
    "Recupera. Novanta secondi. E non farmi aspettare, eh.",
    "Lat machine. Tre serie da dieci, quaranta chili. Oggi mettiamo due chili e mezzo in più... e non voglio sentire lamentele.",
]
kw = dict(device_map="cpu", dtype=torch.float32)

t0 = time.time()
design = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", **kw)
refs = {}
for nome, descr in VOCI.items():
    w, sr = design.generate_voice_design(text=FRASI[0], language="Italian", instruct=descr)
    refs[nome] = (w[0], sr)
    sf.write(f"{OUT}/{nome}_0.wav", w[0], sr)
    print(nome, "disegnata", round(time.time() - t0), "s", flush=True)
del design

clone = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", **kw)
for nome, (w0, sr0) in refs.items():
    prompt = clone.create_voice_clone_prompt(ref_audio=(w0, sr0), ref_text=FRASI[0], x_vector_only_mode=False)
    for i, f in enumerate(FRASI[1:], start=1):
        w, sr = clone.generate_voice_clone(text=f, language="Italian", voice_clone_prompt=prompt)
        sf.write(f"{OUT}/{nome}_{i}.wav", w[0], sr)
        print(nome, "frase", i, round(time.time() - t0), "s", flush=True)
print("fatto in", round(time.time() - t0), "s")
