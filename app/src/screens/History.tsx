import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ExerciseSheet, { SheetMode } from '../components/ExerciseSheet';
import { ExerciseRow } from '../components/ExerciseRow';
import { Empty, H1, H2, IconBtn, Small } from '../components/ui';
import { entryVol, exInfo, useStore } from '../store';
import { C, F, R } from '../theme';
import { addDays, dkey, fmtKg, GG, MESI, parseKey, today } from '../util';
import Shell from './Shell';
import { entryRowProps } from './Today';

function weekStart(off: number) {
  const d = new Date();
  const wd = (d.getDay() + 6) % 7;
  return addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd), off * 7);
}

export default function History() {
  const logs = useStore((s) => s.logs);
  const custom = useStore((s) => s.custom);
  const water = useStore((s) => s.water);
  const [off, setOff] = useState(0);
  const [sel, setSel] = useState(today());
  const [mode, setMode] = useState<SheetMode | null>(null);
  const st = weekStart(off), en = addDays(st, 6);
  const days = useMemo(() => [...Array(7)].map((_, i) => addDays(st, i)), [off]);
  const t = today();
  const selDay = days.some((d) => dkey(d) === sel) ? sel : dkey(off === 0 ? new Date() : days.find((d) => (logs[dkey(d)] || []).length) || days[0]);
  const vols = days.map((d) => (logs[dkey(d)] || []).reduce((a, e) => a + entryVol(e, exInfo(e.exId, e.name, custom)), 0));
  const mx = Math.max(1, ...vols);
  const L = logs[selDay] || [];
  const sd = parseKey(selDay);
  const wd = water[selDay] || 0;
  const label = off === 0 ? 'Questa settimana' : off === -1 ? 'Settimana scorsa' : `${st.getDate()} ${MESI[st.getMonth()]} – ${en.getDate()} ${MESI[en.getMonth()]}`;

  return (
    <Shell>
      <H1 style={{ marginTop: 6 }}>Storico</H1>
      <Small style={{ marginBottom: 12 }}>Scorri le settimane per rivedere cosa hai fatto.</Small>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <IconBtn name="left" label="Settimana precedente" onPress={() => setOff(off - 1)} />
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: F.display, fontSize: 21, color: C.ink }}>{label}</Text>
        <View style={{ opacity: off >= 0 ? 0.3 : 1 }}><IconBtn name="right" label="Settimana successiva" onPress={() => off < 0 && setOff(off + 1)} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {days.map((d) => {
          const k = dkey(d), on = k === selDay, has = (logs[k] || []).length > 0;
          return (
            <Pressable key={k} onPress={() => setSel(k)} style={{ flex: 1, backgroundColor: on ? C.accent : C.surface, borderRadius: R.m, paddingVertical: 8, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.body, fontSize: 12, color: on ? '#DFE6FF' : C.mute }}>{GG[d.getDay()]}</Text>
              <Text style={{ fontFamily: F.display, fontSize: 22, color: k === t && !on ? C.accent : C.ink }}>{d.getDate()}</Text>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: has ? C.red : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
      {vols.some((v) => v) ? (
        <View style={{ gap: 6, marginBottom: 16 }}>
          {days.map((d, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ width: 34, fontFamily: F.body, fontSize: 13, color: C.mute }}>{GG[d.getDay()]}</Text>
              <View style={{ flex: 1, height: 10, borderRadius: 9, backgroundColor: C.surface2, overflow: 'hidden' }}>
                <View style={{ width: `${(vols[i] / mx) * 100}%`, height: 10, borderRadius: 9, backgroundColor: C.accent }} />
              </View>
              <Text style={{ width: 74, textAlign: 'right', fontFamily: F.body, fontSize: 13, color: C.mute }}>{vols[i] ? fmtKg(vols[i]) + ' kg' : 'riposo'}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <H2 style={{ marginBottom: 10 }}>{`${GG[sd.getDay()]} ${sd.getDate()} ${MESI[sd.getMonth()]}`}{L.length ? ` · ${L.length} esercizi` : ''}{wd ? ` · acqua ${fmtKg(wd * 0.5)} L` : ''}</H2>
      <View style={{ gap: 10 }}>
        {L.length ? L.map((e) => <ExerciseRow key={e.id} {...entryRowProps(e, selDay, logs, custom)} onPress={() => setMode({ kind: 'edit', day: selDay, entryId: e.id })} />)
          : <Empty icon="calendar" text="Giorno di riposo." />}
      </View>
      <ExerciseSheet mode={mode} onClose={() => setMode(null)} />
    </Shell>
  );
}
