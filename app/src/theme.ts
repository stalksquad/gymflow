// Grafica "Pista": titoli condensati, un colore forte (arancio), fondo bianco o nero a scelta.
export type Mode = 'light' | 'dark';

const BASE = {
  accent: '#FF5A1F',
  accentSoft: 'rgba(255,90,31,0.14)',
  onAccent: '#FFFFFF',
  blue: '#3D6BFF',
  blueSoft: 'rgba(61,107,255,0.14)',
  red: '#E8412F',
  redSoft: 'rgba(232,65,47,0.13)',
  yellow: '#F2B705',
  yellowSoft: 'rgba(242,183,5,0.16)',
  green: '#1FA971',
  greenSoft: 'rgba(31,169,113,0.14)',
  water: '#4FB2FF',
  hero: '#111317', // riquadro "piano di oggi" e timer
  heroInk: '#FFFFFF',
  heroMute: '#C9CED8',
};
const PALETTES: Record<Mode, Record<string, string>> = {
  light: { bg: '#F4F5F7', surface: '#FFFFFF', surface2: '#EEF0F3', surface3: '#E1E4EA', line: '#E3E6EB', ink: '#111317', mute: '#5B6270', faint: '#9AA1AD', tab: '#FFFFFF', hero: '#111317', heroLine: 'rgba(255,255,255,0.12)' },
  dark: { bg: '#0B0C0E', surface: '#16181C', surface2: '#1F2228', surface3: '#2A2E36', line: '#262A31', ink: '#F2F4F7', mute: '#9AA3B2', faint: '#5D6676', tab: '#111316', hero: '#1B1E24', heroLine: 'rgba(255,255,255,0.10)' },
};

export const C: Record<string, string> & { mode: Mode } = { ...BASE, ...PALETTES.light, mode: 'light' } as any;

const listeners: (() => void)[] = [];
export const onTheme = (fn: () => void) => { listeners.push(fn); };
export function applyTheme(mode: Mode) {
  Object.assign(C, BASE, PALETTES[mode], { mode });
  listeners.forEach((f) => f());
}

export const F = {
  display: 'BarlowCondensed_700Bold',
  displayHeavy: 'BarlowCondensed_800ExtraBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { s: 10, m: 14, l: 18, xl: 24, pill: 999 };
export const S = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };
