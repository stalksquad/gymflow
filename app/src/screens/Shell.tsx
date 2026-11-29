import { useNavigation } from '@react-navigation/native';
import React, { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Logo } from '../components/Icons';
import { IconBtn } from '../components/ui';
import { C, F } from '../theme';
import { longDate } from '../util';

/** Struttura comune delle schede: intestazione con logo, data, profilo e impostazioni. */
export default function Shell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const ins = useSafeAreaInsets();
  const nav = useNavigation<any>();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 10, paddingHorizontal: 18, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg }}>
        <Logo size={38} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.displayHeavy, fontSize: 26, color: C.ink, lineHeight: 28 }}>GymFlow</Text>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute }}>{longDate()}</Text>
        </View>
        <Avatar size={40} onPress={() => nav.navigate('Profile')} />
        <IconBtn name="settings" label="Impostazioni" onPress={() => nav.navigate('Settings')} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {footer}
    </View>
  );
}
