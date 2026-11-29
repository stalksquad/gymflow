import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ExerciseSheet, { SheetMode } from '../components/ExerciseSheet';
import { Badge, ExerciseRow, Meta } from '../components/ExerciseRow';
import { Icon } from '../components/Icons';
import { Empty, H1, Small } from '../components/ui';
import WaterCard from '../components/WaterCard';
import { entryVol, exInfo, sessionsOf, useStore } from '../store';
import { C, F, R } from '../theme';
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

function Action({ title, sub, icon, onPress, bg, wide }: { title: string; sub: string; icon: string; onPress: () => void; bg?: string; wide?: boolean }) {
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, minHeight: 76 }}>
      <Icon name={icon} size={28} color="#fff" />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15.5, color: '#fff' }}>{title}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>{sub}</Text>
      </View>
    </View>
  );
  return (
    <Pressable onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.12)' }} style={{ flexBasis: wide ? '100%' : '48%', flexGrow: 1, borderRadius: R.l, overflow: 'hidden', backgroundColor: bg }}>
      {wide ? <LinearGradient colors={['#26315C', '#3D1F2A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>{inner}</LinearGradient> : inner}
    </Pressable>
  );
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
  return (
    <Shell>
      <H1 style={{ marginTop: 6 }}>Allenamento di oggi</H1>
      <Small style={{ marginBottom: 14 }}>Registra cosa fai: foto dell'attrezzo o nome e peso.</Small>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        {stats.map(([v, l]) => (
          <View key={l} style={{ flex: 1, backgroundColor: C.surface, borderRadius: R.l, padding: 14 }}>
            <Text style={{ fontFamily: F.display, fontSize: 30, color: C.ink }}>{v}</Text>
            <Small>{l}</Small>
          </View>
        ))}
      </View>
      <WaterCard />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
        <Action title="Foto attrezzo" sub="Lo riconosce l'IA" icon="camera" bg={C.blue} onPress={() => setMode({ kind: 'new', photo: true })} />
        <Action title="Inserisci a mano" sub="Nome e peso" icon="plus" bg={C.surface2} onPress={() => setMode({ kind: 'new' })} />
        <Action wide title="Non ho voglia di pensare" sub="Genera il piano di oggi e avvia il timer guidato" icon="spark" onPress={() => navigation.navigate('Piano', { autogen: Date.now() })} />
      </View>
      <View style={{ gap: 10 }}>
        {L.length ? [...L].reverse().map((e) => {
          const p = entryRowProps(e, k, logs, custom);
          return <ExerciseRow key={e.id} {...p} onPress={() => setMode({ kind: 'edit', day: k, entryId: e.id })} />;
        }) : <Empty text={"Nessun esercizio ancora oggi.\nScatta una foto all'attrezzo o inseriscilo a mano."} />}
      </View>
      <ExerciseSheet mode={mode} onClose={() => setMode(null)} />
    </Shell>
  );
}
