export type GroupId = 'petto' | 'schiena' | 'gambe' | 'spalle' | 'bicipiti' | 'tricipiti' | 'core' | 'cardio';
export type IconId =
  | 'dumbbell' | 'barbell' | 'bench' | 'cable' | 'legpress' | 'machine' | 'pullup' | 'mat'
  | 'treadmill' | 'bike' | 'elliptical' | 'rower' | 'stairs' | 'custom';

export interface Exercise {
  id: string;
  n: string; // nome
  g: GroupId;
  i: IconId;
  base: number; // peso (kg) o velocità/livello di partenza
  step: number;
  rep: number; // ripetizioni, secondi (plank) o minuti (cardio)
  rest: number;
  comp?: boolean; // multiarticolare
  c?: boolean; // cardio
  u?: string; // unità per il cardio
}

export interface SetDone { w: number; r: number; f?: 'e' | 'o' | 'h' }
export interface Entry {
  id: string;
  exId: string;
  name: string;
  sets: SetDone[];
  photo?: string;
  ts: number;
  target?: number;
  sid?: string; // id della sessione guidata
}

export interface PlanItem {
  exId: string;
  name: string;
  sets: number;
  reps: number;
  rest: number;
  weight: number;
  inc: number;
  isNew?: boolean;
}
export interface Plan {
  date: string;
  title: string;
  note: string;
  items: PlanItem[];
  banned: string[];
  by: 'local' | 'ai';
  ai?: string;
}

export interface Meal { id: string; n: string; items: { t: string; q: string }[] }

export type Provider = 'none' | 'claude' | 'gemini';
export interface Settings {
  provider: Provider;
  apiKey: string;
  model: string;
  gKey: string;
  gModel: string;
  rest: number;
  chg: number;
  tempo: number;
  warmup: boolean;
  voice: boolean;
  vRate: number;
  vName: string;
  remDays: number[]; // 0 = lunedì … 6 = domenica
  remTime: string;
  tiltInvert: boolean;
  theme: 'light' | 'dark' | 'system';
  vEngine: 'android' | 'gemini';
  vAi: string;
  grinta: 'normale' | 'alta' | 'sergente';
  gTtsModel: string;
}

export type Goal = 'salute' | 'dimagrire' | 'tonificare' | 'massa' | 'forza';
export type Level = 'base' | 'medio' | 'avanzato';
export interface Profile {
  user: string;
  salt: string;
  hash: string;
  kind: string;
  lock: boolean;
  bio: boolean;
  out: boolean;
  name: string;
  sex: '' | 'M' | 'F';
  birth: string;
  height: number;
  weights: { d: string; kg: number }[];
  goal: Goal;
  level: Level;
  photo: string;
}
