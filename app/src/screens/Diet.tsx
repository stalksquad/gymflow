import React, { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Icon } from '../components/Icons';
import { Btn, Empty, Field, H1, Row, Small, toast } from '../components/ui';
import { useStore } from '../store';
import { C, F, R } from '../theme';
import { GG_LUN, uid } from '../util';
import Shell from './Shell';

export default function Diet() {
  const diet = useStore((s) => s.diet);
  const setDiet = useStore((s) => s.setDiet);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(todayIdx);
  const meals = diet.days[day] || [];

  const update = (fn: (days: typeof diet.days) => void) => {
    const days = diet.days.map((d) => d.map((m) => ({ ...m, items: m.items.map((i) => ({ ...i })) })));
    fn(days);
    setDiet({ ...diet, days });
  };
  const count = (i: number) => diet.days[i].reduce((a, m) => a + m.items.filter((f) => f.t.trim()).length, 0);

  return (
    <Shell>
      <H1 style={{ marginTop: 6 }}>Dieta</H1>
      <Small style={{ marginBottom: 12 }}>Il tuo piano alimentare della settimana. Tutto resta salvato sul telefono.</Small>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {GG_LUN.map((g, i) => (
          <Pressable key={g} onPress={() => setDay(i)} style={{ flex: 1, backgroundColor: i === day ? C.accent : C.surface, borderRadius: R.m, paddingVertical: 10, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.display, fontSize: 17, color: i === todayIdx && i !== day ? C.accent : C.ink }}>{g}</Text>
            <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: count(i) ? C.red : 'transparent' }} />
          </Pressable>
        ))}
      </View>
      {meals.length ? meals.map((m, mi) => (
        <View key={m.id} style={{ backgroundColor: C.surface, borderRadius: R.l, padding: 12, marginBottom: 10 }}>
          <Row>
            <TextInput value={m.n} placeholder="Nome del pasto" placeholderTextColor={C.faint} onChangeText={(t) => update((d) => { d[day][mi].n = t; })}
              style={{ flex: 1, fontFamily: F.display, fontSize: 22, color: C.ink, paddingVertical: 4 }} />
            <Pressable accessibilityLabel="Elimina pasto" onPress={() => {
              const del = () => update((d) => { d[day].splice(mi, 1); });
              if (m.items.some((f) => f.t.trim())) Alert.alert(`Eliminare "${m.n || 'pasto'}"?`, `Spariscono anche gli alimenti scritti dentro, solo per ${GG_LUN[day]}.`, [{ text: 'Annulla', style: 'cancel' }, { text: 'Elimina', style: 'destructive', onPress: del }]);
              else del();
            }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.red} stroke={2.6} /></Pressable>
          </Row>
          {m.items.map((f, fi) => (
            <Row key={fi} gap={6} style={{ marginTop: 6 }}>
              <TextInput value={f.t} placeholder="Alimento" placeholderTextColor={C.faint} onChangeText={(t) => update((d) => { d[day][mi].items[fi].t = t; })}
                style={{ flex: 1, height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.bg, paddingHorizontal: 10, color: C.ink, fontFamily: F.body, fontSize: 15 }} />
              <TextInput value={f.q} placeholder="Quantità" placeholderTextColor={C.faint} onChangeText={(t) => update((d) => { d[day][mi].items[fi].q = t; })}
                style={{ width: 96, height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.bg, paddingHorizontal: 10, color: C.ink, fontFamily: F.body, fontSize: 15 }} />
              <Pressable accessibilityLabel="Elimina alimento" onPress={() => update((d) => { d[day][mi].items.splice(fi, 1); })} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={16} color={C.red} stroke={2.6} /></Pressable>
            </Row>
          ))}
          <Pressable onPress={() => update((d) => { d[day][mi].items.push({ t: '', q: '' }); })} style={{ paddingVertical: 10 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.mute }}>+ Aggiungi alimento</Text>
          </Pressable>
        </View>
      )) : <Empty icon="apple" text={`Nessun pasto per ${GG_LUN[day]}. Premi "Aggiungi pasto".`} />}
      <Row style={{ marginTop: 4 }}>
        <Btn title="Aggiungi pasto" icon="plus" style={{ flex: 1 }} onPress={() => update((d) => { d[day].push({ id: uid(), n: '', items: [{ t: '', q: '' }] }); })} />
        <Btn title="Copia su tutti" style={{ flex: 1 }} onPress={() => Alert.alert(`Copiare ${GG_LUN[day]} su tutti i giorni?`, `Gli altri 6 giorni vengono sostituiti con i pasti di ${GG_LUN[day]}.`, [
          { text: 'Annulla', style: 'cancel' },
          { text: 'Copia', onPress: () => { update((d) => { const src = JSON.stringify(d[day]); for (let i = 0; i < 7; i++) if (i !== day) d[i] = JSON.parse(src).map((m: any) => ({ ...m, id: uid() })); }); toast('Copiato su tutta la settimana'); } },
        ])} />
      </Row>
      <Field label="Note generali (obiettivi, acqua, integratori, indicazioni del nutrizionista…)" value={diet.note} multiline
        onChangeText={(t) => setDiet({ ...diet, note: t })} style={{ height: 110, paddingTop: 12, textAlignVertical: 'top' }} placeholder="Scrivi qui le tue note" />
    </Shell>
  );
}
