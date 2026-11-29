import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput,
  TextInputProps, TextStyle, ToastAndroid, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, onTheme, R, S } from '../theme';
import { Icon } from './Icons';

export const toast = (m: string) => { try { ToastAndroid.show(m, ToastAndroid.SHORT); } catch {} };

type TP = { children?: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };
export const H1 = ({ children, style }: TP) => <Text style={[st.h1, style]}>{children}</Text>;
export const H2 = ({ children, style }: TP) => <Text style={[st.h2, style]}>{children}</Text>;
export const Body = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[st.body, style]}>{children}</Text>;
export const Small = ({ children, style, numberOfLines }: TP) => <Text numberOfLines={numberOfLines} style={[st.small, style]}>{children}</Text>;
export const Label = ({ children, style }: TP) => <Text style={[st.label, style]}>{children}</Text>;
export const Num = ({ children, style }: TP) => <Text style={[st.num, style]}>{children}</Text>;

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) return <Pressable onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.06)' }} style={({ pressed }) => [st.card, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>;
  return <View style={[st.card, style]}>{children}</View>;
}

type BtnKind = 'primary' | 'secondary' | 'danger' | 'ghost' | 'yellow';
export function Btn({ title, onPress, kind = 'secondary', icon, disabled, style, small, busy }: {
  title: string; onPress?: () => void; kind?: BtnKind; icon?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean; busy?: boolean;
}) {
  const bg = { primary: C.accent, secondary: C.surface2, danger: C.red, ghost: 'transparent', yellow: C.accent }[kind];
  const fg = kind === 'yellow' ? '#111' : kind === 'ghost' ? C.mute : '#fff';
  return (
    <Pressable
      onPress={disabled || busy ? undefined : onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.12)', borderless: false }}
      style={({ pressed }) => [st.btn, small && { minHeight: 42, paddingHorizontal: 14 }, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }, style]}
    >
      {icon ? <Icon name={busy ? 'refresh' : icon} size={19} color={fg} /> : null}
      <Text style={[st.btnT, { color: fg }, small && { fontSize: 14 }]}>{busy ? 'Attendi…' : title}</Text>
    </Pressable>
  );
}

export function IconBtn({ name, onPress, color = C.ink, bg = C.surface, size = 44, label }: { name: string; onPress?: () => void; color?: string; bg?: string; size?: number; label?: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} android_ripple={{ color: 'rgba(255,255,255,0.12)', borderless: true }}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 }]}>
      <Icon name={name} size={size * 0.48} color={color} />
    </Pressable>
  );
}

export function Chip({ title, on, onPress, color, left }: { title: string; on?: boolean; onPress?: () => void; color?: string; left?: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && { backgroundColor: color || C.accent, borderColor: color || C.accent }]}>
      {left}
      <Text style={[st.chipT, on && { color: color === C.yellow ? '#111' : '#fff' }]}>{title}</Text>
    </Pressable>
  );
}
export const Chips = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[st.chips, style]}>{children}</View>;

export function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={st.step}>
      <Small style={{ textAlign: 'center' }}>{label}</Small>
      <Num style={{ fontSize: 30, textAlign: 'center', marginVertical: 2 }}>{value}</Num>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Pressable onPress={onMinus} style={st.pm}><Text style={st.pmT}>−</Text></Pressable>
        <Pressable onPress={onPlus} style={st.pm}><Text style={st.pmT}>+</Text></Pressable>
      </View>
    </View>
  );
}

export const Field = React.forwardRef<any, TextInputProps & { label?: string }>(({ label, style, ...p }, ref) => (
  <View style={{ marginTop: S.m }}>
    {label ? <Label>{label}</Label> : null}
    <TextInput ref={ref} placeholderTextColor={C.faint} selectionColor={C.accent} {...p} style={[st.input, style]} />
  </View>
));

export function Toggle({ title, sub, value, onPress }: { title: string; sub?: string; value: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.toggle}>
      <View style={{ flex: 1 }}>
        <Body style={{ fontFamily: F.medium }}>{title}</Body>
        {sub ? <Small>{sub}</Small> : null}
      </View>
      <View style={[st.sw, value && { backgroundColor: C.accent }]}><View style={[st.knob, value && { transform: [{ translateX: 18 }] }]} /></View>
    </Pressable>
  );
}

export function Empty({ icon = 'dumbbell', text }: { icon?: string; text: string }) {
  return (
    <View style={st.empty}>
      <Icon name={icon} size={40} color={C.faint} />
      <Body style={{ color: C.mute, textAlign: 'center', marginTop: 8 }}>{text}</Body>
    </View>
  );
}

/** Foglio che sale dal basso, con il contenuto scorrevole. */
export function Sheet({ visible, onClose, title, children, footer }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode; footer?: ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Pressable style={st.scrim} onPress={onClose} />
        <View style={[st.sheet, { paddingBottom: ins.bottom + S.l }]}>
          <View style={st.grab} />
          {title ? <H2 style={{ marginBottom: S.s }}>{title}</H2> : null}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 560 }}>{children}</ScrollView>
          {footer ? <View style={{ marginTop: S.m }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const Row = ({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;

const build = () => StyleSheet.create({
  h1: { fontFamily: F.displayHeavy, fontSize: 36, lineHeight: 38, color: C.ink, textTransform: 'uppercase', letterSpacing: 0.3 },
  h2: { fontFamily: F.displayHeavy, fontSize: 24, lineHeight: 28, color: C.ink, textTransform: 'uppercase', letterSpacing: 0.3 },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.mute },
  label: { fontFamily: F.medium, fontSize: 13, color: C.mute, marginBottom: 6, marginTop: 4 },
  num: { fontFamily: F.display, fontSize: 28, color: C.ink },
  card: { backgroundColor: C.surface, borderRadius: R.l, padding: S.l },
  btn: { minHeight: 52, borderRadius: R.m, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' },
  btnT: { fontFamily: F.semibold, fontSize: 15.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: R.pill, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.surface2 },
  chipT: { fontFamily: F.medium, fontSize: 14, color: C.ink },
  step: { flex: 1, backgroundColor: C.bg, borderRadius: R.m, padding: 8, borderWidth: 1, borderColor: C.line },
  pm: { flex: 1, height: 40, borderRadius: 10, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  pmT: { fontFamily: F.bold, fontSize: 20, color: C.ink },
  input: { height: 52, borderRadius: R.m, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.bg, paddingHorizontal: 14, color: C.ink, fontFamily: F.body, fontSize: 16 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface2, borderRadius: R.m, padding: 14, marginTop: 8 },
  sw: { width: 44, height: 26, borderRadius: 13, backgroundColor: C.surface3, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  empty: { alignItems: 'center', padding: 28, borderRadius: R.l, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { marginTop: 'auto', backgroundColor: C.mode === 'light' ? C.bg : C.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: S.l + 2, paddingTop: 10 },
  grab: { width: 42, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: 12 },
});
export let st = build();
onTheme(() => { st = build(); });
