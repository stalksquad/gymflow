import * as IM from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icons';
import { Btn, Card, Chip, Chips, Field, H1, IconBtn, Label, Row, Small, Toggle, toast } from '../components/ui';
import { GOALS, LEVELS } from '../catalog';
import { bioAvailable, newSalt, pinHash } from '../security';
import { useStore } from '../store';
import { C, F, R } from '../theme';
import { Goal, Level } from '../types';
import { fmtKg, parseNum, shortDay, today } from '../util';

const IMA: any = IM;

export default function Profile({ navigation }: any) {
  const ins = useSafeAreaInsets();
  const p = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const [w, setW] = useState('');
  const [hasBio, setHasBio] = useState(false);
  const [pinBox, setPinBox] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  useEffect(() => { bioAvailable().then(setHasBio); }, []);

  const age = (() => { if (!p.birth) return 0; const b = new Date(p.birth), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a > 0 && a < 120 ? a : 0; })();
  const lastW = p.weights.length ? p.weights[p.weights.length - 1].kg : 0;

  async function changePhoto(camera: boolean) {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { toast('Permesso negato'); return; }
    const opts: any = { allowsEditing: true, aspect: [1, 1], quality: 0.8 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets?.length) return;
    try {
      const m = await IMA.manipulateAsync(r.assets[0].uri, [{ resize: { width: 320, height: 320 } }], { compress: 0.82, format: IMA.SaveFormat?.JPEG ?? 'jpeg', base64: true });
      setProfile({ photo: 'data:image/jpeg;base64,' + m.base64 });
      toast('Foto aggiornata');
    } catch { toast('Non riesco ad aprire questa immagine'); }
  }

  const W = p.weights.slice(-12);
  const h = p.height / 100;
  const bmi = h > 1 && lastW ? lastW / (h * h) : 0;
  const bmiCat = bmi < 18.5 ? 'sottopeso' : bmi < 25 ? 'normopeso' : bmi < 30 ? 'sovrappeso' : 'obesità';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBtn name="left" label="Indietro" onPress={() => navigation.goBack()} />
        <H1 style={{ fontSize: 28 }}>Il mio profilo</H1>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: ins.bottom + 30 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 6 }}>
          <Pressable onPress={() => Alert.alert('Foto profilo', 'Da dove la prendo?', [{ text: 'Annulla', style: 'cancel' }, { text: 'Fotocamera', onPress: () => changePhoto(true) }, { text: 'Galleria', onPress: () => changePhoto(false) }])}>
            <Avatar size={112} />
            <View style={{ position: 'absolute', right: 0, bottom: 0, width: 38, height: 38, borderRadius: 19, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.bg }}>
              <Icon name="camera" size={20} color="#111" />
            </View>
          </Pressable>
          <Text style={{ fontFamily: F.display, fontSize: 26, color: C.ink, marginTop: 12 }}>{p.name || p.user}</Text>
          <Small>@{p.user}{age ? ` · ${age} anni` : ''}</Small>
          {p.photo ? <Pressable onPress={() => setProfile({ photo: '' })} style={{ padding: 6 }}><Text style={{ color: C.mute, fontFamily: F.semibold, fontSize: 13 }}>Rimuovi foto</Text></Pressable> : null}
        </View>

        <Field label="Nome" value={p.name} onChangeText={(t) => setProfile({ name: t.slice(0, 40) })} placeholder="Come ti chiami?" />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Nascita (AAAA-MM-GG)" value={p.birth} onChangeText={(t) => setProfile({ birth: t.replace(/[^0-9-]/g, '').slice(0, 10) })} placeholder="1995-03-12" keyboardType="numbers-and-punctuation" /></View>
          <View style={{ flex: 1 }}><Field label="Altezza (cm)" value={p.height ? String(p.height) : ''} onChangeText={(t) => { const v = parseInt(t, 10); setProfile({ height: v >= 50 && v <= 240 ? v : 0 }); }} placeholder="175" keyboardType="number-pad" /></View>
        </Row>
        <Label style={{ marginTop: 14 }}>Sesso</Label>
        <Chips>
          {([['M', 'Uomo'], ['F', 'Donna'], ['', 'Preferisco non dirlo']] as const).map(([k, l]) => <Chip key={l} title={l} on={p.sex === k} onPress={() => setProfile({ sex: k })} />)}
        </Chips>

        <Label style={{ marginTop: 14 }}>Peso (kg)</Label>
        <Row>
          <View style={{ flex: 1, marginTop: -12 }}><Field value={w} onChangeText={setW} placeholder={lastW ? `Ultimo: ${fmtKg(lastW)} kg` : 'Es. 74,5'} keyboardType="decimal-pad" /></View>
          <Btn title="Registra" kind="primary" onPress={() => {
            const v = parseNum(w);
            if (v == null || v < 30 || v > 300) { toast('Scrivi un peso valido in kg'); return; }
            const k = today();
            setProfile({ weights: [...p.weights.filter((x) => x.d !== k), { d: k, kg: Math.round(v * 10) / 10 }].sort((a, b) => (a.d < b.d ? -1 : 1)) });
            setW(''); toast('Peso registrato');
          }} />
        </Row>
        {W.length >= 2 ? (() => {
          const mn = Math.min(...W.map((x) => x.kg)), mx = Math.max(...W.map((x) => x.kg)), rg = Math.max(1, mx - mn);
          const pts = W.map((x, i) => `${(i / (W.length - 1)) * 300},${60 - ((x.kg - mn) / rg) * 48}`).join(' ');
          const d = W[W.length - 1].kg - W[0].kg;
          return (
            <Card style={{ marginTop: 10 }}>
              <Svg width="100%" height={70} viewBox="0 -4 300 74" preserveAspectRatio="none"><Polyline points={pts} fill="none" stroke={C.accent} strokeWidth={2.5} strokeLinejoin="round" /></Svg>
              <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <Small>{shortDay(W[0].d)}: {fmtKg(W[0].kg)} kg</Small><Small>{d > 0 ? '+' : ''}{fmtKg(d)} kg</Small><Small>{shortDay(W[W.length - 1].d)}: {fmtKg(W[W.length - 1].kg)} kg</Small>
              </Row>
            </Card>
          );
        })() : W.length ? <Small style={{ marginTop: 8 }}>Registrato il {shortDay(W[0].d)}: {fmtKg(W[0].kg)} kg. Aggiornalo ogni tanto per vedere l'andamento.</Small> : null}

        {bmi ? (
          <Card style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View><Small>BMI</Small><Text style={{ fontFamily: F.displayHeavy, fontSize: 34, color: C.ink }}>{fmtKg(Math.round(bmi * 10) / 10)}</Text></View>
            <View style={{ flex: 1 }}>
              <View style={{ height: 8, borderRadius: 8, flexDirection: 'row', overflow: 'hidden' }}>
                <View style={{ flex: 18, backgroundColor: C.water }} /><View style={{ flex: 32, backgroundColor: C.green }} /><View style={{ flex: 25, backgroundColor: C.accent }} /><View style={{ flex: 25, backgroundColor: C.red }} />
              </View>
              <View style={{ position: 'absolute', top: -5, left: `${Math.max(0, Math.min(100, ((bmi - 15) / 20) * 100))}%`, width: 4, height: 18, borderRadius: 3, backgroundColor: C.ink }} />
              <Small style={{ marginTop: 8 }}>Fascia: {bmiCat}. È solo un indicatore generico: non distingue muscoli e grasso.</Small>
            </View>
          </Card>
        ) : null}

        <Label style={{ marginTop: 16 }}>Obiettivo</Label>
        <Chips>{(Object.keys(GOALS) as Goal[]).map((k) => <Chip key={k} title={GOALS[k]} on={p.goal === k} onPress={() => setProfile({ goal: k })} />)}</Chips>
        <Small style={{ marginTop: 6 }}>Il coach adatta ripetizioni e pause: forza = poche rep e pause lunghe, dimagrire/tonificare = più rep e pause brevi.</Small>
        <Label style={{ marginTop: 14 }}>Livello</Label>
        <Chips>{(Object.keys(LEVELS) as Level[]).map((k) => <Chip key={k} title={LEVELS[k]} on={p.level === k} onPress={() => setProfile({ level: k })} />)}</Chips>

        <Label style={{ marginTop: 18 }}>Sicurezza</Label>
        {hasBio ? <Toggle title="Sblocco con impronta" sub="Al posto del PIN, quando l'app lo chiede" value={p.bio} onPress={() => setProfile({ bio: !p.bio })} /> : null}
        <Toggle title="Chiedi il PIN a ogni apertura" value={p.lock} onPress={() => setProfile({ lock: !p.lock })} />
        <Row style={{ marginTop: 10 }}>
          <Btn title="Cambia PIN" style={{ flex: 1 }} onPress={() => { setPinBox(!pinBox); setOldPin(''); setNewPin(''); setPinErr(''); }} />
          <Btn title="Esci" kind="danger" style={{ flex: 1 }} onPress={() => Alert.alert('Uscire dal profilo?', 'Per rientrare ti servirà il PIN. I dati restano sul telefono.', [{ text: 'Annulla', style: 'cancel' }, { text: 'Esci', style: 'destructive', onPress: () => setProfile({ out: true }) }])} />
        </Row>
        {pinBox ? (
          <View style={{ backgroundColor: C.surface, borderRadius: R.l, padding: 14, marginTop: 10 }}>
            <Field label="PIN attuale" value={oldPin} onChangeText={setOldPin} keyboardType="number-pad" secureTextEntry maxLength={4} />
            <Field label="Nuovo PIN (4 cifre)" value={newPin} onChangeText={setNewPin} keyboardType="number-pad" secureTextEntry maxLength={4} />
            <Text style={{ color: C.red, fontFamily: F.body, minHeight: 20, marginVertical: 6 }}>{pinErr}</Text>
            <Btn title="Salva nuovo PIN" kind="primary" onPress={async () => {
              if ((await pinHash(oldPin, p.salt)) !== p.hash) { setPinErr('Il PIN attuale non è corretto.'); return; }
              if (!/^[0-9]{4}$/.test(newPin)) { setPinErr('Il nuovo PIN deve essere di 4 cifre.'); return; }
              const salt = newSalt();
              setProfile({ salt, hash: await pinHash(newPin, salt), kind: 'pin' });
              setPinBox(false); toast('PIN cambiato');
            }} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
