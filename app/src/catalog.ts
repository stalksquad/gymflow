import { Exercise, GroupId } from './types';

export const GROUPS: Record<GroupId, [string, string]> = {
  petto: ['Petto', '#3D6BFF'],
  schiena: ['Schiena', '#38D39F'],
  gambe: ['Gambe', '#FF4B3E'],
  spalle: ['Spalle', '#FFC928'],
  bicipiti: ['Bicipiti', '#B48CFF'],
  tricipiti: ['Tricipiti', '#FF8A3D'],
  core: ['Addome', '#4FD1FF'],
  cardio: ['Cardio', '#FF5FA2'],
};
export const groupName = (g: string) => (GROUPS[g as GroupId] || GROUPS.core)[0];
export const groupColor = (g: string) => (GROUPS[g as GroupId] || GROUPS.core)[1];

type Row = [string, string, GroupId, Exercise['i'], number, number, number, number, number?, string?];
const ROWS: Row[] = [
  ['panca', 'Panca piana bilanciere', 'petto', 'bench', 30, 2.5, 8, 120, 1],
  ['chestpress', 'Chest press', 'petto', 'machine', 25, 2.5, 10, 90],
  ['panca_incl', 'Panca inclinata manubri', 'petto', 'dumbbell', 10, 2, 10, 90],
  ['croci_cavi', 'Croci ai cavi', 'petto', 'cable', 10, 2.5, 12, 75],
  ['pectoral', 'Pectoral machine', 'petto', 'machine', 25, 2.5, 12, 75],
  ['lat', 'Lat machine', 'schiena', 'cable', 35, 2.5, 10, 90, 1],
  ['pulley', 'Pulley basso', 'schiena', 'cable', 30, 2.5, 10, 90],
  ['rematore', 'Rematore con manubrio', 'schiena', 'dumbbell', 14, 2, 10, 90],
  ['trazioni', 'Trazioni assistite', 'schiena', 'pullup', 30, 2.5, 8, 120, 1],
  ['lowrow', 'Low row machine', 'schiena', 'machine', 30, 2.5, 10, 90],
  ['legpress', 'Leg press', 'gambe', 'legpress', 80, 5, 10, 120, 1],
  ['squat', 'Squat bilanciere', 'gambe', 'barbell', 30, 2.5, 8, 150, 1],
  ['legext', 'Leg extension', 'gambe', 'machine', 25, 2.5, 12, 75],
  ['legcurl', 'Leg curl', 'gambe', 'machine', 20, 2.5, 12, 75],
  ['affondi', 'Affondi con manubri', 'gambe', 'dumbbell', 8, 2, 10, 90],
  ['calf', 'Calf machine', 'gambe', 'machine', 30, 5, 15, 60],
  ['shoulder', 'Shoulder press machine', 'spalle', 'machine', 20, 2.5, 10, 90, 1],
  ['lento', 'Lento avanti manubri', 'spalle', 'dumbbell', 10, 2, 10, 90],
  ['alzate', 'Alzate laterali', 'spalle', 'dumbbell', 5, 1, 12, 60],
  ['facepull', 'Face pull ai cavi', 'spalle', 'cable', 15, 2.5, 12, 60],
  ['curl_bil', 'Curl bilanciere', 'bicipiti', 'barbell', 15, 2.5, 10, 75],
  ['curl_man', 'Curl manubri', 'bicipiti', 'dumbbell', 8, 1, 10, 75],
  ['curl_cavo', 'Curl al cavo', 'bicipiti', 'cable', 15, 2.5, 12, 60],
  ['pushdown', 'Pushdown tricipiti al cavo', 'tricipiti', 'cable', 20, 2.5, 12, 60],
  ['french', 'French press', 'tricipiti', 'barbell', 15, 2.5, 10, 75],
  ['dips', 'Dip machine', 'tricipiti', 'machine', 30, 2.5, 10, 75],
  ['crunch', 'Crunch machine', 'core', 'machine', 25, 2.5, 15, 60],
  ['plank', 'Plank (secondi)', 'core', 'mat', 0, 0, 40, 60],
  ['legraise', 'Sollevamento gambe', 'core', 'pullup', 0, 0, 12, 60],
  ['tapis', 'Tapis roulant', 'cardio', 'treadmill', 8, 0.5, 10, 0, 0, 'km/h'],
  ['cyclette', 'Cyclette', 'cardio', 'bike', 6, 1, 10, 0, 0, 'livello'],
  ['ellittica', 'Ellittica', 'cardio', 'elliptical', 6, 1, 10, 0, 0, 'livello'],
  ['vogatore', 'Vogatore', 'cardio', 'rower', 5, 1, 10, 0, 0, 'livello'],
  ['stair', 'Stair climber', 'cardio', 'stairs', 6, 1, 8, 0, 0, 'livello'],
];

export const BASE: Exercise[] = ROWS.map((a) => ({
  id: a[0], n: a[1], g: a[2], i: a[3], base: a[4], step: a[5], rep: a[6], rest: a[7],
  comp: !!a[8], u: a[9] || '', c: a[2] === 'cardio',
}));

export const TEMPLATES: { k: string; n: string; q: Partial<Record<GroupId, number>> }[] = [
  { k: 'push', n: 'Spinta: petto, spalle, tricipiti', q: { petto: 2, spalle: 2, tricipiti: 1 } },
  { k: 'pull', n: 'Tirata: schiena, bicipiti, addome', q: { schiena: 3, bicipiti: 1, core: 1 } },
  { k: 'legs', n: 'Gambe e addome', q: { gambe: 4, core: 1 } },
];

export const GOALS = { salute: 'Salute generale', dimagrire: 'Dimagrire', tonificare: 'Tonificare', massa: 'Massa muscolare', forza: 'Forza' } as const;
export const LEVELS = { base: 'Principiante', medio: 'Intermedio', avanzato: 'Avanzato' } as const;
