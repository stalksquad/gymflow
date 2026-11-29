import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ExerciseSheet, { SheetMode } from '../components/ExerciseSheet';
import { Badge, ExerciseRow, Meta } from '../components/ExerciseRow';
import { Icon } from '../components/Icons';
import { Empty, H2, Small } from '../components/ui';
import WaterCard from '../components/WaterCard';
import { entryVol, exInfo, sessionsOf, useStore } from '../store';
import { C, F } from '../theme';
import { Entry } from '../types';
import { fmtKg, parseKey, today } from '../util';
import Shell from './Shell';

export function entryRowProps(e: Entry, day: string, logs: Record<string, Entry[]>, custom: any[]) {
  const x = exInfo(e.exId, e.name, custom);
  const reps = e.sets.map((s) => s.r);
  const same = reps.every((r) => r === reps[0]);
  const wMax = Math.max(0, ...e.sets.map((s) => s.w));
  const unit = x.c ? x.u || 'livello' : 'kg';
  const qty = x.c ? `${reps.reduce((a, b) => a + b, 0)} min` : `${e.sets.length} × ${same ? reps[0] : reps.join('/')}${x.id === 'plank' ? ' s' : ''}`;
  let cmp: React.ReactNode = null;
  const prev = sessionsOf(logs, e.exId, day)[0];
  if (prev) {
    const pw = Math.max(...prev.e.sets.map((s) => s.w));
    const gg = Math.round((parseKey(day).getTime() - parseKey(prev.k).getTime()) / 864e5);
    cmp = <><Meta>{gg === 1 ? 'ieri' : gg + ' gg fa'}: {fmtKg(pw)} {unit}</Meta>{wMax - pw > 0 ? <Badge text={`+${fmtKg(wMax - pw)} ${unit}`} /> : null}</>;
  }
  return { x, title: e.name || x.n, meta: <><Meta>{qty}</Meta>{cmp}</>, value: wMax ? fmtKg(wMax) : '—', unit, photo: e.photo };
}

export default function Today({ navigation }: any) {
  const logs = useStore((s) => s.logs);
  const custom = useStore((s) => s.custom);
  const k = today();
  const L = logs[k] || [];
  const [mode, setMode] = useState<SheetMode | null>(null);
  const vol = L.reduce((a, e) => a + entryVol(e, exInfo(e.exId, e.name, custom)), 0);
  const stats: [string, string][] = [
    [String(L.length), 'esercizi'],
    [String(L.reduce((a, e) => a + e.sets.length, 0)), 'serie'],
    [vol >= 10000 ? fmtKg(vol / 1000) + 'k' : fmtKg(vol), 'kg sollevati'],
  ];
  const plan = useStore((st) => st.plan);
  const settings = useStore((st) => st.settings);
  const hasPlan = !!plan && plan.date === k && plan.items.length > 0;
  const mins = hasPlan ? Math.round((plan!.items.reduce((a, it) => a + (exInfo(it.exId, it.name, custom).c ? it.reps * 60 : it.sets * (it.reps * settings.tempo + it.rest)), 0) + (plan!.items.length - 1) * settings.chg) / 60) : 0;
  const incs = hasPlan ? plan!.items.filter((i) => i.inc) : [];
  return (
    <Shell>
      <View style={{ backgroundColor: C.hero, borderRadius: 22, padding: 18, overflow: 'hidden', marginTop: 6 }}>
        <View style={{ position: 'absolute', right: -34, top: -14, width: 170, height: 170, borderRadius: 85, borderWidth: 18, borderColor: C.accent }} />
        <View style={{ position: 'absolute', right: 16, top: 32, width: 76, height: 76, borderRadius: 38, borderWidth: 10, borderColor: C.heroLine }} />
        <Text style={{ fontFamily: F.semibold, fontSize: 12, letterSpacing: 1.5, color: '#FFB394' }}>{hasPlan ? 'PIANO DI OGGI' : 'NESSUN PIANO PER OGGI'}</Text>
        <Text style={{ fontFamily: F.displayHeavy, fontSize: 44, lineHeight: 44, color: C.heroInk, textTransform: 'uppercase', marginTop: 6, maxWidth: 230 }} numberOfLines={2}>{hasPlan ? plan!.title : 'Che si fa oggi?'}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.heroMute, marginTop: 10 }}>
          {hasPlan ? `${plan!.items.length} esercizi  ·  ≈ ${mins} min${incs.length ? `  ·  +${fmtKg(incs[0].inc)} kg su ${exInfo(incs[0].exId, incs[0].name, custom).n.split(' ')[0]}` : ''}` : 'Il coach guarda cosa hai fatto e ti prepara la scheda.'}
        </Text>
        <Pressable onPress={() => hasPlan ? navigation.navigate('Session') : navigation.navigate('Piano', { autogen: Date.now() })} android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
          style={{ marginTop: 16, height: 54, borderRadius: 14, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' }}>
          <Icon name={hasPlan ? 'play' : 'spark'} size={18} color="#fff" fill={hasPlan ? '#fff' : undefined} stroke={hasPlan ? 0 : 2} />
          <Text style={{ fontFamily: F.bold, fontSize: 16, color: '#fff' }}>{hasPlan ? 'Inizia allenamento' : 'Genera il piano di oggi'}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}>
        {stats.map(([v, l]) => (
          <View key={l} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 16, padding: 12 }}>
            <Text style={{ fontFamily: F.displayHeavy, fontSize: 30, color: C.ink, lineHeight: 32 }}>{v}</Text>
            <Small>{l}</Small>
          </View>
        ))}
      </View>
      <WaterCard />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: 10, gap: 8 }}>
        <H2 style={{ flex: 1 }}>Fatto oggi</H2>
        <Pressable onPress={() => setMode({ kind: 'new', photo: true })} accessibilityLabel="Foto attrezzo" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40, borderRadius: 20, backgroundColor: C.surface }}>
          <Icon name="camera" size={18} color={C.ink} /><Text style={{ fontFamily: F.semibold, fontSize: 13.5, color: C.ink }}>Foto</Text>
        </Pressable>
        <Pressable onPress={() => setMode({ kind: 'new' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40, borderRadius: 20, backgroundColor: C.ink }}>
          <Icon name="plus" size={18} color={C.bg} /><Text style={{ fontFamily: F.semibold, fontSize: 13.5, color: C.bg }}>Aggiungi</Text>
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        {L.length ? [...L].reverse().map((e) => {
          const p = entryRowProps(e, k, logs, custom);
          return <ExerciseRow key={e.id} {...p} onPress={() => setMode({ kind: 'edit', day: k, entryId: e.id })} />;
        }) : <Empty text={"Nessun esercizio ancora oggi.\nScatta una foto all'attrezzo o aggiungilo a mano."} />}
      </View>
      <ExerciseSheet mode={mode} onClose={() => setMode(null)} />
    </Shell>
  );
}
