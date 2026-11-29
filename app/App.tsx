import { BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './src/components/Icons';
import { initNotifications } from './src/notify';
import Diet from './src/screens/Diet';
import History from './src/screens/History';
import Lock from './src/screens/Lock';
import Plan from './src/screens/Plan';
import Profile from './src/screens/Profile';
import Session from './src/screens/Session';
import Settings from './src/screens/Settings';
import Today from './src/screens/Today';
import { useStore } from './src/store';
import { applyTheme, C, F, Mode } from './src/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
initNotifications();

const TAB_ICONS: Record<string, string> = { Oggi: 'dumbbell', Piano: 'spark', Dieta: 'apple', Storico: 'calendar' };

function Tabs() {
  const ins = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.ink,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarInactiveTintColor: C.mute,
        tabBarLabelStyle: { fontFamily: F.semibold, fontSize: 12 },
        tabBarStyle: { backgroundColor: C.tab, borderTopColor: C.line, elevation: 0, height: 62 + ins.bottom, paddingTop: 6, paddingBottom: ins.bottom + 6 },
        tabBarIcon: ({ focused }) => <Icon name={TAB_ICONS[route.name]} size={24} color={focused ? C.ink : C.faint} stroke={focused ? 2.4 : 2} />,
      })}
    >
      <Tab.Screen name="Oggi" component={Today} />
      <Tab.Screen name="Piano" component={Plan} options={{ title: 'Piano IA' }} />
      <Tab.Screen name="Dieta" component={Diet} />
      <Tab.Screen name="Storico" component={History} />
    </Tab.Navigator>
  );
}

function Root() {
  const profile = useStore((s) => s.profile);
  const [unlocked, setUnlocked] = useState(false);
  const [goProfile, setGoProfile] = useState(false);

  // blocco: profilo da creare, PIN da impostare, uscita o PIN a ogni apertura
  let lockMode: 'user' | 'pin1' | 'login' | null = null;
  if (!profile.user) lockMode = 'user';
  else if (!profile.hash || profile.kind !== 'pin') lockMode = 'pin1';
  else if (profile.out || (profile.lock && !unlocked)) lockMode = 'login';

  if (lockMode) return <Lock key={lockMode} initial={lockMode} onDone={(isNew) => { setUnlocked(true); setGoProfile(isNew); }} />;

  return (
    <NavigationContainer key={C.mode} theme={{ ...(C.mode === 'dark' ? DarkTheme : DefaultTheme), colors: { ...(C.mode === 'dark' ? DarkTheme : DefaultTheme).colors, background: C.bg, card: C.bg, primary: C.accent, text: C.ink, border: C.line } }}>
      <Stack.Navigator initialRouteName={goProfile ? 'Profile' : 'Tabs'} screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="Settings" component={Settings} />
        <Stack.Screen name="Session" component={Session} options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fonts] = useFonts({ BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  const pref = useStore((s) => s.settings.theme);
  const sys = useColorScheme();
  const mode: Mode = pref === 'system' ? (sys === 'dark' ? 'dark' : 'light') : pref === 'dark' ? 'dark' : 'light';
  if (C.mode !== mode) applyTheme(mode);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {fonts && hydrated ? <Root /> : <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>}
    </SafeAreaProvider>
  );
}
