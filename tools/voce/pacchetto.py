# Genera le frasi del coach con la voce scelta (clonata dal campione "glaciale ironico") con Qwen3-TTS, su CPU.
# Uso: python pacchetto.py <cartella_uscita> <indice_parte> <numero_parti>
import json, os, sys, time
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, PART, PARTS = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)

REF_TEXT = ("Mh. Tutto qui? Pensavo fossi più forte. Dai... ultima serie. Fammi vedere qualcosa. "
            "Recupera. Novanta secondi. E non farmi aspettare, eh. "
            "Lat machine. Tre serie da dieci, quaranta chili. Oggi mettiamo due chili e mezzo in più... e non voglio sentire lamentele.")
lines = json.load(open(os.path.join(HERE, 'copione.json'), encoding='utf-8'))
ids = sorted(lines)[PART::PARTS]

t0 = time.time()
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.float32)
prompt = model.create_voice_clone_prompt(ref_audio=os.path.join(HERE, 'riferimento.wav'), ref_text=REF_TEXT, x_vector_only_mode=False)
print('modello pronto', round(time.time() - t0), 's', flush=True)
for n, k in enumerate(ids, 1):
    wavs, sr = model.generate_voice_clone(text=lines[k], language="Italian", voice_clone_prompt=prompt)
    sf.write(os.path.join(OUT, k + '.wav'), wavs[0], sr)
    print(f'{n}/{len(ids)} {k}', round(time.time() - t0), 's', flush=True)
