// Accesso: creazione profilo (nome utente + PIN) e sblocco con PIN o impronta.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Icon, Logo } from '../components/Icons';
import { Btn, Field, Small } from '../components/ui';
import { buzz } from '../media';
import { bioAvailable, bioUnlock, newSalt, pinHash } from '../security';
import { useStore } from '../store';
import { C, F } from '../theme';

type Mode = 'user' | 'pin1' | 'pin2' | 'login';

export default function Lock({ onDone, initial }: { onDone: (isNew: boolean) => void; initial: Mode }) {
  const ins = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const [mode, setMode] = useState<Mode>(initial);
  const [user, setUser] = useState(profile.user);
  const [buf, setBuf] = useState('');
  const [first, setFirst] = useState('');
  const [err, setErr] = useState('');
  const [bio, setBio] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (mode !== 'login') return;
    (async () => {
      const ok = profile.bio && (await bioAvailable());
      setBio(!!ok);
      if (ok && (await bioUnlock())) { setProfile({ out: false }); onDone(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const fail = (m: string) => {
    setErr(m); buzz('error'); setBuf('');
    Animated.sequence([10, -10, 8, -8, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 60, useNativeDriver: true }))).start();
  };

  async function complete(v: string) {
    if (mode === 'pin1') { setFirst(v); setBuf(''); setMode('pin2'); return; }
    if (mode === 'pin2') {
      if (v !== first) { setMode('pin1'); setFirst(''); fail('I due PIN non coincidono, riprova.'); return; }
      const isNew = !profile.hash;
      const salt = newSalt();
      setProfile({ salt, hash: await pinHash(v, salt), kind: 'pin', out: false });
      onDone(isNew); return;
    }
    if (mode === 'login') {
      if ((await pinHash(v, profile.salt)) !== profile.hash) { fail('PIN errato'); return; }
      setProfile({ out: false }); onDone(false);
    }
  }

  const press = (k: string) => {
    if (k === 'del') { setBuf((b) => b.slice(0, -1)); return; }
    if (k === 'back') { if (mode === 'pin2') setMode('pin1'); else if (mode === 'pin1' && !profile.hash) setMode('user'); setBuf(''); return; }
    if (k === 'bio') { bioUnlock().then((ok) => { if (ok) { setProfile({ out: false }); onDone(false); } }); return; }
    if (buf.length >= 4) return;
    buzz('light'); setErr('');
    const nb = buf + k;
    setBuf(nb);
    if (nb.length === 4) setTimeout(() => complete(nb), 120);
  };

  const nm = (profile.name || profile.user || '').split(' ')[0];
  const title = { user: 'Benvenuto in GymFlow', pin1: 'Scegli il tuo PIN', pin2: 'Conferma il PIN', login: `Ciao${nm ? ' ' + nm : ''}!` }[mode];
  const sub = {
    user: 'Crea il tuo profilo: lo fai una volta sola.',
    pin1: profile.hash ? 'Scegli un nuovo PIN di 4 cifre.' : '4 cifre che userai per sbloccare l\'app.',
    pin2: 'Inseriscilo di nuovo.',
    login: bio ? 'Usa l\'impronta o inserisci il PIN.' : 'Inserisci il PIN per entrare.',
  }[mode];
  const leftKey = mode === 'login' ? (bio ? 'bio' : '') : mode === 'pin2' || (mode === 'pin1' && !profile.hash) ? 'back' : '';

  return (
    <View style={{ flex: 1, backgroundColor: '#12193A', paddingTop: ins.top + 40, paddingBottom: ins.bottom + 20, paddingHorizontal: 24 }}>
      <View style={{ alignItems: 'center' }}>
        {mode === 'login' && profile.user ? <Avatar size={96} /> : <Logo size={88} />}
        <Text style={{ fontFamily: F.displayHeavy, fontSize: 38, color: C.ink, marginTop: 16, textAlign: 'center' }}>{title}</Text>
        <Small style={{ textAlign: 'center' }}>{sub}</Small>
      </View>
      {mode === 'user' ? (
        <View style={{ marginTop: 18 }}>
          <Field label="Nome utente" value={user} onChangeText={setUser} placeholder="Es. marco" autoCapitalize="none" autoCorrect={false} />
          <Text style={{ color: C.red, fontFamily: F.body, minHeight: 22, marginTop: 8 }}>{err}</Text>
          <Btn title="Continua" kind="primary" onPress={() => {
            const u = user.trim();
            if (u.length < 2) { setErr('Scegli un nome utente di almeno 2 caratteri.'); return; }
            setProfile({ user: u, name: profile.name || u.charAt(0).toUpperCase() + u.slice(1) });
            setErr(''); setMode('pin1');
          }} />
        </View>
      ) : (
        <>
          <Animated.View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 28, transform: [{ translateX: shake }] }}>
            {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: i < buf.length ? C.yellow : C.mute, backgroundColor: i < buf.length ? C.yellow : 'transparent' }} />)}
          </Animated.View>
          <Text style={{ color: C.red, fontFamily: F.body, minHeight: 22, marginTop: 10, textAlign: 'center' }}>{err}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18, marginTop: 10, width: 3 * 78 + 2 * 26, alignSelf: 'center', columnGap: 26 }}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', leftKey, '0', 'del'].map((k, i) => (
              <Pressable key={i} disabled={!k} onPress={() => press(k)} accessibilityLabel={k === 'del' ? 'Cancella' : k === 'bio' ? 'Impronta' : k === 'back' ? 'Indietro' : k}
                style={({ pressed }) => ({ width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: /^[0-9]$/.test(k) ? (pressed ? C.blue : 'rgba(255,255,255,0.07)') : 'transparent' })}>
                {k === 'del' ? <Icon name="backspace" size={28} color={C.ink} /> : k === 'bio' ? <Icon name="fingerprint" size={32} color={C.yellow} /> : k === 'back' ? <Icon name="left" size={28} color={C.ink} /> : <Text style={{ fontFamily: F.semibold, fontSize: 30, color: C.ink }}>{k}</Text>}
              </Pressable>
            ))}
          </View>
          {mode === 'login' ? (
            <Pressable onPress={() => Alert.alert('PIN dimenticato?', 'Puoi scegliere un PIN nuovo. I tuoi allenamenti, la dieta e il profilo restano dove sono.', [{ text: 'Annulla', style: 'cancel' }, { text: 'Nuovo PIN', onPress: () => { setProfile({ hash: '' }); setMode('pin1'); setErr(''); setBuf(''); } }])} style={{ alignSelf: 'center', marginTop: 18, padding: 8 }}>
              <Text style={{ color: C.mute, fontFamily: F.semibold }}>PIN dimenticato?</Text>
            </Pressable>
          ) : null}
        </>
      )}
      <Small style={{ textAlign: 'center', marginTop: 'auto', fontSize: 12.5 }}>I dati restano solo su questo telefono. Il PIN protegge l'app da occhi curiosi: non è un account online.</Small>
    </View>
  );
}
