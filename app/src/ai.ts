// IA facoltativa: Claude o Gemini con la chiave dell'utente, salvata solo sul telefono.
import { GOALS, GROUPS, LEVELS } from './catalog';
import { catalog, exInfo, sessionsOf, useStore } from './store';
import { Plan, PlanItem } from './types';
import { addDays, dkey, today } from './util';

const st = () => useStore.getState();
export const aiName = () => (st().settings.provider === 'gemini' ? 'Gemini' : st().settings.provider === 'claude' ? 'Claude' : '');
export const aiOn = () => {
  const s = st().settings;
  return s.provider === 'gemini' ? !!s.gKey : s.provider === 'claude' ? !!s.apiKey : false;
};

function parseJSON(txt: string) {
  const m = String(txt).match(/\{[\s\S]*\}/);
  if (!m) throw new Error('risposta non valida');
  return JSON.parse(m[0]);
}
async function timedFetch(url: string, opt: RequestInit, ms = 45000) {
  const ac = new AbortController();
  const to = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...opt, signal: ac.signal }); }
  catch (e: any) { throw new Error(e?.name === 'AbortError' ? 'tempo scaduto' : 'connessione non riuscita'); }
  finally { clearTimeout(to); }
}
async function errMsg(r: Response) {
  let m = 'Errore ' + r.status;
  try { const j = await r.json(); m = j?.error?.message || m; } catch {}
  const e: any = new Error(m); e.status = r.status; return e;
}

// ---------- Claude ----------
async function askClaude(text: string, img?: string) {
  const s = st().settings;
  const content = img ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } }, { type: 'text', text }] : text;
  const r = await timedFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': s.apiKey.trim(), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: s.model, max_tokens: 1500, messages: [{ role: 'user', content }] }),
  });
  if (!r.ok) throw await errMsg(r);
  const j = await r.json();
  return parseJSON((j.content || []).map((c: any) => c.text || '').join(''));
}

// ---------- Gemini ----------
const GBASE = 'https://generativelanguage.googleapis.com/v1beta/';
const gVer = (n: string) => { const v = String(n).match(/gemini-(\d+(?:\.\d+)?)/); return v ? parseFloat(v[1]) : 0; };
export async function geminiModels(): Promise<string[]> {
  const r = await timedFetch(GBASE + 'models?pageSize=200', { headers: { 'x-goog-api-key': st().settings.gKey.trim() } }, 20000);
  if (!r.ok) throw await errMsg(r);
  const j = await r.json();
  const ok: string[] = (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m: any) => String(m.name).replace('models/', ''));
  const flash = ok.filter((n) => /gemini-[\d.]+-flash/.test(n) && !/tts|image|live|audio|exp/.test(n));
  const score = (n: string) => (/lite/.test(n) ? 1 : 0) + (/preview/.test(n) ? 2 : 0);
  flash.sort((a, b) => gVer(b) - gVer(a) || score(a) - score(b) || a.length - b.length);
  const list = flash.length ? flash : ok.filter((n) => /gemini/.test(n));
  if (!list.length) throw new Error('nessun modello Gemini disponibile');
  return list;
}
async function geminiCall(model: string, parts: any[], thinking: boolean) {
  const gc: any = { responseMimeType: 'application/json' };
  if (thinking) { if (gVer(model) >= 3) gc.thinkingConfig = { thinkingLevel: 'low' }; else if (gVer(model) >= 2.5) gc.thinkingConfig = { thinkingBudget: 0 }; }
  const r = await timedFetch(GBASE + 'models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': st().settings.gKey.trim() },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }),
  });
  if (!r.ok) throw await errMsg(r);
  const j = await r.json();
  const c = (j.candidates || [])[0];
  if (!c) throw new Error('nessuna risposta');
  const txt = ((c.content && c.content.parts) || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('');
  if (!txt.trim()) throw new Error('risposta vuota (' + (c.finishReason || 'sconosciuto') + ')');
  return parseJSON(txt);
}
async function askGemini(text: string, img?: string) {
  const parts: any[] = [{ text }];
  if (img) parts.unshift({ inline_data: { mime_type: 'image/jpeg', data: img } });
  const s = st().settings;
  let cands: string[] = s.gModel ? [s.gModel] : [];
  try { cands = cands.concat((await geminiModels()).filter((m) => m !== s.gModel)); } catch (e) { if (!cands.length) throw e; }
  cands = cands.slice(0, 4);
  let last: any = null;
  for (const m of cands) {
    try {
      let out;
      try { out = await geminiCall(m, parts, true); }
      catch (e: any) { if (e.status === 400 && /think/i.test(e.message)) out = await geminiCall(m, parts, false); else throw e; }
      if (st().settings.gModel !== m) st().setSettings({ gModel: m });
      return out;
    } catch (e: any) {
      last = e;
      if (e.status === 401 || e.status === 403) throw e;
    }
  }
  throw new Error((last?.message || 'errore') + ' · provati: ' + cands.join(', '));
}

export function askAI(text: string, img?: string) {
  return st().settings.provider === 'gemini' ? askGemini(text, img) : askClaude(text, img);
}

// ---------- usi dell'IA ----------
function historySummary(days = 21) {
  const { logs, custom } = st();
  const from = dkey(addDays(new Date(), -days));
  const out: string[] = [];
  for (const k of Object.keys(logs).sort()) {
    if (k < from || k >= today() || !logs[k].length) continue;
    out.push(k + ': ' + logs[k].map((e) => {
      const x = exInfo(e.exId, e.name, custom);
      return `${e.exId}(${e.sets.map((s) => (x.c ? `${s.w}${x.u}×${s.r}min` : `${s.w}kg×${s.r}`) + (s.f === 'h' ? '!dura' : s.f === 'e' ? '·facile' : '')).join(', ')})`;
    }).join('; '));
  }
  return out.join('\n') || 'nessuno storico';
}
function profileLine() {
  const P = st().profile;
  const a: string[] = [];
  if (P.sex) a.push(P.sex === 'M' ? 'uomo' : 'donna');
  if (P.birth) { const y = new Date().getFullYear() - parseInt(P.birth.slice(0, 4), 10); if (y > 0 && y < 120) a.push(y + ' anni'); }
  if (P.height) a.push(P.height + ' cm');
  if (P.weights.length) a.push(P.weights[P.weights.length - 1].kg + ' kg');
  a.push('obiettivo: ' + GOALS[P.goal]);
  a.push('livello: ' + LEVELS[P.level]);
  return a.join(', ');
}

export async function aiPlan(banned: string[]): Promise<Plan> {
  const { custom, logs, settings } = st();
  const cat = catalog(custom);
  const prompt = `Sei un personal trainer prudente. Crea la seduta di palestra di oggi (${today()}) in italiano.
PROFILO: ${profileLine()}
CATALOGO (usa solo questi id): ${cat.map((e) => `${e.id}=${e.n}[${e.g}]`).join(', ')}
ATTREZZI NON DISPONIBILI OGGI: ${banned.join(', ') || 'nessuno'}
STORICO (data: esercizio(peso×rep per serie)):
${historySummary()}
REGOLE: 4-6 esercizi coerenti${settings.warmup ? ", più all'inizio 1 attrezzo [cardio] come riscaldamento (reps = minuti 5-15, weight = velocità o livello, sets 1, rest 0)" : ''}; scegli i gruppi muscolari riposati da più tempo; preferisci esercizi già fatti. Peso: riparti dall'ultimo usato; aumenta di un solo step piccolo (2-2,5 kg, 5 kg per leg press/calf) SOLO dove le ultime sedute sono state complete e non "dura", al massimo su 2 esercizi. Rep 6-15, serie 3-4, pausa 60-150 s, adattati a obiettivo e livello. L'utente non deve sfinirsi.
Rispondi SOLO con JSON: {"title":"breve","note":"1-2 frasi su cosa e perché","items":[{"exId":"id","sets":3,"reps":10,"rest":90,"weight":40}]}`;
  const j = await askAI(prompt);
  const used = new Set<string>();
  const items: PlanItem[] = [];
  for (const it of j.items || []) {
    const ex = cat.find((e) => e.id === it.exId);
    if (!ex || used.has(ex.id) || banned.includes(ex.id)) continue;
    used.add(ex.id);
    const h = sessionsOf(logs, ex.id, today())[0];
    const lw = h ? Math.max(...h.e.sets.map((s) => s.w)) : null;
    if (ex.c) {
      items.push({ exId: ex.id, name: ex.n, sets: 1, reps: Math.min(30, Math.max(5, it.reps | 0 || ex.rep)), rest: 0, weight: Math.round(Math.max(0, Math.min(Number(it.weight) || ex.base, lw != null ? lw + ex.step : ex.base * 1.5)) * 2) / 2, inc: 0 });
      continue;
    }
    let w = Math.max(0, Number(it.weight) || ex.base);
    if (lw != null && w > lw + ex.step) w = lw + ex.step; // mai salti grandi
    w = Math.round(w * 2) / 2;
    items.push({
      exId: ex.id, name: ex.n,
      sets: Math.min(5, Math.max(2, it.sets | 0 || 3)),
      reps: Math.min(ex.id === 'plank' ? 90 : 20, Math.max(5, it.reps | 0 || ex.rep)),
      rest: Math.min(180, Math.max(45, it.rest | 0 || ex.rest)),
      weight: w, inc: lw != null && w > lw ? Math.round((w - lw) * 10) / 10 : 0, isNew: lw == null && !!ex.base,
    });
  }
  if (items.filter((i) => !cat.find((e) => e.id === i.exId)?.c).length < 3) throw new Error('piano troppo corto');
  return { date: today(), title: String(j.title || 'Piano del giorno').slice(0, 40), note: String(j.note || '').slice(0, 300), items, banned, by: 'ai', ai: aiName() };
}

export async function recognize(imgB64: string): Promise<{ exId?: string; name: string; group?: string; confidence: number }> {
  const cat = catalog(st().custom);
  const j = await askAI(`Che attrezzo da palestra è nella foto? Scegli l'id più adatto da questo elenco: ${cat.map((e) => e.id + '=' + e.n).join(', ')}. Se nessuno corrisponde usa "custom", dai un nome italiano breve e il gruppo muscolare tra: ${Object.keys(GROUPS).join(', ')}. Rispondi SOLO JSON: {"exId":"...","name":"...","group":"...","confidence":0.0}`, imgB64);
  const ex = cat.find((e) => e.id === j.exId);
  return ex ? { exId: ex.id, name: ex.n, confidence: Number(j.confidence) || 0.7 } : { name: String(j.name || 'Attrezzo').slice(0, 40), group: (GROUPS as any)[j.group] ? j.group : 'core', confidence: Number(j.confidence) || 0.5 };
}
