// Coach integrato (offline): sceglie i muscoli più riposati e fa salire il carico con calma.
import { TEMPLATES } from './catalog';
import { catalog, exInfo, sessionsOf, useStore } from './store';
import { Exercise, GroupId, Plan, PlanItem } from './types';
import { today } from './util';

const st = () => useStore.getState();
const maxW = (sets: { w: number }[]) => Math.max(0, ...sets.map((s) => s.w));

function lastDateOfGroup(g: GroupId) {
  const { logs, custom } = st();
  for (const k of Object.keys(logs).sort().reverse()) if (logs[k].some((e) => exInfo(e.exId, e.name, custom).g === g)) return k;
  return '0000';
}

function suggest(ex: Exercise, budget: { n: number }) {
  const hist = sessionsOf(st().logs, ex.id, today());
  if (!hist.length) return { weight: ex.base, isNew: !!ex.base && !ex.c, inc: 0, easy: false };
  const last = hist[0].e;
  const lw = maxW(last.sets);
  if (!ex.step || ex.c) return { weight: lw, inc: 0, isNew: false, easy: false };
  const two = hist.slice(0, 2);
  const ok = two.length === 2 && two.every((h) => maxW(h.e.sets) === lw && h.e.sets.length >= 2 && h.e.sets.every((s) => s.r >= (h.e.target || ex.rep)) && !h.e.sets.some((s) => s.f === 'h'));
  if (last.sets.filter((s) => s.f === 'h').length >= 2) return { weight: lw, inc: 0, isNew: false, easy: true };
  if (ok && budget.n > 0) { budget.n--; return { weight: lw + ex.step, inc: ex.step, isNew: false, easy: false }; }
  return { weight: lw, inc: 0, isNew: false, easy: false };
}

function goalMod(ex: Exercise) {
  const { goal, level } = st().profile;
  let dr = 0, dt = 0;
  if (goal === 'forza') { dr = -3; dt = 30; } else if (goal === 'massa') dr = -1; else if (goal === 'dimagrire' || goal === 'tonificare') { dr = 2; dt = -15; }
  return { reps: Math.max(5, Math.min(20, ex.rep + dr)), rest: dt, sets: level === 'base' ? -1 : 0 };
}

export function makeItem(ex: Exercise, budget: { n: number }): PlanItem {
  const s = suggest(ex, budget);
  if (ex.c) {
    const h = sessionsOf(st().logs, ex.id, today())[0];
    return { exId: ex.id, name: ex.n, sets: 1, reps: h ? h.e.sets.reduce((a, x) => a + x.r, 0) : ex.rep, rest: 0, weight: s.weight, inc: 0 };
  }
  const gm = ex.id === 'plank' ? { reps: ex.rep, rest: 0, sets: 0 } : goalMod(ex);
  return {
    exId: ex.id, name: ex.n,
    sets: Math.max(2, (ex.comp ? 4 : 3) + gm.sets),
    reps: s.easy ? Math.max(5, gm.reps - 2) : gm.reps,
    rest: Math.max(45, Math.max(ex.rest, st().settings.rest) + gm.rest),
    weight: s.weight, inc: s.inc, isNew: s.isNew,
  };
}

function pickFor(g: GroupId, n: number, used: Set<string>, banned: Set<string>) {
  const { logs, custom } = st();
  const freq: Record<string, number> = {};
  for (const k in logs) for (const e of logs[k]) freq[e.exId] = (freq[e.exId] || 0) + 1;
  const pool = catalog(custom).filter((e) => e.g === g && !used.has(e.id) && !banned.has(e.id));
  pool.sort((a, b) => (freq[b.id] || 0) - (freq[a.id] || 0) || Number(!!b.comp) - Number(!!a.comp));
  if (g !== 'cardio' && pool.length > 2 && Math.random() < 0.3) {
    const j = 2 + Math.floor(Math.random() * (pool.length - 2));
    [pool[1], pool[j]] = [pool[j], pool[1]];
  }
  return pool.slice(0, n);
}

export function localPlan(banned: string[] = []): Plan {
  const ban = new Set(banned);
  const scored = TEMPLATES.map((t) => ({ t, d: (Object.keys(t.q) as GroupId[]).filter((g) => g !== 'core').map(lastDateOfGroup).sort()[0] }));
  scored.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const t = scored[0].t;
  const used = new Set<string>();
  const items: PlanItem[] = [];
  const budget = { n: 2 };
  if (st().settings.warmup) {
    const cw = pickFor('cardio', 1, used, ban)[0];
    if (cw) { used.add(cw.id); items.push(makeItem(cw, budget)); }
  }
  for (const g of Object.keys(t.q) as GroupId[]) for (const ex of pickFor(g, t.q[g] || 0, used, ban)) { used.add(ex.id); items.push(makeItem(ex, budget)); }
  const incs = items.filter((i) => i.inc).length;
  return {
    date: today(), title: t.n.split(':')[0], items, banned, by: 'local',
    note: `Oggi tocca: ${t.n.toLowerCase()}, il gruppo che riposa da più tempo. ` +
      (incs ? `Ho aggiunto un po' di peso su ${incs} esercizi${incs > 1 ? '' : 'o'} dove le ultime due sedute sono andate bene.` : 'Pesi invariati: si sale quando chiudi tutte le serie due volte di fila senza fatica.'),
  };
}

export function simplePlan(): Plan {
  const cat = catalog(st().custom);
  const items = ['chestpress', 'lat', 'legpress', 'shoulder', 'crunch'].map((id) => makeItem(cat.find((e) => e.id === id)!, { n: 0 }));
  return { date: today(), title: 'Total body', note: 'Scheda di base per tutto il corpo.', items, banned: [], by: 'local' };
}

export function replacement(item: PlanItem, banned: Set<string>, used: Set<string>): PlanItem | null {
  const { custom, logs } = st();
  const x = exInfo(item.exId, item.name, custom);
  const alt = catalog(custom).filter((e) => e.g === x.g && !banned.has(e.id) && !used.has(e.id));
  alt.sort((a, b) => sessionsOf(logs, b.id).length - sessionsOf(logs, a.id).length || Number(b.i !== x.i) - Number(a.i !== x.i));
  return alt[0] ? makeItem(alt[0], { n: 0 }) : null;
}

export const strengthCount = (p: Plan) => p.items.filter((i) => !exInfo(i.exId, i.name, st().custom).c).length;
