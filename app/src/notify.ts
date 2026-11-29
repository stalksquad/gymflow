// Promemoria settimanali per andare in palestra.
import * as N from 'expo-notifications';
import { Platform } from 'react-native';
import { useStore } from './store';
import { GG_LUN, pick } from './util';

const NN: any = N;
const BODY = [
  'È ora di allenarsi! Apri GymFlow: il piano di oggi è pronto in un attimo.',
  'Oggi tocca alla palestra. Anche una seduta breve conta!',
  'Borraccia, asciugamano e via: oggi si va in palestra.',
  'Il te di domani ringrazia quello che oggi va in palestra.',
];

export function initNotifications() {
  try {
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false } as any),
    });
  } catch {}
}

export async function scheduleReminders(): Promise<string> {
  const { remDays, remTime } = useStore.getState().settings;
  try { await N.cancelAllScheduledNotificationsAsync(); } catch {}
  if (!remDays.length) return 'Promemoria disattivati.';
  const perm = await N.requestPermissionsAsync();
  if (!perm.granted) throw new Error('permesso notifiche negato: attivalo in Impostazioni Android → App → GymFlow 2 → Notifiche');
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync('promemoria', { name: 'Promemoria palestra', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 200, 120, 200], lightColor: '#3D6BFF' });
  }
  const [hh, mm] = remTime.split(':').map(Number);
  const WEEKLY = NN.SchedulableTriggerInputTypes?.WEEKLY ?? 'weekly';
  for (const d of remDays) {
    // expo: 1 = domenica … 7 = sabato; nell'app 0 = lunedì … 6 = domenica
    const weekday = d === 6 ? 1 : d + 2;
    await N.scheduleNotificationAsync({
      content: { title: 'GymFlow', body: pick(BODY) },
      trigger: { type: WEEKLY, weekday, hour: hh, minute: mm, channelId: 'promemoria' } as any,
    });
  }
  return `Promemoria attivo: ${[...remDays].sort().map((d) => GG_LUN[d]).join(', ')} alle ${remTime}.`;
}
