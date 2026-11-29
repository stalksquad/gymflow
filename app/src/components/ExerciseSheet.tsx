// Foglio per aggiungere/modificare un esercizio, anche partendo da una foto dell'attrezzo.
import * as IM from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { aiOn, recognize } from '../ai';
import { GROUPS, groupColor, groupName } from '../catalog';
import { catalog, sessionsOf, useStore } from '../store';
import { C, F, R } from '../theme';
import { Entry, Exercise, GroupId } from '../types';
import { fmtKg, parseNum, today, uid } from '../util';
import { MachineIcon } from './Icons';
import { Btn, Chip, Chips, Field, Label, Row, Sheet, Small, Stepper, toast } from './ui';

export type SheetMode =
  | { kind: 'new'; photo?: boolean }
  | { kind: 'edit'; day: string; entryId: string }
  | { kind: 'plan'; index: number };

const IMA: any = IM;
async function shrink(uri: string, width: number, quality: number) {
  try {
    const r = await IMA.manipulateAsync(uri, [{ resize: { width } }], { compress: quality, format: IMA.SaveFormat?.JPEG ?? 'jpeg', base64: true });
    return r.base64 as string;
  } catch { return null; }
}

export async function takePhoto(): Promise<{ thumb: string; big: string } | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) { toast('Serve il permesso della fotocamera'); return null; }
  const r = await ImagePicker.launchCameraAsync({ quality: 0.7 } as any);
  if (r.canceled || !r.assets?.length) return null;
  const uri = r.assets[0].uri;
  const big = await shrink(uri, 768, 0.75);
  const thumb = await shrink(uri, 160, 0.6);
  if (!big || !thumb) return null;
  return { big, thumb: 'data:image/jpeg;base64,' + thumb };
}

export default function ExerciseSheet({ mode, onClose }: { mode: SheetMode | null; onClose: () => void }) {
  const s = useStore();
  const cat = useMemo(() => catalog(s.custom), [s.custom]);
  const [q, setQ] = useState('');
  const [exId, setExId] = useState<string | null>(null);
  const [customG, setCustomG] = useState<GroupId>('core');
  const [w, setW] = useState(20);
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const loadDefaults = (x: Exercise) => {
    const h = sessionsOf(s.logs, x.id)[0];
    if (h) { setW(Math.max(...h.e.sets.map((z) => z.w))); setSets(x.c ? 1 : h.e.sets.length); setReps(x.c ? h.e.sets.reduce((a, z) => a + z.r, 0) : h.e.sets[0].r); }
    else { setW(x.base); setSets(x.c ? 1 : 3); setReps(x.rep); }
  };

  useEffect(() => {
    if (!mode) return;
    setMsg(''); setPhoto(undefined); setBusy(false); setCustomG('core');
    if (mode.kind === 'new') { setQ(''); setExId(null); setW(20); setSets(3); setReps(10); if (mode.photo) shoot(); }
    if (mode.kind === 'edit') {
      const e = (s.logs[mode.day] || []).find((x) => x.id === mode.entryId);
      if (e) { setQ(e.name); setExId(e.exId); setW(Math.max(...e.sets.map((z) => z.w))); setSets(e.sets.length); setReps(e.sets[0]?.r || 10); setPhoto(e.photo); }
    }
    if (mode.kind === 'plan' && s.plan) {
      const p = s.plan.items[mode.index];
      if (p) { setQ(p.name); setExId(p.exId); setW(p.weight); setSets(p.sets); setReps(p.reps); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  async function shoot() {
    const ph = await takePhoto();
    if (!ph) return;
    setPhoto(ph.thumb);
    if (!aiOn()) { setMsg('Foto salvata. Scegli qui sotto che attrezzo è (attiva Claude o Gemini nelle Impostazioni per il riconoscimento automatico).'); return; }
    setBusy(true); setMsg('Riconosco l\'attrezzo…');
    try {
      const r = await recognize(ph.big);
      if (r.exId) {
        const x = cat.find((e) => e.id === r.exId)!;
        setExId(x.id); setQ(x.n); loadDefaults(x);
        setMsg(`Sembra: ${x.n}${r.confidence < 0.6 ? ' (non ne sono sicuro, controlla)' : ''}.`);
      } else {
        setExId('custom'); setQ(r.name); setCustomG((r.group as GroupId) || 'core');
        setMsg(`Sembra: ${r.name}, un attrezzo nuovo. Controlla il gruppo: lo aggiungo ai tuoi attrezzi.`);
      }
    } catch (e: any) { setMsg('Non riesco a riconoscerlo (' + e.message + '). Sceglilo qui sotto.'); }
    finally { setBusy(false); }
  }

  const sel = exId && exId !== 'custom' ? cat.find((e) => e.id === exId) : null;
  const isCardio = sel ? !!sel.c : exId === 'custom' && customG === 'cardio';
  const step = sel?.step || (isCardio ? 0.5 : 2.5);
  const unit = sel?.c ? sel.u || 'livello' : isCardio ? 'livello' : 'kg';

  const ql = q.trim().toLowerCase();
  const freq = useMemo(() => { const f: Record<string, number> = {}; for (const k in s.logs) for (const e of s.logs[k]) f[e.exId] = (f[e.exId] || 0) + 1; return f; }, [s.logs]);
  let list = cat.filter((e) => !ql || e.n.toLowerCase().includes(ql) || groupName(e.g).toLowerCase().includes(ql));
  if (!ql) list = [...list].sort((a, b) => (freq[b.id] || 0) - (freq[a.id] || 0));
  list = list.slice(0, 14);
  const exact = cat.some((e) => e.n.toLowerCase() === ql);

  function save() {
    let id = exId;
    let name = q.trim();
    if (!id) { const m = cat.find((e) => e.n.toLowerCase() === name.toLowerCase()); if (m) { id = m.id; name = m.n; } else if (name) id = 'custom'; }
    if (!id) { toast('Scegli o scrivi un esercizio'); return; }
    if (id === 'custom') {
      const cid = 'c_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30);
      if (!cat.some((e) => e.id === cid)) {
        s.addCustom({ id: cid, n: name.slice(0, 40), g: customG, i: customG === 'cardio' ? 'treadmill' : 'custom', base: w, step: customG === 'cardio' ? 0.5 : 2.5, rep: reps, rest: customG === 'cardio' ? 0 : 90, c: customG === 'cardio', u: customG === 'cardio' ? 'livello' : '' });
        toast('Aggiunto ai tuoi attrezzi');
      }
      id = cid;
    } else name = cat.find((e) => e.id === id)!.n;
    const nSets = isCardio ? 1 : sets;
    if (mode?.kind === 'plan' && s.plan) {
      const items = [...s.plan.items];
      items[mode.index] = { ...items[mode.index], exId: id, name, weight: w, sets: nSets, reps, isNew: false };
      s.setPlan({ ...s.plan, items });
      onClose(); return;
    }
    const day = mode?.kind === 'edit' ? mode.day : today();
    const old = mode?.kind === 'edit' ? (s.logs[day] || []).find((x) => x.id === mode.entryId) : undefined;
    const e: Entry = {
      id: old?.id || uid(), exId: id, name, photo: photo || old?.photo, ts: old?.ts || Date.now(), target: reps, sid: old?.sid,
      sets: [...Array(nSets)].map((_, i) => ({ w, r: reps, f: old?.sets[i]?.f })),
    };
    s.saveEntry(day, e);
    toast('Salvato');
    onClose();
  }

  const title = mode?.kind === 'edit' ? 'Modifica esercizio' : mode?.kind === 'plan' ? 'Modifica nel piano' : 'Aggiungi esercizio';
  return (
    <Sheet visible={!!mode} onClose={onClose} title={title}
      footer={<Row>
        {mode?.kind === 'edit' ? <Btn title="Elimina" kind="danger" onPress={() => { s.deleteEntry(mode.day, mode.entryId); toast('Eliminato'); onClose(); }} /> : null}
        <Btn title="Annulla" onPress={onClose} style={{ flex: 1 }} />
        <Btn title="Salva" kind="primary" onPress={save} style={{ flex: 1 }} />
      </Row>}>
      {photo || busy || msg ? (
        <Row style={{ backgroundColor: C.bg, borderRadius: R.m, padding: 10, marginBottom: 6 }}>
          {photo ? <Image source={{ uri: photo }} style={{ width: 64, height: 64, borderRadius: 12 }} /> : null}
          <View style={{ flex: 1 }}>
            {busy ? <ActivityIndicator color={C.accent} style={{ alignSelf: 'flex-start' }} /> : null}
            <Small style={{ color: C.ink }}>{msg}</Small>
          </View>
        </Row>
      ) : null}
      {mode?.kind === 'new' && !photo ? <Btn title="Scatta una foto all'attrezzo" icon="camera" onPress={shoot} style={{ marginBottom: 4 }} /> : null}
      <Field label="Attrezzo o esercizio" value={q} onChangeText={(t) => { setQ(t); setExId(null); }} placeholder="Es. leg press, lat machine…" autoCorrect={false} />
      <Chips style={{ marginTop: 10 }}>
        {list.map((e) => (
          <Chip key={e.id} title={e.n} on={exId === e.id} onPress={() => { setExId(e.id); setQ(e.n); loadDefaults(e); }}
            left={<MachineIcon id={e.i} size={18} color={exId === e.id ? '#fff' : groupColor(e.g)} />} />
        ))}
        {ql && !exact ? <Chip title={`Usa “${q.trim()}”`} on={exId === 'custom'} onPress={() => setExId('custom')} /> : null}
      </Chips>
      {exId === 'custom' ? (
        <>
          <Label style={{ marginTop: 14 }}>Attrezzo nuovo: che cosa allena?</Label>
          <Chips>{(Object.keys(GROUPS) as GroupId[]).map((g) => <Chip key={g} title={GROUPS[g][0]} on={customG === g} color={GROUPS[g][1]} onPress={() => { setCustomG(g); if (g === 'cardio') { setW(6); setReps(10); } }} />)}</Chips>
        </>
      ) : null}
      <Label style={{ marginTop: 14 }}>{isCardio ? 'Intensità e durata' : 'Carico e ripetizioni'}</Label>
      <Row gap={10}>
        <Stepper label={isCardio ? `Velocità / ${unit}` : 'Peso (kg)'} value={fmtKg(w)} onMinus={() => setW((v) => Math.max(0, Math.round((v - step) * 10) / 10))} onPlus={() => setW((v) => Math.round((v + step) * 10) / 10)} />
        {!isCardio ? <Stepper label="Serie" value={String(sets)} onMinus={() => setSets((v) => Math.max(1, v - 1))} onPlus={() => setSets((v) => Math.min(10, v + 1))} /> : null}
        <Stepper label={isCardio ? 'Minuti' : sel?.id === 'plank' ? 'Secondi' : 'Ripetizioni'} value={String(reps)} onMinus={() => setReps((v) => Math.max(1, v - 1))} onPlus={() => setReps((v) => Math.min(180, v + 1))} />
      </Row>
      <Field placeholder={isCardio ? 'Oppure scrivi velocità o livello esatto' : 'Oppure scrivi il peso esatto'} keyboardType="decimal-pad"
        onChangeText={(t) => { const v = parseNum(t); if (v != null && v >= 0) setW(v); }} />
      <View style={{ height: 8 }} />
    </Sheet>
  );
}
