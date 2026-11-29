// Suoni, vibrazione e voce del coach.
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import * as Audio from 'expo-audio';
import { useStore } from './store';
import { Exercise, Plan, PlanItem } from './types';
import { pick } from './util';
import { aiVoiceOn, playFile, stopAiVoice, voiceFile } from './voiceAI';

const A: any = Audio;
let players: Record<string, any> = {};
let audioReady = false;
const SOURCES: Record<string, any> = {
  tick: require('../assets/tick.wav'),
  hi: require('../assets/hi.wav'),
  go: require('../assets/go.wav'),
  end: require('../assets/end.wav'),
};

export async function initAudio() {
  if (audioReady) return;
  audioReady = true;
  try { await A.setAudioModeAsync?.({ playsInSilentMode: true, interruptionModeAndroid: 'duckOthers', shouldPlayInBackground: false }); } catch {}
  try { for (const k of Object.keys(SOURCES)) players[k] = A.createAudioPlayer(SOURCES[k]); } catch { players = {}; }
}
export function beep(kind: 'tick' | 'hi' | 'go' | 'end') {
  const p = players[kind];
  if (!p) return;
  try { p.seekTo?.(0); p.play?.(); } catch {}
}
export function buzz(kind: 'light' | 'medium' | 'heavy' | 'success' | 'error' = 'light') {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else Haptics.impactAsync(kind === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

// ---------- voce ----------
function speakAndroid(text: string) {
  const s = useStore.getState().settings;
  try { Speech.stop(); Speech.speak(text, { language: 'it-IT', rate: s.vRate || 1, pitch: 1, voice: s.vName || undefined }); } catch {}
}
/** Parla: voce da personal trainer (Gemini) se attiva e pronta entro 2,5 s, altrimenti la voce del telefono. */
export function say(text: string, force = false) {
  const s = useStore.getState().settings;
  if (!text || (!s.voice && !force)) return;
  if (!aiVoiceOn()) { speakAndroid(text); return; }
  let done = false;
  const t = setTimeout(() => { if (!done) { done = true; speakAndroid(text); } }, 2500);
  voiceFile(text).then((uri) => { if (!done) { done = true; clearTimeout(t); try { Speech.stop(); } catch {} playFile(uri); } })
    .catch(() => { if (!done) { done = true; clearTimeout(t); speakAndroid(text); } });
}
export const stopVoice = () => { try { Speech.stop(); } catch {} stopAiVoice(); };
export async function italianVoices() {
  try {
    const v = await Speech.getAvailableVoicesAsync();
    const it = v.filter((x) => /^it/i.test(x.language));
    const q = (x: any) => (String(x.quality).toLowerCase() === 'enhanced' ? 1 : 0) + (/network|neural|natural/i.test(x.identifier) ? 1 : 0);
    return it.sort((a, b) => q(b) - q(a)).map((x, i) => ({ id: x.identifier, label: `Voce ${i + 1}${q(x) ? ' · alta qualità' : ''}${/network/i.test(x.identifier) ? ' · online' : ''}` }));
  } catch { return []; }
}

// frasi uguali per tutta la sessione: così si possono preparare in anticipo con la voce IA
const memo = new Map<string, string>();
export const resetScript = () => memo.clear();
const once = (k: string, f: () => string) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k)!; };
const hot = () => useStore.getState().settings.grinta !== 'normale';

const kg = (w: number) => String(Math.round(w * 10) / 10).replace('.', ',') + ' chili';
const firstName = () => (useStore.getState().profile.name || '').split(' ')[0];

export const V = {
  start: (p: Plan) => once('start', () => {
    const n = firstName();
    return pick(n ? [`Iniziamo, ${n}! `, `Ciao ${n}, si parte! `, `Eccoci qua, ${n}. `] : ['Iniziamo! ', 'Si parte! ', 'Eccoci qua. ']) +
      `Oggi ${p.title || 'allenamento completo'}: ${p.items.length} esercizi. ` +
      (hot() ? pick(['Oggi si spinge, niente scuse!', 'Testa giù e lavoriamo. Oggi facciamo vedere chi comanda!', 'Ogni ripetizione conta. Andiamo a prenderci il risultato!'])
        : pick(['Concentrati sul movimento, il peso arriva da sé.', 'Un esercizio alla volta, senza fretta.', 'Ogni serie fatta bene è un passo avanti.']));
  }),
  exIntro: (it: PlanItem, x: Exercise) => once(`in:${x.id}:${it.sets}:${it.reps}:${it.weight}`, () =>
    x.c ? `Riscaldamento: ${x.n}, ${it.reps} minuti a ritmo comodo.`
      : `${x.n}. ${it.sets} serie da ${it.reps}${x.id === 'plank' ? ' secondi' : ''}${it.weight ? ', ' + kg(it.weight) : ''}.` +
        (it.inc ? ' ' + pick([`Oggi aumentiamo di ${kg(it.inc)}. Te lo sei guadagnato!`, `Più ${kg(it.inc)} rispetto all'ultima volta. Sei pronto, spingi!`]) : '')),
  setN: (k: number, n: number) => once(`set:${k}:${n}`, () => k === n
    ? (hot() ? pick(['Ultima serie! Dai tutto quello che hai!', 'Ultima! Adesso si vede il carattere!', "Ultima serie, svuota il serbatoio!"]) : pick(['Ultima serie. Dai tutto, ma con tecnica.', 'Ultima serie, chiudiamo bene.']))
    : hot() ? pick([`Serie ${k}! Carica e spingi!`, `Serie ${k} di ${n}. Forza, si riparte!`, `Serie ${k}. Concentrato, andiamo!`]) : pick([`Serie ${k} di ${n}.`, `Serie ${k}. Respira e parti.`])),
  go: () => once('go', () => hot() ? pick(['Vai! Spingi!', 'Via! Forza!', 'Dai, dai, dai!']) : pick(['Via!', 'Vai!'])),
  last2: () => once('l2', () => hot() ? pick(['Ultime due! Non mollare adesso!', 'Ancora due! Spingi, spingi!', 'Due! Stringi i denti!']) : pick(['Ultime due, forza!', 'Ancora due!'])),
  rest: (s: number) => once(`rest:${s}`, () => (hot() ? pick(['Grande serie! ', 'Così si fa! ', 'Bestia! ', 'Pulita e potente! ']) : pick(['Ottima serie! ', 'Bravo, così! ', 'Ben fatto. '])) + `Recupera, ${s} secondi.`),
  ten: () => once('ten', () => hot() ? pick(['Dieci secondi! In posizione, si riparte!', 'Dieci secondi. Preparati a spingere!']) : pick(['Dieci secondi. Preparati.', 'Mancano dieci secondi.'])),
  hard: () => once('hard', () => pick(['Ok, respira. Ti do trenta secondi in più.', 'Tranquillo, trenta secondi extra. Recupera bene e poi spacchiamo.'])),
  change: (x: Exercise, last: boolean) => once(`chg:${x.id}:${last}`, () => (hot() ? pick(['Esercizio distrutto! ', 'Fatto, grande lavoro! ', 'Anche questo è andato, alla grande! ']) : pick(['Esercizio completato! ', 'Fatto, grande! '])) + (last ? 'Ultimo esercizio: ' : 'Prossimo: ') + `${x.n}. Hai tre minuti per cambiare attrezzo. ` + pick(["Bevi un sorso d'acqua.", "Sciogli un po' le spalle.", 'Respira con calma.'])),
  half: () => once('half', () => pick(['Metà riscaldamento. Bene così.', 'Sei a metà, ritmo regolare.'])),
  done: (n: number, sets: number, vol: number) => `Allenamento finito! ${n} esercizi, ${sets} serie` + (vol ? `, ${Math.round(vol)} chili sollevati in totale` : '') + '. ' + (hot() ? pick(['Oggi hai spaccato. Sono fiero di te!', 'Missione compiuta, campione! Ora recupera e bevi.']) : pick(['Grande lavoro, ci vediamo alla prossima.', 'Ottimo. Recupera bene e mangia qualcosa di buono.'])),
  deferred: (x: Exercise) => `Ultimo giro. ${x.n} prima era occupato: guarda se adesso è libero.`,
};

/** Tutte le frasi prevedibili della sessione, da preparare in anticipo con la voce IA. */
export function sessionScript(p: Plan, info: (it: PlanItem) => Exercise) {
  resetScript();
  const out: string[] = [];
  const first = p.items[0];
  if (first) out.push(V.start(p) + ' Primo esercizio: ' + V.exIntro(first, info(first)));
  out.push(V.go(), V.last2(), V.ten());
  p.items.forEach((it, i) => {
    const x = info(it);
    if (i > 0) { out.push(V.change(x, i === p.items.length - 1)); out.push(V.exIntro(it, x)); }
    if (!x.c) { out.push(V.rest(it.rest)); for (let k = 2; k <= it.sets; k++) out.push(V.setN(k, it.sets)); }
  });
  out.push(V.hard());
  return [...new Set(out)];
}
