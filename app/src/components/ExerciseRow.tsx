import React, { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { groupColor, groupName } from '../catalog';
import { C, F, R } from '../theme';
import { Exercise } from '../types';
import { MachineIcon } from './Icons';

export function Badge({ text, tone = 'green' }: { text: string; tone?: 'green' | 'yellow' | 'red' | 'blue' }) {
  const m = { green: [C.greenSoft, C.mode === 'light' ? '#13784F' : C.green], yellow: [C.yellowSoft, C.mode === 'light' ? '#8A6200' : C.yellow], red: [C.redSoft, C.red], blue: [C.blueSoft, C.blue] }[tone];
  return <View style={{ backgroundColor: m[0], borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}><Text style={{ color: m[1], fontFamily: F.semibold, fontSize: 12 }}>{text}</Text></View>;
}

export function ExIcon({ x, size = 52, photo }: { x: Exercise; size?: number; photo?: string }) {
  const c = groupColor(x.g);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.surface2, borderWidth: 3, borderColor: c, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {photo ? <Image source={{ uri: photo }} style={{ width: size, height: size }} /> : <MachineIcon id={x.i} size={size * 0.5} color={c} />}
    </View>
  );
}

/** Riga esercizio "Pista": striscia colorata del gruppo, simbolo dell'attrezzo, nome, dettagli e valore grande. */
export function ExerciseRow({ x, title, meta, value, unit, photo, onPress, right }: {
  x: Exercise; title: string; meta: ReactNode; value: string; unit: string; photo?: string; onPress?: () => void; right?: ReactNode;
}) {
  const c = groupColor(x.g);
  return (
    <Pressable onPress={onPress} android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: R.l, padding: 12, paddingLeft: 10, opacity: pressed ? 0.9 : 1 })}>
      <View style={{ width: 5, alignSelf: 'stretch', borderRadius: 3, backgroundColor: c }} />
      {photo ? <Image source={{ uri: photo }} style={{ width: 44, height: 44, borderRadius: 12 }} />
        : <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}><MachineIcon id={x.i} size={24} color={C.ink} /></View>}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15.5, color: C.ink }} numberOfLines={2}>{title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 3, alignItems: 'center' }}>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>{groupName(x.g)}</Text>
          {meta}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: F.displayHeavy, fontSize: 28, color: C.ink, lineHeight: 30 }}>{value}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 12, color: C.mute }}>{unit}</Text>
      </View>
      {right}
    </Pressable>
  );
}
export const Meta = ({ children }: { children: ReactNode }) => <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>· {children}</Text>;
