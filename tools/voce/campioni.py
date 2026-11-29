# Genera 3 voci di prova da "personal trainer" con Qwen3-TTS (Apache-2.0), su CPU.
# Ogni voce viene prima disegnata da una descrizione, poi clonata per dire tutte le frasi con lo stesso timbro.
import os, sys, time
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

OUT = sys.argv[1] if len(sys.argv) > 1 else "campioni"
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)

VOCI = {
    "marco_carico": "Italian man in his mid 30s, native Italian speaker with a neutral Italian accent. Energetic gym personal trainer: powerful warm baritone, loud, punchy and motivating, smiling while pushing the athlete, fast emphatic rhythm.",
    "sergente": "Italian man in his 40s, native Italian speaker. Intense drill-sergeant style strength coach: deep gravelly bass voice, commanding, forceful and loud, short emphatic phrases, almost shouting.",
    "giulia_energica": "Italian woman in her early 30s, native Italian speaker. High-energy fitness instructor: bright confident voice, upbeat, motivating and enthusiastic, fast punchy delivery.",
}
FRASI = [
    "Forza! Ultima serie, spingi con tutto quello che hai! Non mollare adesso!",
    "Grande serie! Recupera, novanta secondi. Bevi un sorso d'acqua.",
    "Lat machine. Tre serie da dieci, quaranta chili. Oggi aumentiamo di due chili e mezzo: te lo sei guadagnato!",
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
