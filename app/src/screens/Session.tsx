// Allenamento guidato: timer per serie, pause e cambio attrezzo (minimo 3 minuti), con la voce del coach.
import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { replacement } from '../coach';
import { ExIcon } from '../components/ExerciseRow';
import { Icon, MachineIcon } from '../components/Icons';
import { Btn, Small, toast } from '../components/ui';
import { groupColor } from '../catalog';
import { beep, buzz, initAudio, say, sessionScript, stopVoice, V } from '../media';
import { aiVoiceOn, prefetch } from '../voiceAI';
import { entryVol, exInfo, useStore } from '../store';
import { C, F, R } from '../theme';
import { PlanItem } from '../types';
import { fmtKg, fmtT, today } from '../util';

type Phase = 'prep' | 'work' | 'rest' | 'change' | 'deferred' | 'done';
interface Item extends PlanItem { done: number }
interface X {
  items: Item[]; idx: number; set: number; phase: Phase; dur: number; endAt: number; paused: number | null;
  deferred: Item[]; start: number; extra: number; lastRep: number; lastSec: number | null; spoke: Record<string, boolean>;
  stopLeft: number; intro: boolean; fb: 'e' | 'o' | 'h' | null;
}
const RING = 2 * Math.PI * 88;
const PH: Record<string, [string, string]> = { prep: ['Preparati', 'si parte tra'], work: ['Esegui', 'ripetizioni'], rest: ['Pausa', 'recupera'], change: ['Cambio attrezzo', 'almeno 3 minuti'] };

export default function Session({ navigation }: any) {
  useKeepAwake();
  const ins = useSafeAreaInsets();
  const store = useStore();
  const custom = store.custom;
  const settings = store.settings;
  const info = (it: PlanItem) => exInfo(it.exId, it.name, custom);
  const xr = useRef<X | null>(null);
  const [, setTick] = useState(0);
  const rerender = () => setTick((t) => (t + 1) % 1e9);
  const timed = (it: PlanItem) => { const x = info(it); return !!x.c || x.id === 'plank'; };
  const workSecs = (it: PlanItem) => { const x = info(it); return x.c ? it.reps * 60 : x.id === 'plank' ? it.reps : it.reps * settings.tempo; };
  const sid = (it: PlanItem) => `${xr.current!.start}_${it.exId}`;

  // ---------- avvio ----------
  useEffect(() => {
    const plan = useStore.getState().plan;
    if (!plan || !plan.items.length) { navigation.goBack(); return; }
    initAudio();
    xr.current = {
      items: plan.items.map((p) => ({ ...p, done: 0 })), idx: 0, set: 0, phase: 'prep', dur: 0, endAt: 0, paused: null,
      deferred: [], start: Date.now(), extra: 0, lastRep: 0, lastSec: null, spoke: {}, stopLeft: 0, intro: true, fb: null,
    };
    setPhase('prep', settings.voice ? 9 : 5);
    // frasi della sessione: la prima subito, le altre preparate in sottofondo con la voce IA
    const script = sessionScript(plan, info);
    say(script[0]);
    if (aiVoiceOn()) prefetch(script.slice(1));
    beep('tick');
    const iv = setInterval(loop, 200);
    return () => { clearInterval(iv); stopVoice(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // tasto indietro: chiede conferma
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { askEnd(); return true; });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cur = () => xr.current!.items[xr.current!.idx];

  function setPhase(ph: Phase, sec: number) {
    const X = xr.current!;
    Object.assign(X, { phase: ph, dur: sec, endAt: Date.now() + sec * 1000, paused: null, lastRep: 0, lastSec: null, spoke: {} });
    if (ph === 'rest') X.fb = null;
    const it = X.items[X.idx];
    if (it && settings.voice) {
      const x = info(it);
      if (ph === 'prep' && !X.intro) say(X.set === 0 ? V.exIntro(it, x) : V.setN(X.set + 1, it.sets));
      if (ph === 'work' && !x.c) say(V.go());
      if (ph === 'rest') say(V.rest(sec));
      if (ph === 'change') say(V.change(x, X.idx === X.items.length - 1));
    }
    if (ph === 'prep') X.intro = false;
    rerender();
  }

  function loop() {
    const X = xr.current;
    if (!X || X.paused != null || X.phase === 'deferred' || X.phase === 'done') return;
    const left = (X.endAt - Date.now()) / 1000;
    const it = cur();
    if (X.phase === 'work' && it && !timed(it)) {
      const rep = Math.min(it.reps, Math.floor((X.dur - left) / settings.tempo) + 1);
      if (rep !== X.lastRep) {
        X.lastRep = rep;
        beep(rep === it.reps ? 'hi' : 'tick');
        if (it.reps >= 6 && rep === it.reps - 1 && !X.spoke.l2) { X.spoke.l2 = true; say(V.last2()); }
      }
    }
    if (X.phase === 'rest' && left <= 10.5 && left > 8 && X.dur > 15 && !X.spoke.ten) { X.spoke.ten = true; say(V.ten()); }
    if (X.phase === 'work' && it && info(it).c && left <= X.dur / 2 && X.dur >= 120 && !X.spoke.half) { X.spoke.half = true; say(V.half()); }
    const sec = Math.ceil(left);
    if (sec !== X.lastSec) { X.lastSec = sec; if (sec <= 3 && sec > 0 && X.phase !== 'work') beep('tick'); }
    if (left <= 0) advance(); else rerender();
  }

  function advance() {
    const X = xr.current!;
    const it = cur();
    if (X.phase === 'prep') { setPhase('work', workSecs(it)); beep('go'); buzz('heavy'); return; }
    if (X.phase === 'work') {
      logSet(it); beep('end'); buzz('success');
      if (X.set + 1 < it.sets) { X.set++; setPhase('rest', it.rest + X.extra); } else nextExercise();
      return;
    }
    if (X.phase === 'rest') { X.extra = 0; setPhase('prep', 5); return; }
    if (X.phase === 'change') { X.set = 0; setPhase('prep', 5); }
  }

  function nextExercise() {
    const X = xr.current!;
    X.idx++; X.set = 0; X.extra = 0;
    if (X.idx < X.items.length) { setPhase('change', Math.max(180, settings.chg)); return; }
    if (X.deferred.length) { X.phase = 'deferred'; rerender(); askDeferred(); return; }
    finish();
  }

  function logSet(it: Item) {
    const X = xr.current!;
    let r = it.reps;
    if (info(it).c && X.dur) { const el = Math.round((X.dur * 1000 - (X.stopLeft || 0)) / 60000); r = Math.max(1, Math.min(it.reps, el)); }
    X.stopLeft = 0;
    useStore.getState().appendSet(today(), sid(it), { exId: it.exId, name: it.name, target: it.reps }, { w: it.weight, r });
    it.done++;
  }

  function finish() {
    const X = xr.current!;
    const L = (useStore.getState().logs[today()] || []).filter((e) => e.sid && e.sid.startsWith(X.start + '_'));
    say(V.done(L.length, L.reduce((a, e) => a + e.sets.length, 0), L.reduce((a, e) => a + entryVol(e, info(e as any)), 0)));
    X.phase = 'done'; beep('go'); buzz('success'); rerender();
  }

  function askDeferred() {
    const X = xr.current!;
    const it = X.deferred[0];
    const x = info(it);
    say(V.deferred(x));
    const rep = replacement(it, new Set(), new Set([...X.items.map((p) => p.exId), ...X.deferred.map((p) => p.exId)]));
    const buttons: any[] = [
      { text: 'Saltalo', style: 'cancel', onPress: () => { X.deferred.shift(); if (X.deferred.length) askDeferred(); else finish(); } },
    ];
    if (rep) buttons.push({ text: 'Fai ' + rep.name, onPress: () => { X.deferred.shift(); X.items.push({ ...rep, done: 0 }); X.set = 0; setPhase('change', Math.max(180, settings.chg)); } });
    buttons.push({ text: 'Lo faccio ora', onPress: () => { X.deferred.shift(); X.items.push({ ...it, done: 0 }); X.set = 0; setPhase('change', Math.max(180, settings.chg)); } });
    Alert.alert(`Ultimo giro: ${x.n}`, 'Prima era occupato. Adesso è libero?', buttons, { cancelable: false });
  }

  function busyMachine() {
    const X = xr.current;
    if (!X || X.idx >= X.items.length) return;
    const it = cur();
    const nm = info(it).n;
    Alert.alert(`${nm} è occupato?`, 'Lo tolgo per ora e passo al prossimo. A fine allenamento ti chiedo se rifarlo o sostituirlo.', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Sostituisci ora', onPress: () => {
          const plan = useStore.getState().plan;
          const rep = replacement(it, new Set([...(plan?.banned || []), it.exId]), new Set(X.items.map((p) => p.exId)));
          if (!rep) { toast('Nessuna alternativa per questo gruppo'); return; }
          if (it.done) { X.items.splice(X.idx + 1, 0, { ...rep, done: 0 }); nextExercise(); }
          else { X.items[X.idx] = { ...rep, done: 0 }; if (X.phase === 'work' || X.phase === 'rest') setPhase('change', Math.max(180, settings.chg)); else rerender(); }
          toast('Al suo posto: ' + rep.name);
        },
      },
      {
        text: 'Rimanda', onPress: () => {
          const started = it.done > 0;
          X.items.splice(X.idx, 1);
          if (!started) X.deferred.push(it);
          const plan = useStore.getState().plan;
          if (plan) useStore.getState().setPlan({ ...plan, banned: [...new Set([...(plan.banned || []), it.exId])] });
          X.set = 0; X.extra = 0;
          if (X.idx >= X.items.length) { if (X.deferred.length) { X.phase = 'deferred'; rerender(); askDeferred(); } else finish(); return; }
          if (started || X.phase === 'work' || X.phase === 'rest') setPhase('change', Math.max(180, settings.chg)); else rerender();
          toast(`${nm} rimandato a fine allenamento`);
        },
      },
    ]);
  }

  function feedback(f: 'e' | 'o' | 'h') {
    const X = xr.current!;
    const it = X.items[X.idx];
    if (!it) return;
    X.fb = f;
    useStore.getState().setLastFeedback(today(), sid(it), f);
    if (f === 'h') { X.endAt += 30000; X.dur += 30; say(V.hard()); toast('Ok, +30 s di pausa. Niente fretta.'); }
    rerender();
  }

  function togglePause() {
    const X = xr.current!;
    if (X.paused != null) { X.endAt = Date.now() + X.paused; X.paused = null; } else X.paused = X.endAt - Date.now();
    rerender();
  }

  function mainButton() {
    const X = xr.current;
    if (!X) return;
    if (X.phase === 'deferred') { askDeferred(); return; }
    if (X.phase === 'done') { navigation.goBack(); return; }
    if (X.paused != null) { togglePause(); return; }
    if (X.phase === 'prep') { X.endAt = Date.now(); advance(); return; }
    if (X.phase === 'work') { X.stopLeft = Math.max(0, X.endAt - Date.now()); X.endAt = Date.now(); advance(); return; }
    if (X.phase === 'rest') { X.extra = 0; setPhase('prep', 3); return; }
    if (X.phase === 'change') { X.endAt += 30000; X.dur += 30; toast('+30 secondi'); rerender(); }
  }

  function askEnd() {
    const X = xr.current;
    if (!X || X.phase === 'done') { navigation.goBack(); return; }
    Alert.alert("Terminare l'allenamento?", 'Le serie già fatte restano salvate nella giornata di oggi.', [
      { text: 'Continua', style: 'cancel' },
      { text: 'Termina', style: 'destructive', onPress: () => { stopVoice(); navigation.goBack(); } },
    ]);
  }

  // ---------- disegno ----------
  const X = xr.current;
  if (!X) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const it = X.items[X.idx];
  const tot = X.items.reduce((a, i) => a + i.sets, 0), done = X.items.reduce((a, i) => a + i.done, 0);
  const left = X.paused != null ? X.paused / 1000 : (X.endAt - Date.now()) / 1000;
  const frac = X.dur ? Math.max(0, Math.min(1, left / X.dur)) : 0;
  const ringColor = X.phase === 'rest' ? C.blue : X.phase === 'change' ? C.red : X.phase === 'done' ? C.green : C.accent;

  let phaseTxt = '', name = '', infoTxt = '', big = fmtT(left), sub = '', mainTxt = '';
  let iconEl: React.ReactNode = null;
  let nextEl: React.ReactNode = null;
  if (X.phase === 'done') {
    const L = (store.logs[today()] || []).filter((e) => e.sid && e.sid.startsWith(X.start + '_'));
    const vol = L.reduce((a, e) => a + entryVol(e, info(e as any)), 0);
    phaseTxt = 'Allenamento completato'; name = 'Ottimo lavoro';
    infoTxt = `${L.length} esercizi · ${L.reduce((a, e) => a + e.sets.length, 0)} serie · ${Math.round((Date.now() - X.start) / 60000)} min`;
    big = fmtKg(vol); sub = 'kg sollevati'; mainTxt = 'Chiudi';
    iconEl = <Icon name="check" size={40} color={C.green} stroke={2.6} />;
    nextEl = <Small>Tutto è già salvato in Oggi e nello Storico. La prossima volta il coach parte da qui.</Small>;
  } else if (X.phase === 'deferred') {
    phaseTxt = 'Esercizi rimandati'; name = info(X.deferred[0]).n; big = '?'; mainTxt = 'Decidi';
  } else if (it) {
    const x = info(it), card = !!x.c, plank = x.id === 'plank';
    phaseTxt = (X.paused != null ? 'In pausa · ' : '') + PH[X.phase][0] +
      (X.phase === 'work' || X.phase === 'prep' ? (card ? '' : ` · serie ${X.set + 1} di ${it.sets}`) : X.phase === 'rest' ? ` · poi serie ${X.set + 1} di ${it.sets}` : '');
    name = x.n;
    infoTxt = card ? `${it.reps} minuti · ${fmtKg(it.weight)} ${x.u} · ritmo comodo` : (it.weight ? fmtKg(it.weight) + ' kg · ' : '') + (plank ? it.reps + ' secondi' : it.reps + ' ripetizioni');
    sub = X.phase === 'work' ? (plank ? 'tieni la posizione' : card ? 'riscaldamento' : `rep ${Math.max(1, X.lastRep || 1)} di ${it.reps}`) : PH[X.phase][1];
    mainTxt = X.paused != null ? 'Riprendi' : { prep: 'Vai subito', work: card ? 'Ho finito' : 'Serie fatta', rest: 'Pronto', change: '+30 s' }[X.phase as 'prep'] || '';
    iconEl = <MachineIcon id={x.i} size={40} color={groupColor(x.g)} />;
    const nx = X.phase === 'change' ? it : X.phase === 'work' && X.set + 1 >= it.sets ? X.items[X.idx + 1] : null;
    if (nx) {
      const y = info(nx);
      nextEl = (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ExIcon x={y} size={46} />
          <View style={{ flex: 1 }}>
            <Small>{X.phase === 'change' ? 'Vai a' : 'Poi cambi attrezzo'}</Small>
            <Text style={{ fontFamily: F.semibold, color: C.ink, fontSize: 15.5 }}>{y.n}</Text>
            <Small>{y.c ? nx.reps + ' min' : `${nx.sets} × ${nx.reps}`} · {y.c ? `${fmtKg(nx.weight)} ${y.u}` : nx.weight ? fmtKg(nx.weight) + ' kg' : 'corpo libero'}{nx.inc ? ` · +${fmtKg(nx.inc)} kg` : ''}</Small>
          </View>
        </View>
      );
    } else {
      const rest = X.items.slice(X.idx + 1);
      nextEl = <Small>{rest.length ? 'Dopo: ' + rest.map((r) => info(r).n).join(' · ') : X.deferred.length ? 'Poi gli esercizi rimandati' : 'Ultimo esercizio, forza!'}</Small>;
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 10, paddingBottom: ins.bottom + 14, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable accessibilityLabel="Termina" onPress={askEnd} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={22} color={C.ink} stroke={2.4} /></Pressable>
        <View style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: C.surface3, overflow: 'hidden' }}><View style={{ width: `${tot ? (done / tot) * 100 : 100}%`, height: 6, backgroundColor: C.accent }} /></View>
        <Text style={{ fontFamily: F.display, fontSize: 18, color: C.mute }}>{Math.min(X.idx + 1, X.items.length)}/{X.items.length}</Text>
      </View>
      <Text style={{ textAlign: 'center', marginTop: 16, fontFamily: F.bold, fontSize: 14.5, color: ringColor }}>{phaseTxt}</Text>
      <Text style={{ textAlign: 'center', fontFamily: F.displayHeavy, fontSize: 36, color: C.ink, marginTop: 4, textTransform: 'uppercase' }} numberOfLines={2}>{name}</Text>
      <Text style={{ textAlign: 'center', fontFamily: F.body, fontSize: 15, color: C.mute }}>{infoTxt}</Text>
      <View style={{ alignSelf: 'center', width: 300, maxWidth: '86%', aspectRatio: 1, marginVertical: 14 }}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200" style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={100} cy={100} r={88} stroke={C.surface3} strokeWidth={14} fill="none" />
          <Circle cx={100} cy={100} r={88} stroke={ringColor} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={`${RING}`} strokeDashoffset={X.phase === 'done' ? 0 : RING * (1 - frac)} />
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          {iconEl}
          <Text style={{ fontFamily: F.displayHeavy, fontSize: 78, color: C.ink, lineHeight: 84 }}>{big}</Text>
          <Small>{sub}</Small>
        </View>
      </View>
      {X.phase === 'rest' ? (
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' }}>
          <Small>Com'era?</Small>
          {([['e', 'Facile'], ['o', 'Giusta'], ['h', 'Dura']] as const).map(([k, l]) => (
            <Pressable key={k} onPress={() => feedback(k)} style={{ paddingHorizontal: 14, minHeight: 42, justifyContent: 'center', borderRadius: R.m, backgroundColor: X.fb === k ? C.accent : C.surface }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: X.fb === k ? '#fff' : C.ink }}>{l}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{ marginTop: 'auto', backgroundColor: C.surface, borderRadius: R.l, padding: 12, minHeight: 64, justifyContent: 'center' }}>{nextEl}</View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {X.phase !== 'done' ? <Btn title="Occupato" icon="close" onPress={busyMachine} style={{ backgroundColor: C.redSoft, minHeight: 58 }} /> : null}
        <Btn title={mainTxt} kind="primary" onPress={mainButton} style={{ flex: 1, minHeight: 58 }} />
        {X.phase !== 'done' && X.phase !== 'deferred' ? (
          <Pressable accessibilityLabel="Pausa" onPress={togglePause} style={{ width: 58, minHeight: 58, borderRadius: R.m, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={X.paused != null ? 'play' : 'pause'} size={22} color={C.ink} fill={C.ink} stroke={0} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
