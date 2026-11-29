// Acqua di oggi: 7 borracce da 500 ml. L'acqua resta orizzontale e ondeggia seguendo il telefono.
import { useIsFocused } from '@react-navigation/native';
import { Accelerometer } from 'expo-sensors';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { buzz } from '../media';
import { useStore } from '../store';
import { C, F } from '../theme';
import { fmtKg, today } from '../util';
import { Card, Small, toast } from './ui';

const N = 7, ML = 500, TOP = 40, BOT = 133;
const BOTTLE = 'M24 13h12v8c0 3 3 5 7 8 5 4 7 8 7 14v79c0 7-4 11-11 11H21c-7 0-11-4-11-11V43c0-6 2-10 7-14 4-3 7-5 7-8z';

export default function WaterCard() {
  const k = today();
  const n = useStore((s) => Math.max(0, Math.min(N, s.water[k] || 0)));
  const setWater = useStore((s) => s.setWater);
  const invert = useStore((s) => s.settings.tiltInvert);
  const focused = useIsFocused();
  const phys = useRef({ ang: 0, vel: 0, target: 0, amp: 0, t: 0, lv: Array(N).fill(-1) as number[], last: 0 });
  const [, setFrame] = useState(0);

  // sensore: angolo della gravità nel piano dello schermo
  useEffect(() => {
    if (!focused) return;
    let sub: any;
    try {
      Accelerometer.setUpdateInterval(50);
      sub = Accelerometer.addListener(({ x, y }) => {
        const h = Math.hypot(x, y);
        let a = Math.atan2(-x, -y) * (invert ? -1 : 1);
        a = Math.max(-1.05, Math.min(1.05, a));
        phys.current.target = a * Math.min(1, h / 0.6);
      });
    } catch {}
    return () => { try { sub?.remove(); } catch {} };
  }, [focused, invert]);

  // animazione
  useEffect(() => {
    if (!focused) return;
    let raf = 0;
    const loop = (ts: number) => {
      const P = phys.current;
      const dt = Math.min(0.05, P.last ? (ts - P.last) / 1000 : 0.016);
      P.last = ts; P.t += dt;
      const acc = (P.target - P.ang) * 38 - P.vel * 5.5;
      P.vel += acc * dt; P.ang += P.vel * dt;
      P.amp = Math.min(1.4, P.amp * Math.exp(-dt * 1.6) + Math.abs(acc) * 0.0009);
      const cur = useStore.getState().water[today()] || 0;
      for (let i = 0; i < N; i++) {
        const goal = i < cur ? 1 : 0;
        if (P.lv[i] < 0) P.lv[i] = goal;
        P.lv[i] += (goal - P.lv[i]) * Math.min(1, dt * 3.2);
      }
      setFrame((f) => (f + 1) % 1000000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [focused]);

  const P = phys.current;
  const tn = Math.tan(Math.max(-1.1, Math.min(1.1, P.ang)));
  const surface = (i: number) => {
    const Ly = BOT - P.lv[i] * (BOT - TOP);
    let d = '';
    for (let x = -4; x <= 64; x += 4) {
      const y = Ly + tn * (x - 30) + P.amp * 3.2 * Math.sin(x * 0.22 + P.t * 7.5 + i * 0.9) + 0.9 * Math.sin(x * 0.13 - P.t * 2.1 + i * 1.7);
      d += (x === -4 ? 'M' : 'L') + x + ' ' + y.toFixed(1);
    }
    return d;
  };

  const tap = (i: number) => {
    const nn = i < n ? i : i + 1;
    setWater(k, nn);
    P.amp = Math.min(1.4, P.amp + 0.9);
    P.vel += (Math.random() - 0.5) * 2;
    buzz(nn > n ? 'medium' : 'light');
    if (nn === N && n < N) toast('Obiettivo acqua raggiunto: 3,5 litri!');
  };

  return (
    <Card style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <Small>Acqua di oggi</Small>
          <Text style={{ color: C.ink }}>
            <Text style={{ fontFamily: F.displayHeavy, fontSize: 30 }}>{fmtKg((n * ML) / 1000)} L</Text>
            <Text style={{ fontFamily: F.body, fontSize: 14, color: C.mute }}>  di 3,5 L</Text>
          </Text>
        </View>
        <View style={{ backgroundColor: C.blueSoft, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 }}>
          <Text style={{ color: C.mode === 'light' ? '#1E4FD6' : '#8EB4FF', fontFamily: F.semibold, fontSize: 13 }}>{Math.round((n / N) * 100)}%</Text>
        </View>
      </View>
      <View style={{ height: 8, backgroundColor: C.surface2, borderRadius: 9, marginVertical: 12, overflow: 'hidden' }}>
        <View style={{ height: 8, width: `${(n / N) * 100}%`, backgroundColor: C.water, borderRadius: 9 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[...Array(N)].map((_, i) => {
          const on = i < n;
          return (
            <Pressable key={i} style={{ flex: 1, alignItems: 'center' }} onPress={() => tap(i)} accessibilityLabel={`Borraccia ${i + 1} da 500 ml`}>
              <Svg width="100%" height={86} viewBox="0 0 60 150" preserveAspectRatio="xMidYMid meet">
                <Defs>
                  <ClipPath id={`wc${i}`}><Path d={BOTTLE} /></ClipPath>
                  <LinearGradient id={`wg${i}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#B5F0FF" stopOpacity={0.95} />
                    <Stop offset="0.25" stopColor="#6FD6FF" stopOpacity={0.9} />
                    <Stop offset="1" stopColor="#2F8CFF" stopOpacity={0.95} />
                  </LinearGradient>
                </Defs>
                <Rect x={21} y={2} width={18} height={10} rx={3} fill={on ? C.accent : C.surface3} />
                <Path d={BOTTLE} fill={C.surface2} />
                {P.lv[i] > 0.01 ? (
                  <>
                    <Path d={surface(i) + 'L64 160L-4 160Z'} fill={`url(#wg${i})`} clipPath={`url(#wc${i})`} />
                    <Path d={surface(i)} fill="none" stroke="#E9FBFF" strokeOpacity={0.7} strokeWidth={1.6} clipPath={`url(#wc${i})`} />
                  </>
                ) : null}
                <Path d={BOTTLE} fill="none" stroke={on ? C.ink : C.faint} strokeWidth={2} />
                <Path d="M16 52v62" stroke="#fff" strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />
              </Svg>
              <Text style={{ fontSize: 10.5, color: C.mute, fontFamily: F.body, marginTop: 2 }}>{(i + 1) * ML >= 1000 ? fmtKg(((i + 1) * ML) / 1000) + ' L' : (i + 1) * ML + ' ml'}</Text>
            </Pressable>
          );
        })}
      </View>
      <Small style={{ textAlign: 'center', marginTop: 8, fontSize: 12.5 }}>Tocca una borraccia quando la finisci (ritocca per toglierla). Inclina il telefono e guarda l'acqua.</Small>
    </Card>
  );
}
