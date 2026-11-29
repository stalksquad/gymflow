// Voce "personal trainer" con la sintesi vocale di Gemini: frasi generate una volta e salvate sul telefono.
import * as Audio from 'expo-audio';
import * as FS from 'expo-file-system';
import { useStore } from './store';

const A: any = Audio;
const FSa: any = FS;
const GBASE = 'https://generativelanguage.googleapis.com/v1beta/';

export const TRAINER_VOICES = [
  { id: 'Fenrir', label: 'Fenrir · esplosivo' },
  { id: 'Puck', label: 'Puck · carico' },
  { id: 'Orus', label: 'Orus · deciso' },
  { id: 'Alnilam', label: 'Alnilam · fermo' },
  { id: 'Algenib', label: 'Algenib · graffiante' },
  { id: 'Sadachbia', label: 'Sadachbia · vivace' },
  { id: 'Laomedeia', label: 'Laomedeia · solare' },
];
export const GRINTA = {
  normale: 'personal trainer italiano motivante: voce sicura, calda e incoraggiante, ritmo deciso',
  alta: 'personal trainer italiano carico e grintoso: incita con tanta energia, voce potente, ritmo serrato, come in sala pesi',
  sergente: 'allenatore italiano molto intenso, quasi urlato: spinge al massimo con voce potente e scandita, come un sergente in palestra',
} as const;

const st = () => useStore.getState();
export const aiVoiceOn = () => st().settings.vEngine === 'gemini' && !!st().settings.gKey;

// ---------- cache su disco ----------
function hash(s: string) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function voiceDir() {
  const d = new FSa.Directory(FSa.Paths.document, 'voce');
  if (!d.exists) d.create();
  return d;
}
const fileFor = (text: string) => {
  const s = st().settings;
  return new FSa.File(voiceDir(), `${hash(s.vAi + '|' + s.grinta + '|' + text)}.wav`);
};
export function clearVoiceCache() { try { const d = new FSa.Directory(FSa.Paths.document, 'voce'); if (d.exists) d.delete(); } catch {} }

function b64ToBytes(b64: string) {
  const bin = (globalThis as any).atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function wavFromPcm(pcm: Uint8Array, rate = 24000) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true);
  h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true);
  h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(h.buffer), 0); out.set(pcm, 44); return out;
}

// ---------- modello TTS ----------
async function ttsModel(): Promise<string> {
  const s = st().settings;
  if (s.gTtsModel) return s.gTtsModel;
  const r = await fetch(GBASE + 'models?pageSize=200', { headers: { 'x-goog-api-key': s.gKey.trim() } });
  if (!r.ok) throw new Error('Errore ' + r.status);
  const j = await r.json();
  const ver = (n: string) => { const v = n.match(/gemini-(\d+(?:\.\d+)?)/); return v ? parseFloat(v[1]) : 0; };
  const list: string[] = (j.models || []).map((m: any) => String(m.name).replace('models/', '')).filter((n: string) => /tts/.test(n));
  const score = (n: string) => (/preview/.test(n) ? 2 : 0) + (/lite/.test(n) ? 1 : 0) + (/pro/.test(n) ? 3 : 0);
  list.sort((a, b) => ver(b) - ver(a) || score(a) - score(b));
  if (!list.length) throw new Error('nessun modello vocale Gemini disponibile per questa chiave');
  st().setSettings({ gTtsModel: list[0] });
  return list[0];
}

async function synth(text: string): Promise<Uint8Array> {
  const s = st().settings;
  const model = await ttsModel();
  const style = GRINTA[s.grinta] || GRINTA.alta;
  const call = async (body: any) => {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 20000);
    try {
      const r = await fetch(GBASE + 'models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': s.gKey.trim() }, body: JSON.stringify(body),
      });
      if (!r.ok) { let m = 'Errore ' + r.status; try { m = (await r.json()).error.message || m; } catch {} const e: any = new Error(m); e.status = r.status; throw e; }
      return r.json();
    } finally { clearTimeout(to); }
  };
  let j: any;
  try {
    // formato attuale: voce e stile separati dal testo
    j = await call({ contents: [{ role: 'user', parts: [{ text, speech_metadata: { style } }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: s.vAi } } } });
  } catch (e: any) {
    if (e.status !== 400) throw e;
    // formato dei modelli precedenti: stile come istruzione nel testo
    j = await call({ contents: [{ role: 'user', parts: [{ text: `Leggi in italiano con il tono di un ${style}: ${text}` }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: s.vAi } } } } });
  }
  const part = (j.candidates?.[0]?.content?.parts || []).find((p: any) => p.inlineData || p.inline_data);
  const inl = part?.inlineData || part?.inline_data;
  if (!inl?.data) throw new Error('nessun audio nella risposta');
  const bytes = b64ToBytes(inl.data);
  const isWav = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46; // "RIFF"
  if (isWav) return bytes;
  const rate = parseInt(String(inl.mimeType || inl.mime_type || '').match(/rate=(\d+)/)?.[1] || '24000', 10);
  return wavFromPcm(bytes, rate);
}

const pending = new Map<string, Promise<string>>();
/** Restituisce il percorso del file audio della frase, generandolo se serve. */
export function voiceFile(text: string): Promise<string> {
  const f = fileFor(text);
  if (f.exists) return Promise.resolve(f.uri);
  const key = f.uri;
  if (pending.has(key)) return pending.get(key)!;
  const p = synth(text).then((bytes) => { f.create?.({ overwrite: true }); f.write(bytes); return f.uri as string; }).finally(() => pending.delete(key));
  pending.set(key, p);
  return p;
}

let player: any = null;
export function playFile(uri: string) {
  try { player?.pause?.(); player?.remove?.(); } catch {}
  try { player = A.createAudioPlayer({ uri }); player.play(); } catch {}
}
export function stopAiVoice() { try { player?.pause?.(); } catch {} }

/** Prepara in anticipo le frasi (una alla volta, per non superare i limiti del servizio). */
export async function prefetch(texts: string[]) {
  for (const t of texts) { try { await voiceFile(t); } catch { return; } }
}
