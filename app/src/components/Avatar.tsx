import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useStore } from '../store';
import { C, F } from '../theme';

export function initials(name: string, user: string) {
  const n = (name || user || '?').trim().split(/\s+/);
  return ((n[0] || '?')[0] + (n[1] ? n[1][0] : '')).toUpperCase();
}

/** Foto profilo rotonda: la foto riempie tutto il cerchio. */
export function Avatar({ size = 44, onPress, ring = true }: { size?: number; onPress?: () => void; ring?: boolean }) {
  const p = useStore((s) => s.profile);
  const inner = p.photo ? (
    <Image source={{ uri: p.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <LinearGradient colors={[C.accent, '#B8320A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.displayHeavy, fontSize: size * 0.4, color: '#fff' }}>{initials(p.name, p.user)}</Text>
    </LinearGradient>
  );
  const body = <View style={{ borderRadius: size / 2, borderWidth: ring ? 2.5 : 0, borderColor: C.accent, overflow: 'hidden', width: size + (ring ? 5 : 0), height: size + (ring ? 5 : 0), alignItems: 'center', justifyContent: 'center' }}>{inner}</View>;
  return onPress ? <Pressable accessibilityLabel="Il mio profilo" onPress={onPress} hitSlop={6}>{body}</Pressable> : body;
}
