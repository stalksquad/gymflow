// Suoni, vibrazione e voce del coach.
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import * as Audio from 'expo-audio';
import { useStore } from './store';
import { Exercise, Plan, PlanItem } from './types';
import { pick } from './util';
import COPIONE from './copione.json';
import { PACK } from './voicePack';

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
// Il coach parla con frasi registrate (voce "glaciale ironico", generata con Qwen3-TTS) riprodotte in sequenza.
// Se una frase non è nel pacchetto, l'intera battuta la dice la voce del telefono.
export type Line = { text: string; clips: string[] };
const T = COPIONE as Record<string, string>;
const ln = (...ids: string[]): Line => ({ text: ids.map((i) => T[i] || '').join(' '), clips: ids });
const txt = (text: string): Line => ({ text, clips: [] });
const join = (...ls: Line[]): Line => ({ text: ls.map((l) => l.text).join(' '), clips: ([] as string[]).concat(...ls.map((l) => (l.clips.length ? l.clips : ['?']))) });
const rnd = (prefix: string, n: number) => `${prefix}_${Math.floor(Math.random() * n)}`;
const nearest = (v: number, opts: number[]) => opts.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

function speakAndroid(text: string) {
  const s = useStore.getState().settings;
  try { Speech.stop(); Speech.speak(text, { language: 'it-IT', rate: s.vRate || 1, pitch: 1, voice: s.vName || undefined }); } catch {}
}
let token = 0;
let current: any = null;
function stopClips() { token++; try { current?.pause?.(); current?.remove?.(); } catch {} current = null; }
function playClips(srcs: any[]) {
  stopClips();
  const my = token;
  const next = (i: number) => {
    if (my !== token || i >= srcs.length) return;
    let advanced = false;
    const go = () => { if (advanced) return; advanced = true; try { p.remove?.(); } catch {} next(i + 1); };
    let p: any;
    try { p = A.createAudioPlayer(srcs[i]); current = p; } catch { return; }
    try { p.addListener?.('playbackStatusUpdate', (st: any) => { if (st?.didJustFinish) go(); }); } catch {}
    setTimeout(go, 9000); // sicurezza: una frase non dura mai più di 9 secondi
    try { p.play(); } catch { go(); }
  };
  next(0);
}
export const hasCoachVoice = () => Object.keys(PACK).length > 0;
/** Parla: voce reale del coach se il pacchetto ha tutte le frasi, altrimenti la voce del telefono. */
export function say(line: Line | string, force = false) {
  const s = useStore.getState().settings;
  const l = typeof line === 'string' ? txt(line) : line;
  if (!l.text || (!s.voice && !force)) return;
  if (s.vEngine === 'coach' && l.clips.length && l.clips.every((c) => PACK[c])) {
    try { Speech.stop(); } catch {}
    playClips(l.clips.map((c) => PACK[c]));
    return;
  }
  stopClips();
  speakAndroid(l.text);
}
export const stopVoice = () => { try { Speech.stop(); } catch {} stopClips(); };
export const coachTest = (): Line => ln('test_0', 'test_1');
export async function italianVoices() {
  try {
    const v = await Speech.getAvailableVoicesAsync();
    const it = v.filter((x) => /^it/i.test(x.language));
    const q = (x: any) => (String(x.quality).toLowerCase() === 'enhanced' ? 1 : 0) + (/network|neural|natural/i.test(x.identifier) ? 1 : 0);
    return it.sort((a, b) => q(b) - q(a)).map((x, i) => ({ id: x.identifier, label: `Voce ${i + 1}${q(x) ? ' · alta qualità' : ''}${/network/i.test(x.identifier) ? ' · online' : ''}` }));
  } catch { return []; }
}

const exName = (x: Exercise): Line => (T['ex_' + x.id] ? ln('ex_' + x.id) : { text: x.n + '.', clips: ['?'] });

export const V = {
  start: (_p: Plan): Line => ln(rnd('start', 4)),
  exIntro: (it: PlanItem, x: Exercise): Line => {
    if (x.c) return ln('cardio_' + nearest(it.reps, [...Array(16)].map((_, i) => i + 5).concat([25, 30])));
    if (x.id === 'plank') return join(ln('ex_plank'), ln('plank_' + nearest(it.reps, [20, 30, 40, 45, 50, 60, 90])));
    const sets = Math.max(2, Math.min(5, it.sets)), reps = Math.max(5, Math.min(20, it.reps));
    const parts = [exName(x), sets === it.sets && reps === it.reps ? ln(`scheme_${sets}_${reps}`) : txt(`${it.sets} serie da ${it.reps}.`)];
    if (it.inc) parts.push(ln('inc_' + nearest(it.inc, [1, 2, 2.5, 5])));
    return join(...parts);
  },
  setN: (k: number, n: number): Line => (k === n ? ln(rnd('lastset', 4)) : T[`set_${k}_${n}`] ? ln(`set_${k}_${n}`) : txt(`Serie ${k} di ${n}.`)),
  go: (): Line => ln(rnd('go', 4)),
  last2: (): Line => ln(rnd('last2', 4)),
  rest: (s: number): Line => ln(rnd('praise', 6), 'rest_' + Math.max(45, Math.min(270, Math.round(s / 15) * 15))),
  ten: (): Line => ln(rnd('ten', 3)),
  hard: (): Line => ln(rnd('hard', 2)),
  change: (x: Exercise, last: boolean): Line => join(ln(last ? 'chg_last' : rnd('chg', 3)), exName(x), ln(rnd('chgtail', 3))),
  half: (): Line => ln(rnd('half', 2)),
  done: (_n: number, _sets: number, _vol: number): Line => ln(rnd('done', 4)),
  deferred: (x: Exercise): Line => join(ln('deferred'), exName(x)),
  firstEx: (it: PlanItem, x: Exercise): Line => join(ln('first'), V.exIntro(it, x)),
};
