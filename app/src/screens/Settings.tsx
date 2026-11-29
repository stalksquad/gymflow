import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { aiName, askAI, geminiModels } from '../ai';
import { GROUPS, groupColor } from '../catalog';
import { ExIcon } from '../components/ExerciseRow';
import { Icon, MachineIcon } from '../components/Icons';
import { Btn, Card, Chip, Chips, Field, H1, H2, IconBtn, Label, Row, Sheet, Small, Stepper, Toggle, toast } from '../components/ui';
import { italianVoices, say } from '../media';
import { scheduleReminders } from '../notify';
import { clearVoiceCache, playFile, TRAINER_VOICES, voiceFile } from '../voiceAI';
import { catalog, useStore } from '../store';
import { C, F, R } from '../theme';
import { GroupId, IconId } from '../types';
import { fmtKg, GG_LUN, parseNum } from '../util';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ marginTop: 22 }}><H2 style={{ fontSize: 22, marginBottom: 6 }}>{title}</H2>{children}</View>
);
const MAC_ICONS: IconId[] = ['treadmill', 'bike', 'elliptical', 'rower', 'stairs', 'machine', 'cable', 'legpress', 'bench', 'barbell', 'dumbbell', 'pullup', 'mat', 'custom'];

export default function Settings({ navigation }: any) {
  const ins = useSafeAreaInsets();
  const s = useStore((x) => x.settings);
  const set = useStore((x) => x.setSettings);
  const custom = useStore((x) => x.custom);
  const addCustom = useStore((x) => x.addCustom);
  const removeCustom = useStore((x) => x.removeCustom);
  const [aiStat, setAiStat] = useState<{ ok: boolean | null; t: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);
  const [remStat, setRemStat] = useState<{ ok: boolean; t: string } | null>(null);
  const [macOpen, setMacOpen] = useState(false);
  const [mac, setMac] = useState<{ n: string; g: GroupId; i: IconId; base: string }>({ n: '', g: 'cardio', i: 'treadmill', base: '6' });
  const [imp, setImp] = useState<string | null>(null);
  const [vBusy, setVBusy] = useState(false);
  const [vStat, setVStat] = useState('');

  useEffect(() => { if (s.voice) italianVoices().then(setVoices); }, [s.voice]);

  async function testAI() {
    setTesting(true);
    setAiStat({ ok: null, t: 'Mi collego a ' + aiName() + '…' });
    try {
      if (s.provider === 'gemini') { const m = s.gModel || (await geminiModels())[0]; setAiStat({ ok: null, t: 'Modello: ' + m + '. Invio una domanda di prova…' }); }
      await askAI('Rispondi solo con questo JSON: {"ok":true}');
      const st = useStore.getState().settings;
      setAiStat({ ok: true, t: `✓ ${aiName()} funziona${st.provider === 'gemini' ? ' · modello ' + st.gModel : ''}. Ora foto e piani usano l'IA.` });
    } catch (e: any) { setAiStat({ ok: false, t: `✗ ${aiName()} non risponde: ${e.message}` }); }
    finally { setTesting(false); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBtn name="left" label="Indietro" onPress={() => navigation.goBack()} />
        <H1 style={{ fontSize: 28 }}>Impostazioni</H1>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: ins.bottom + 30 }} keyboardShouldPersistTaps="handled">
        <Section title="Aspetto">
          <Small>Sfondo dell'app: bianco, nero, oppure come il tema del telefono.</Small>
          <Chips style={{ marginTop: 10 }}>
            {([['light', 'Sfondo bianco'], ['dark', 'Sfondo nero'], ['system', 'Come il telefono']] as const).map(([k, l]) => <Chip key={k} title={l} on={s.theme === k} onPress={() => set({ theme: k })} />)}
          </Chips>
        </Section>

        <Section title="Intelligenza artificiale">
          <Small>Senza IA l'app usa il coach integrato, che funziona anche offline. Con Claude o Gemini riconosce l'attrezzo dalla foto e crea piani più su misura. La chiave resta solo sul telefono.</Small>
          <Chips style={{ marginTop: 10 }}>
            {([['none', 'Solo coach integrato'], ['claude', 'Claude'], ['gemini', 'Gemini']] as const).map(([k, l]) => <Chip key={k} title={l} on={s.provider === k} onPress={() => { set({ provider: k }); setAiStat(null); }} />)}
          </Chips>
          {s.provider === 'claude' ? (
            <>
              <Field label="Chiave API Anthropic" value={s.apiKey} onChangeText={(t) => set({ apiKey: t.trim() })} placeholder="sk-ant-…" secureTextEntry autoCapitalize="none" />
              <Label style={{ marginTop: 12 }}>Modello</Label>
              <Chips>{([['claude-sonnet-5-5', 'Sonnet 5.5 (consigliato)'], ['claude-haiku-5-5', 'Haiku 5.5 (più veloce)']] as const).map(([k, l]) => <Chip key={k} title={l} on={s.model === k} onPress={() => set({ model: k })} />)}</Chips>
            </>
          ) : null}
          {s.provider === 'gemini' ? (
            <>
              <Field label="Chiave API Gemini (da aistudio.google.com)" value={s.gKey} onChangeText={(t) => set({ gKey: t.trim(), gModel: '' })} placeholder="AQ… o AIza…" secureTextEntry autoCapitalize="none" />
              <Field label="Modello Gemini" value={s.gModel} onChangeText={(t) => set({ gModel: t.trim().replace(/^models\//, '') })} placeholder="Vuoto = scelgo io il più recente" autoCapitalize="none" />
            </>
          ) : null}
          {s.provider !== 'none' ? <Btn title="Prova la connessione" onPress={testAI} busy={testing} style={{ marginTop: 12 }} /> : null}
          {aiStat ? (
            <Card style={{ marginTop: 10, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              {aiStat.ok === null ? <ActivityIndicator color={C.accent} /> : null}
              <Small style={{ flex: 1, color: aiStat.ok === null ? C.mute : aiStat.ok ? C.green : C.red }}>{aiStat.t}</Small>
            </Card>
          ) : null}
        </Section>

        <Section title="Voce del coach">
          <Toggle title="Il coach parla durante il timer" sub="Annuncia esercizi, serie e pause e ti incita a spingere" value={s.voice} onPress={() => { set({ voice: !s.voice }); if (!s.voice) setTimeout(() => say('Ciao! Sono il tuo coach. Oggi si spinge!', true), 200); }} />
          {s.voice ? (
            <>
              <Label style={{ marginTop: 12 }}>Tipo di voce</Label>
              <Chips>
                <Chip title="Voce del telefono" on={s.vEngine === 'android'} onPress={() => set({ vEngine: 'android' })} />
                <Chip title="Personal trainer (Gemini)" on={s.vEngine === 'gemini'} onPress={() => set({ vEngine: 'gemini' })} />
              </Chips>
              {s.vEngine === 'gemini' ? (
                <>
                  {!s.gKey ? <Small style={{ marginTop: 8, color: C.red }}>Serve la chiave Gemini: inseriscila qui sopra in Intelligenza artificiale (scegli Gemini). Senza chiave il coach usa la voce del telefono.</Small> : null}
                  <Label style={{ marginTop: 12 }}>Personal trainer</Label>
                  <Chips>{TRAINER_VOICES.map((v) => <Chip key={v.id} title={v.label} on={s.vAi === v.id} onPress={() => set({ vAi: v.id })} />)}</Chips>
                  <Label style={{ marginTop: 12 }}>Grinta</Label>
                  <Chips>{([['normale', 'Motivante'], ['alta', 'Carica'], ['sergente', 'Sergente']] as const).map(([k, l]) => <Chip key={k} title={l} on={s.grinta === k} onPress={() => set({ grinta: k })} />)}</Chips>
                  <Btn title="Ascolta il personal trainer" icon="music" kind="primary" busy={vBusy} style={{ marginTop: 12 }} onPress={async () => {
                    setVBusy(true); setVStat('Genero la voce…');
                    try {
                      const uri = await voiceFile(s.grinta === 'sergente' ? 'Forza! Ultima serie! Spingi, spingi, non mollare adesso!' : s.grinta === 'alta' ? 'Dai che ci siamo! Ultima serie, spingi con tutto quello che hai!' : 'Ottimo lavoro. Ultima serie, spingi con calma e controllo.');
                      playFile(uri); setVStat('');
                    } catch (e: any) { setVStat('Non riesco a generare la voce: ' + e.message); }
                    finally { setVBusy(false); }
                  }} />
                  {vStat ? <Small style={{ marginTop: 8 }}>{vStat}</Small> : null}
                  <Small style={{ marginTop: 8 }}>Le frasi vengono create da Gemini e salvate sul telefono: la prima volta servono internet e qualche secondo, poi sono immediate anche offline. Se una frase non è pronta in tempo, parla la voce del telefono.</Small>
                  <Btn title="Cancella le frasi salvate" small kind="ghost" onPress={() => { clearVoiceCache(); toast('Frasi cancellate: verranno rigenerate'); }} style={{ marginTop: 4, alignSelf: 'flex-start' }} />
                </>
              ) : (
                <>
                  <Label style={{ marginTop: 12 }}>Voce</Label>
                  <Chips>
                    <Chip title="Automatica" on={!s.vName} onPress={() => set({ vName: '' })} />
                    {voices.map((v) => <Chip key={v.id} title={v.label} on={s.vName === v.id} onPress={() => { set({ vName: v.id }); setTimeout(() => say('Ecco come suono. Andiamo!', true), 100); }} />)}
                  </Chips>
                  <Btn title="Prova la voce" icon="music" style={{ marginTop: 12 }} onPress={() => say('Forza, ultima serie! Spingi con le gambe e tieni il core attivo.', true)} />
                  <Small style={{ marginTop: 8 }}>Per una voce più naturale: Impostazioni Android → Sintesi vocale → motore Google → installa la voce italiana di qualità alta.</Small>
                </>
              )}
              <Label style={{ marginTop: 12 }}>Velocità (voce del telefono)</Label>
              <Chips>{([[0.9, 'Calma'], [1, 'Normale'], [1.12, 'Grintosa']] as const).map(([v, l]) => <Chip key={l} title={l} on={s.vRate === v} onPress={() => set({ vRate: v })} />)}</Chips>
            </>
          ) : null}
        </Section>

        <Section title="Promemoria palestra">
          <Small>Scegli i giorni e l'ora: ricevi una notifica anche ad app chiusa.</Small>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            {GG_LUN.map((g, i) => {
              const on = s.remDays.includes(i);
              return (
                <Pressable key={g} onPress={() => set({ remDays: on ? s.remDays.filter((d) => d !== i) : [...s.remDays, i] })} style={{ flex: 1, backgroundColor: on ? C.accent : C.surface, borderRadius: R.m, paddingVertical: 12, alignItems: 'center' }}>
                  <Text style={{ fontFamily: F.display, fontSize: 17, color: C.ink }}>{g}</Text>
                </Pressable>
              );
            })}
          </View>
          <Row style={{ marginTop: 10 }}>
            <Stepper label="Ora" value={s.remTime.slice(0, 2)} onMinus={() => set({ remTime: String((parseInt(s.remTime, 10) + 23) % 24).padStart(2, '0') + s.remTime.slice(2) })} onPlus={() => set({ remTime: String((parseInt(s.remTime, 10) + 1) % 24).padStart(2, '0') + s.remTime.slice(2) })} />
            <Stepper label="Minuti" value={s.remTime.slice(3)} onMinus={() => set({ remTime: s.remTime.slice(0, 3) + String((parseInt(s.remTime.slice(3), 10) + 45) % 60).padStart(2, '0') })} onPlus={() => set({ remTime: s.remTime.slice(0, 3) + String((parseInt(s.remTime.slice(3), 10) + 15) % 60).padStart(2, '0') })} />
          </Row>
          <Btn title="Salva promemoria" kind="primary" style={{ marginTop: 10 }} onPress={async () => {
            try { setRemStat({ ok: true, t: await scheduleReminders() }); } catch (e: any) { setRemStat({ ok: false, t: 'Non riesco: ' + e.message }); }
          }} />
          {remStat ? <Small style={{ marginTop: 8, color: remStat.ok ? C.green : C.red }}>{remStat.t}</Small> : null}
        </Section>

        <Section title="Allenamento">
          <Row>
            <Stepper label="Pausa serie (s)" value={String(s.rest)} onMinus={() => set({ rest: Math.max(30, s.rest - 15) })} onPlus={() => set({ rest: Math.min(240, s.rest + 15) })} />
            <Stepper label="Cambio attrezzo (s)" value={String(s.chg)} onMinus={() => { if (s.chg <= 180) toast('Minimo 3 minuti per cambiare attrezzo'); set({ chg: Math.max(180, s.chg - 30) }); }} onPlus={() => set({ chg: Math.min(420, s.chg + 30) })} />
            <Stepper label="Secondi per rep" value={String(s.tempo)} onMinus={() => set({ tempo: Math.max(2, s.tempo - 1) })} onPlus={() => set({ tempo: Math.min(6, s.tempo + 1) })} />
          </Row>
          <Toggle title="Riscaldamento cardio all'inizio del piano" value={s.warmup} onPress={() => set({ warmup: !s.warmup })} />
          <Toggle title="Inverti l'inclinazione dell'acqua" sub="Se le borracce si inclinano al contrario rispetto al telefono" value={s.tiltInvert} onPress={() => set({ tiltInvert: !s.tiltInvert })} />
        </Section>

        <Section title="I miei attrezzi">
          <Small>Aggiungi le macchine della tua palestra: entrano nell'elenco, nei piani e nel riconoscimento da foto. Tapis roulant, cyclette, ellittica, vogatore e stair climber ci sono già.</Small>
          <View style={{ gap: 8, marginTop: 10 }}>
            {catalog(custom).filter((x) => custom.some((c) => c.id === x.id)).map((x) => (
              <Card key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
                <ExIcon x={x} size={44} />
                <View style={{ flex: 1 }}><Text style={{ fontFamily: F.semibold, color: C.ink }}>{x.n}</Text><Small>{GROUPS[x.g][0]} · parte da {fmtKg(x.base)} {x.c ? x.u : 'kg'}</Small></View>
                <Pressable onPress={() => { removeCustom(x.id); toast('Attrezzo eliminato (lo storico resta)'); }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.red} stroke={2.6} /></Pressable>
              </Card>
            ))}
          </View>
          <Btn title="Aggiungi attrezzo" icon="plus" style={{ marginTop: 10 }} onPress={() => { setMac({ n: '', g: 'cardio', i: 'treadmill', base: '6' }); setMacOpen(true); }} />
        </Section>

        <Section title="Backup e altri telefoni">
          <Small>Copia i dati negli appunti e incollali nell'altra app (anche dalla vecchia GymFlow: Impostazioni → Copia backup).</Small>
          <Row style={{ marginTop: 10 }}>
            <Btn title="Copia backup" icon="copy" style={{ flex: 1 }} onPress={async () => {
              const st = useStore.getState();
              await Clipboard.setStringAsync(JSON.stringify({ logs: st.logs, diet: st.diet, custom: st.custom, water: st.water, profile: { ...st.profile, hash: '', salt: '' } }));
              toast('Backup copiato negli appunti');
            }} />
            <Btn title="Incolla backup" style={{ flex: 1 }} onPress={async () => setImp(await Clipboard.getStringAsync())} />
          </Row>
        </Section>
        <Small style={{ textAlign: 'center', marginTop: 26 }}>GymFlow 2 · React Native</Small>
      </ScrollView>

      <Sheet visible={macOpen} onClose={() => setMacOpen(false)} title="Nuovo attrezzo" footer={
        <Row><Btn title="Annulla" style={{ flex: 1 }} onPress={() => setMacOpen(false)} />
          <Btn title="Aggiungi" kind="primary" style={{ flex: 1 }} onPress={() => {
            const n = mac.n.trim();
            if (!n) { toast("Scrivi il nome dell'attrezzo"); return; }
            const c = mac.g === 'cardio';
            addCustom({ id: 'c_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30), n: n.slice(0, 40), g: mac.g, i: mac.i, base: parseNum(mac.base) || 0, step: c ? 0.5 : mac.g === 'gambe' ? 5 : 2.5, rep: 10, rest: c ? 0 : 90, c, u: c ? (/tapis|treadmill|corsa/i.test(n) ? 'km/h' : 'livello') : '' });
            toast(n + ' aggiunto'); setMacOpen(false);
          }} /></Row>
      }>
        <Field label="Nome" value={mac.n} onChangeText={(t) => setMac({ ...mac, n: t })} placeholder="Es. Hip thrust machine, Pressa 45°…" />
        <Label style={{ marginTop: 12 }}>Che cosa allena?</Label>
        <Chips>{(Object.keys(GROUPS) as GroupId[]).map((g) => <Chip key={g} title={GROUPS[g][0]} color={GROUPS[g][1]} on={mac.g === g} onPress={() => setMac({ ...mac, g, i: g === 'cardio' ? 'treadmill' : mac.i === 'treadmill' ? 'machine' : mac.i, base: g === 'cardio' ? '6' : mac.g === 'cardio' ? '20' : mac.base })} />)}</Chips>
        <Label style={{ marginTop: 12 }}>Simbolo</Label>
        <Chips>{MAC_ICONS.map((i) => <Chip key={i} title="" on={mac.i === i} onPress={() => setMac({ ...mac, i })} left={<MachineIcon id={i} size={22} color={mac.i === i ? '#fff' : groupColor(mac.g)} />} />)}</Chips>
        <Field label={mac.g === 'cardio' ? 'Velocità (km/h) o livello di partenza' : 'Peso di partenza (kg)'} value={mac.base} onChangeText={(t) => setMac({ ...mac, base: t })} keyboardType="decimal-pad" />
      </Sheet>

      <Sheet visible={imp != null} onClose={() => setImp(null)} title="Incolla backup" footer={
        <Row><Btn title="Annulla" style={{ flex: 1 }} onPress={() => setImp(null)} />
          <Btn title="Importa" kind="primary" style={{ flex: 1 }} onPress={() => {
            try { useStore.getState().importBackup(JSON.parse(imp || '')); toast('Backup importato'); setImp(null); }
            catch { Alert.alert('Backup non valido', 'Il testo incollato non sembra un backup di GymFlow. Copialo di nuovo e riprova.'); }
          }} /></Row>
      }>
        <Small>Testo dagli appunti ({(imp || '').length} caratteri). Gli allenamenti si aggiungono a quelli che hai; dieta e profilo vengono sostituiti.</Small>
        <Field value={imp || ''} onChangeText={setImp} multiline style={{ height: 120, paddingTop: 10, textAlignVertical: 'top', fontSize: 12 }} />
      </Sheet>
    </View>
  );
}
