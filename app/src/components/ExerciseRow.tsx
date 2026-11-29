import React, { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { groupColor, groupName } from '../catalog';
import { C, F, R } from '../theme';
import { Exercise } from '../types';
import { MachineIcon } from './Icons';

export function Badge({ text, tone = 'green' }: { text: string; tone?: 'green' | 'yellow' | 'red' | 'blue' }) {
  const m = { green: [C.greenSoft, C.green], yellow: [C.yellowSoft, C.yellow], red: [C.redSoft, C.red], blue: [C.blueSoft, '#9DB4FF'] }[tone];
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

/** Riga esercizio: icona dell'attrezzo nel disco colorato, nome, dettagli, valore grande a destra. */
export function ExerciseRow({ x, title, meta, value, unit, photo, onPress, right }: {
  x: Exercise; title: string; meta: ReactNode; value: string; unit: string; photo?: string; onPress?: () => void; right?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: R.l, padding: 12, opacity: pressed ? 0.9 : 1 })}>
      <ExIcon x={x} photo={photo} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15.5, color: C.ink }} numberOfLines={2}>{title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, alignItems: 'center' }}>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>{groupName(x.g)}</Text>
          {meta}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: F.display, fontSize: 28, color: C.ink, lineHeight: 30 }}>{value}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 12, color: C.mute }}>{unit}</Text>
      </View>
      {right}
    </Pressable>
  );
}
export const Meta = ({ children }: { children: ReactNode }) => <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>· {children}</Text>;
