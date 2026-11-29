import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { BASE } from './catalog';
import { Entry, Exercise, Meal, Plan, Profile, Settings } from './types';
import { today, uid } from './util';

export const DEFAULT_MEALS = ['Colazione', 'Spuntino', 'Pranzo', 'Merenda', 'Cena'];
const emptyWeek = (): Meal[][] => [...Array(7)].map(() => DEFAULT_MEALS.map((n) => ({ id: uid(), n, items: [] })));

export const DEFAULT_SETTINGS: Settings = {
  provider: 'none', apiKey: '', model: 'claude-sonnet-5-5', gKey: '', gModel: '',
  rest: 90, chg: 180, tempo: 3, warmup: true, voice: true, vRate: 1, vName: '',
  remDays: [], remTime: '18:00', tiltInvert: false, theme: 'light', vEngine: 'coach', vPackV: 1,
};
export const DEFAULT_PROFILE: Profile = {
  user: '', salt: '', hash: '', kind: '', lock: false, bio: false, out: false, name: '', sex: '', birth: '',
  height: 0, weights: [], goal: 'salute', level: 'medio', photo: '',
};

export interface State {
  logs: Record<string, Entry[]>;
  plan: Plan | null;
  custom: Exercise[];
  settings: Settings;
  water: Record<string, number>;
  diet: { days: Meal[][]; note: string };
  profile: Profile;
  // azioni
  saveEntry: (day: string, e: Entry) => void;
  deleteEntry: (day: string, id: string) => void;
  appendSet: (day: string, sid: string, base: Omit<Entry, 'sets' | 'id' | 'ts'>, set: Entry['sets'][number]) => void;
  setLastFeedback: (day: string, sid: string, f: 'e' | 'o' | 'h') => void;
  setPlan: (p: Plan | null) => void;
  setSettings: (s: Partial<Settings>) => void;
  setWater: (day: string, n: number) => void;
  setDiet: (d: State['diet']) => void;
  setProfile: (p: Partial<Profile>) => void;
  addCustom: (x: Exercise) => void;
  removeCustom: (id: string) => void;
  importBackup: (o: any) => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      logs: {},
      plan: null,
      custom: [],
      settings: DEFAULT_SETTINGS,
      water: {},
      diet: { days: emptyWeek(), note: '' },
      profile: DEFAULT_PROFILE,

      saveEntry: (day, e) => set((s) => {
        const L = [...(s.logs[day] || [])];
        const i = L.findIndex((x) => x.id === e.id);
        if (i >= 0) L[i] = e; else L.push(e);
        return { logs: { ...s.logs, [day]: L } };
      }),
      deleteEntry: (day, id) => set((s) => ({ logs: { ...s.logs, [day]: (s.logs[day] || []).filter((x) => x.id !== id) } })),
      appendSet: (day, sid, base, st) => set((s) => {
        const L = [...(s.logs[day] || [])];
        const i = L.findIndex((x) => x.sid === sid);
        if (i >= 0) L[i] = { ...L[i], sets: [...L[i].sets, st] };
        else L.push({ ...base, id: uid(), sid, ts: Date.now(), sets: [st] });
        return { logs: { ...s.logs, [day]: L } };
      }),
      setLastFeedback: (day, sid, f) => set((s) => {
        const L = [...(s.logs[day] || [])];
        const i = L.findIndex((x) => x.sid === sid);
        if (i < 0 || !L[i].sets.length) return {};
        const sets = [...L[i].sets];
        sets[sets.length - 1] = { ...sets[sets.length - 1], f };
        L[i] = { ...L[i], sets };
        return { logs: { ...s.logs, [day]: L } };
      }),
      setPlan: (p) => set({ plan: p }),
      setSettings: (x) => set((s) => ({ settings: { ...s.settings, ...x } })),
      setWater: (day, n) => set((s) => ({ water: { ...s.water, [day]: n } })),
      setDiet: (d) => set({ diet: d }),
      setProfile: (x) => set((s) => ({ profile: { ...s.profile, ...x } })),
      addCustom: (x) => set((s) => ({ custom: [...s.custom.filter((c) => c.id !== x.id), x] })),
      removeCustom: (id) => set((s) => ({ custom: s.custom.filter((c) => c.id !== id) })),
      importBackup: (o) => {
        if (!o || typeof o !== 'object' || !o.logs) throw new Error('Backup non valido');
        const s = get();
        const logs = { ...s.logs };
        for (const k of Object.keys(o.logs)) {
          const L = [...(logs[k] || [])];
          for (const e of o.logs[k] || []) if (e && e.id && !L.some((x) => x.id === e.id)) L.push({ ...e, sets: Array.isArray(e.sets) ? e.sets : [] });
          logs[k] = L;
        }
        const patch: Partial<State> = { logs };
        if (o.water && typeof o.water === 'object') patch.water = { ...s.water, ...o.water };
        if (o.diet && Array.isArray(o.diet.days) && o.diet.days.length === 7) patch.diet = { days: o.diet.days, note: String(o.diet.note || '') };
        if (Array.isArray(o.custom)) {
          const c = [...s.custom];
          for (const x of o.custom) if (x && x.id && !c.some((y) => y.id === x.id)) c.push(x);
          patch.custom = c;
        }
        if (o.profile && typeof o.profile === 'object') {
          const { hash, salt, kind, user, lock, out, ...rest } = o.profile;
          patch.profile = { ...s.profile, ...rest, weights: Array.isArray(rest.weights) ? rest.weights : s.profile.weights };
        }
        set(patch);
      },
    }),
    {
      name: 'gymflow2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ logs: s.logs, plan: s.plan, custom: s.custom, settings: s.settings, water: s.water, diet: s.diet, profile: s.profile }),
      merge: (persisted: any, current) => ({
        ...current,
        ...(persisted || {}),
        // alla prima apertura con il pacchetto voce passa alla voce reale del coach
        settings: { ...DEFAULT_SETTINGS, ...(persisted?.settings || {}), ...(persisted?.settings?.vPackV ? {} : { vEngine: 'coach', vPackV: 1 }) },
        profile: { ...DEFAULT_PROFILE, ...(persisted?.profile || {}) },
        diet: persisted?.diet?.days?.length === 7 ? persisted.diet : current.diet,
      }),
    }
  )
);

// ---------- selettori e helper sul catalogo ----------
export const catalog = (custom: Exercise[]): Exercise[] =>
  BASE.concat(custom.map((x) => ({ ...x, rest: x.rest ?? (x.g === 'cardio' ? 0 : 90), rep: x.rep ?? 10, step: x.step ?? 2.5, base: x.base ?? 0, i: x.i || 'custom', c: x.g === 'cardio', u: x.g === 'cardio' ? x.u || 'livello' : '' })));

export function exInfo(exId: string, name: string | undefined, custom: Exercise[]): Exercise {
  return catalog(custom).find((e) => e.id === exId) || { id: exId, n: name || 'Esercizio', g: 'core', i: 'custom', base: 20, step: 2.5, rep: 10, rest: 90 };
}

export const entryVol = (e: Entry, x: Exercise) => (x.c ? 0 : e.sets.reduce((a, s) => a + (s.w || 0) * (s.r || 0), 0));

export function sessionsOf(logs: Record<string, Entry[]>, exId: string, beforeKey?: string) {
  const out: { k: string; e: Entry }[] = [];
  for (const k of Object.keys(logs).sort().reverse()) {
    if (beforeKey && k >= beforeKey) continue;
    for (const e of logs[k]) if (e.exId === exId && e.sets.length) out.push({ k, e });
  }
  return out;
}

export const todayLog = () => useStore.getState().logs[today()] || [];
