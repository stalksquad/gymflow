import { useNavigation } from '@react-navigation/native';
import React, { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { IconBtn } from '../components/ui';
import { useStore } from '../store';
import { C, F } from '../theme';
import { longDate } from '../util';

/** Intestazione "Pista": data, saluto grande in maiuscolo, foto profilo e impostazioni. */
export default function Shell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const ins = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const name = useStore((s) => (s.profile.name || s.profile.user || '').split(' ')[0]);
  const date = longDate();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 14, paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>{date.charAt(0).toUpperCase() + date.slice(1)}</Text>
          <Text style={{ fontFamily: F.displayHeavy, fontSize: 32, color: C.ink, lineHeight: 34, textTransform: 'uppercase', letterSpacing: 0.4 }} numberOfLines={1}>{name ? `Ciao, ${name}` : 'GymFlow'}</Text>
        </View>
        <IconBtn name="settings" label="Impostazioni" onPress={() => nav.navigate('Settings')} bg={C.surface} />
        <Avatar size={42} onPress={() => nav.navigate('Profile')} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {footer}
    </View>
  );
}
