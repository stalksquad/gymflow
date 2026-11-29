import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { aiName, aiOn, aiPlan } from '../ai';
import { localPlan, replacement, simplePlan, strengthCount } from '../coach';
import ExerciseSheet, { SheetMode } from '../components/ExerciseSheet';
import { Badge, ExerciseRow, Meta } from '../components/ExerciseRow';
import { Icon } from '../components/Icons';
import { Body, Btn, Card, Empty, H1, Row, Small, toast } from '../components/ui';
import { exInfo, useStore } from '../store';
import { C } from '../theme';
import { Plan as TPlan } from '../types';
import { fmtKg, fmtT, today } from '../util';
import Shell from './Shell';

export default function Plan({ navigation, route }: any) {
  const plan = useStore((s) => s.plan);
  const custom = useStore((s) => s.custom);
  const settings = useStore((s) => s.settings);
  const setPlan = useStore((s) => s.setPlan);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<SheetMode | null>(null);

  async function generate() {
    if (busy) return;
    setBusy(true);
    try {
      let banned = plan && plan.date === today() ? plan.banned || [] : [];
      let p: TPlan | null = null;
      let aiErr = '';
      if (aiOn()) { try { p = await aiPlan(banned); } catch (e: any) { aiErr = `${aiName()} non ha risposto (${e.message}): ho usato il coach integrato. `; } }
      if (!p) p = localPlan(banned);
      if (strengthCount(p) < 3 && banned.length) { banned = []; p = localPlan([]); toast('Ho riattivato gli attrezzi segnati come occupati'); }
      if (strengthCount(p) < 3) p = simplePlan();
      if (aiErr) p.note = aiErr + p.note;
      setPlan(p);
    } catch (e: any) {
      setPlan(simplePlan());
      toast('Errore: ' + (e?.message || e));
    } finally { setBusy(false); }
  }

  useEffect(() => {
    const t = route?.params?.autogen;
    if (t && (!plan || plan.date !== today())) generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.autogen]);

  function busyMachine(i: number) {
    if (!plan) return;
    const it = plan.items[i];
    const banned = [...new Set([...(plan.banned || []), it.exId])];
    const rep = replacement(it, new Set(banned), new Set(plan.items.map((p) => p.exId)));
    const items = [...plan.items];
    if (rep) { items[i] = rep; toast(`${exInfo(it.exId, it.name, custom).n} occupato: al suo posto ${rep.name}`); }
    else { items.splice(i, 1); toast('Nessuna alternativa libera: esercizio rimosso'); }
    setPlan({ ...plan, items, banned });
  }

  const items = plan?.items || [];
  const tot = items.reduce((a, it) => a + (exInfo(it.exId, it.name, custom).c ? it.reps * 60 : it.sets * (it.reps * settings.tempo + it.rest)), 0) + Math.max(0, items.length - 1) * settings.chg;
  const nBanned = plan && plan.date === today() ? (plan.banned || []).length : 0;

  return (
    <Shell footer={
      <Row style={{ padding: 16, paddingTop: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Btn title={plan ? 'Rigenera' : 'Genera'} icon="refresh" onPress={generate} busy={busy} style={{ flex: 1 }} />
        <Btn title="Inizia" icon="play" kind="primary" disabled={!items.length || busy} onPress={() => navigation.navigate('Session')} style={{ flex: 1 }} />
      </Row>
    }>
      <H1 style={{ marginTop: 6 }}>{plan?.title || 'Piano del giorno'}</H1>
      <Small style={{ marginBottom: 14 }}>
        {plan ? `${plan.date !== today() ? 'Piano di un altro giorno · ' : ''}${items.length} esercizi · circa ${Math.round(tot / 60)} minuti · ${plan.by === 'ai' ? 'creato da ' + (plan.ai || 'IA') : 'coach integrato'}` : 'Premi Genera: il coach guarda cosa hai fatto e propone la seduta di oggi.'}
      </Small>
      {busy ? (
        <Card style={{ alignItems: 'center', padding: 28 }}><ActivityIndicator color={C.yellow} size="large" /><Body style={{ marginTop: 10, color: C.mute }}>Preparo la scheda di oggi…</Body></Card>
      ) : (
        <View style={{ gap: 10 }}>
          {items.length ? items.map((p, i) => {
            const x = exInfo(p.exId, p.name, custom);
            const meta = x.c
              ? <><Meta>{p.reps} minuti</Meta><Meta>riscaldamento</Meta></>
              : <><Meta>{p.sets} × {p.reps}{x.id === 'plank' ? ' s' : ''}</Meta><Meta>pausa {fmtT(p.rest)}</Meta>{p.inc ? <Badge text={`+${fmtKg(p.inc)} kg`} /> : null}{p.isNew ? <Badge tone="yellow" text="nuovo: verifica peso" /> : null}</>;
            return (
              <ExerciseRow key={p.exId + i} x={x} title={p.name || x.n} meta={meta} value={p.weight ? fmtKg(p.weight) : '—'} unit={x.c ? x.u || 'livello' : 'kg'}
                onPress={() => setMode({ kind: 'plan', index: i })}
                right={<Pressable accessibilityLabel="Attrezzo occupato" onPress={() => busyMachine(i)} hitSlop={8} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.red} stroke={2.8} /></Pressable>} />
            );
          }) : <Empty icon="spark" text={plan ? 'Hai tolto tutti gli esercizi. Premi Genera per una nuova scheda.' : 'Ancora nessun piano.'} />}
        </View>
      )}
      {plan?.note && !busy ? <Card style={{ marginTop: 12 }}><Small>{plan.note}</Small></Card> : null}
      {nBanned && !busy ? (
        <Card style={{ marginTop: 10 }}>
          <Small>{nBanned} attrezz{nBanned > 1 ? 'i segnati come occupati' : 'o segnato come occupato'} oggi.</Small>
          <Btn title="Rendili di nuovo disponibili" small style={{ marginTop: 8 }} onPress={() => plan && setPlan({ ...plan, banned: [] })} />
        </Card>
      ) : null}
      <Small style={{ marginTop: 12, textAlign: 'center' }}>Tocca un esercizio per cambiare peso o ripetizioni. La X lo sostituisce se l'attrezzo è occupato.</Small>
      <ExerciseSheet mode={mode} onClose={() => setMode(null)} />
    </Shell>
  );
}
