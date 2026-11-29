// Suoni, vibrazione e voce del coach.
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import * as Audio from 'expo-audio';
import { useStore } from './store';
import { Exercise, Plan, PlanItem } from './types';
import { pick } from './util';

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
export function say(text: string, force = false) {
  const s = useStore.getState().settings;
  if (!text || (!s.voice && !force)) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: 'it-IT', rate: s.vRate || 1, pitch: 1, voice: s.vName || undefined });
  } catch {}
}
export const stopVoice = () => { try { Speech.stop(); } catch {} };
export async function italianVoices() {
  try {
    const v = await Speech.getAvailableVoicesAsync();
    const it = v.filter((x) => /^it/i.test(x.language));
    const q = (x: any) => (String(x.quality).toLowerCase() === 'enhanced' ? 1 : 0) + (/network|neural|natural/i.test(x.identifier) ? 1 : 0);
    return it.sort((a, b) => q(b) - q(a)).map((x, i) => ({ id: x.identifier, label: `Voce ${i + 1}${q(x) ? ' · alta qualità' : ''}${/network/i.test(x.identifier) ? ' · online' : ''}` }));
  } catch { return []; }
}

const kg = (w: number) => String(Math.round(w * 10) / 10).replace('.', ',') + ' chili';
const firstName = () => (useStore.getState().profile.name || '').split(' ')[0];

export const V = {
  start: (p: Plan) => {
    const n = firstName();
    return pick(n ? [`Iniziamo, ${n}! `, `Ciao ${n}, si parte! `, `Eccoci qua, ${n}. `] : ['Iniziamo! ', 'Si parte! ', 'Eccoci qua. ']) +
      `Oggi ${p.title || 'allenamento completo'}: ${p.items.length} esercizi. ` +
      pick(['Concentrati sul movimento, il peso arriva da sé.', 'Un esercizio alla volta, senza fretta.', 'Ogni serie fatta bene è un passo avanti.', 'Diamoci dentro, con calma e testa.']);
  },
  exIntro: (it: PlanItem, x: Exercise) =>
    x.c ? `Riscaldamento: ${x.n}, ${it.reps} minuti a ritmo comodo.`
      : `${x.n}. ${it.sets} serie da ${it.reps}${x.id === 'plank' ? ' secondi' : ''}${it.weight ? ', ' + kg(it.weight) : ''}.` +
        (it.inc ? ' ' + pick([`Oggi aumentiamo di ${kg(it.inc)}. Te lo sei guadagnato.`, `Più ${kg(it.inc)} rispetto all'ultima volta. Sei pronto.`]) : ''),
  setN: (k: number, n: number) => k === n
    ? pick(['Ultima serie. Dai tutto, ma con tecnica.', 'Ultima serie, chiudiamo bene.', 'Ultima! Fai vedere di cosa sei capace.'])
    : pick([`Serie ${k} di ${n}.`, `Serie ${k}. Respira e parti.`, `Ecco la serie ${k} di ${n}.`]),
  go: () => pick(['Via!', 'Vai!', 'Si parte!']),
  last2: () => pick(['Ultime due, forza!', 'Ancora due!', 'Due ancora, tieni duro!']),
  rest: (s: number) => pick(['Ottima serie! ', 'Bravo, così! ', 'Bene! ', 'Pulita, ottimo lavoro. ', 'Ben fatto. ']) + `Recupera, ${s} secondi.`,
  ten: () => pick(['Dieci secondi. Preparati.', 'Dieci secondi, torna in posizione.', 'Mancano dieci secondi.']),
  hard: () => pick(['Ok, respira. Ti do trenta secondi in più.', 'Tranquillo, trenta secondi extra. Non devi sfinirti.']),
  change: (x: Exercise, last: boolean) => pick(['Esercizio completato! ', 'Fatto, grande! ', 'Anche questo è andato. ']) + (last ? 'Ultimo esercizio: ' : 'Prossimo: ') + `${x.n}. Hai tre minuti per cambiare attrezzo. ` + pick(["Bevi un sorso d'acqua.", "Sciogli un po' le spalle.", 'Respira con calma.']),
  half: () => pick(['Metà riscaldamento. Bene così.', 'Sei a metà, ritmo regolare.']),
  done: (n: number, sets: number, vol: number) => `Allenamento finito! ${n} esercizi, ${sets} serie` + (vol ? `, ${Math.round(vol)} chili sollevati in totale` : '') + '. ' + pick(['Grande lavoro, ci vediamo alla prossima.', 'Oggi hai fatto un passo avanti. Ricordati di bere.', 'Ottimo. Recupera bene e mangia qualcosa di buono.']),
  deferred: (x: Exercise) => `Ultimo giro. ${x.n} prima era occupato: guarda se adesso è libero.`,
};
