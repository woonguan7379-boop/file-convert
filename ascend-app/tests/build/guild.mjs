// Team (guild) features over the Firestore REST API — no Firebase SDK needed.
// Only progress numbers are shared: name, level, form, today's quests, streak, weekly damage.
// Photos and short-video minutes never leave the phone.
import { FIREBASE } from './firebaseConfig.mjs';
import { keyOf, addDays, levelInfo, FORMS, formIndex, dayDamage, shownStreak, clearedDays } from './logic.mjs';

export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
export const CODE_LEN = 6;
export const MAX_MEMBERS = 30;
export const GUILD_HP_PER_MEMBER = 25; // guild boss HP = 25 × members
export const GUILD_WIN_XP = 60;

export const isConfigured = (cfg = FIREBASE) => !!(cfg && cfg.projectId && (cfg.apiKey || cfg.host));

export function makeCode(rand = Math.random) {
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return s;
}
export function normCode(input) {
  return String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
}
export const validCode = (c) => new RegExp(`^[${CODE_CHARS}]{${CODE_LEN}}$`).test(c);
export function makeUid(rand = Math.random) {
  let s = '';
  for (let i = 0; i < 16; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(rand() * 36)];
  return s;
}

/* ---------- calendar week (Monday start) so every member fights the same boss ---------- */
export function weekKey(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const back = (dt.getDay() + 6) % 7; // Monday = 0
  return addDays(dayKey, -back);
}
export function calendarWeekDamage(state, todayKey) {
  const start = weekKey(todayKey);
  let dmg = 0;
  for (let i = 0; i < 7; i++) {
    const k = addDays(start, i);
    if (k > todayKey) break;
    dmg += dayDamage(state.history[k]);
  }
  return dmg;
}
export function guildBossIndex(wk, count) {
  let h = 0;
  for (let i = 0; i < wk.length; i++) h = (h * 31 + wk.charCodeAt(i)) >>> 0;
  return h % count;
}

/** The public snapshot of me. Nothing private (photos, screen minutes, custom quests) is included. */
export function memberSnapshot(state, todayKey, now = Date.now()) {
  const lv = levelInfo(state.xp).level;
  const rec = state.history[todayKey] || { done: [] };
  return {
    name: String(state.name || '玩家').slice(0, 12),
    level: lv,
    xp: Math.max(0, Math.round(state.xp)),
    form: FORMS[formIndex(lv)].key,
    done: state.quests.filter((q) => rec.done.includes(q.id)).length,
    total: state.quests.length,
    day: todayKey,
    streak: shownStreak(state, todayKey),
    cleared: clearedDays(state),
    wk: weekKey(todayKey),
    wkDmg: calendarWeekDamage(state, todayKey),
    t: now,
  };
}

/** Ranking + guild boss state from the member list (pure, testable). */
export function guildView(members, todayKey) {
  const wk = weekKey(todayKey);
  const list = members.map((m) => ({
    ...m,
    doneToday: m.day === todayKey ? m.done : 0,
    weekDmg: m.wk === wk ? m.wkDmg : 0,
  }));
  list.sort((a, b) => b.xp - a.xp || b.weekDmg - a.weekDmg || a.name.localeCompare(b.name));
  const hp = GUILD_HP_PER_MEMBER * Math.max(1, list.length);
  const dmg = list.reduce((s, m) => s + m.weekDmg, 0);
  return { wk, list, hp, dmg, left: Math.max(0, hp - dmg), defeated: dmg >= hp };
}

/* ---------- Firestore REST value encoding ---------- */
export function toFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') fields[k] = { stringValue: v };
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (Number.isInteger(v)) fields[k] = { integerValue: String(v) };
    else if (typeof v === 'number') fields[k] = { doubleValue: v };
  }
  return { fields };
}
export function fromFields(doc) {
  const out = {};
  for (const [k, v] of Object.entries((doc && doc.fields) || {})) {
    if ('stringValue' in v) out[k] = v.stringValue;
    else if ('integerValue' in v) out[k] = Number(v.integerValue);
    else if ('doubleValue' in v) out[k] = v.doubleValue;
    else if ('booleanValue' in v) out[k] = v.booleanValue;
  }
  if (doc && doc.name) out._id = doc.name.split('/').pop();
  return out;
}

/* ---------- REST client ---------- */
export class GuildError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

export function client(cfg = FIREBASE, fetchImpl = (...a) => fetch(...a)) {
  const host = cfg.host || 'https://firestore.googleapis.com';
  const base = `${host}/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const withKey = (url) => (cfg.apiKey ? url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(cfg.apiKey) : url);

  async function call(method, path, body) {
    let res;
    try {
      res = await fetchImpl(withKey(base + path), {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) { throw new GuildError('offline', '连不上服务器，检查网络后再试。'); }
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (res.ok) return json;
    if (res.status === 404) throw new GuildError('not_found', '找不到这个公会码。');
    if (res.status === 409) throw new GuildError('exists', '这个公会码已被使用。');
    if (res.status === 403) throw new GuildError('denied', '服务器拒绝了请求（安全规则）。');
    throw new GuildError('http_' + res.status, (json.error && json.error.message) || '服务器错误 ' + res.status);
  }

  return {
    async getGuild(code) { return fromFields(await call('GET', `/guilds/${code}`)); },
    /** Creates a new guild doc; fails with 'exists' if the code is taken. */
    async createGuild(code, name, owner) {
      return fromFields(await call('POST', `/guilds?documentId=${code}`, toFields({ name: String(name).slice(0, 16), owner, created: Date.now() })));
    },
    async putMember(code, uid, snap) {
      const mask = Object.keys(snap).map((k) => 'updateMask.fieldPaths=' + k).join('&');
      return fromFields(await call('PATCH', `/guilds/${code}/members/${uid}?${mask}`, toFields(snap)));
    },
    async removeMember(code, uid) { await call('DELETE', `/guilds/${code}/members/${uid}`); },
    async listMembers(code) {
      const json = await call('GET', `/guilds/${code}/members?pageSize=${MAX_MEMBERS + 5}`);
      return (json.documents || []).map(fromFields);
    },
  };
}

/* ---------- high-level flows used by the app ---------- */
export async function createGuild(api, name, uid, snap, rand = Math.random) {
  for (let i = 0; i < 5; i++) {
    const code = makeCode(rand);
    try {
      await api.createGuild(code, name, uid);
      await api.putMember(code, uid, snap);
      return { code, name: String(name).slice(0, 16) };
    } catch (e) { if (e.code !== 'exists') throw e; }
  }
  throw new GuildError('exists', '公会码冲突，请再试一次。');
}
export async function joinGuild(api, codeInput, uid, snap) {
  const code = normCode(codeInput);
  if (!validCode(code)) throw new GuildError('bad_code', `公会码是 ${CODE_LEN} 位英文和数字。`);
  const g = await api.getGuild(code);
  const members = await api.listMembers(code);
  if (members.length >= MAX_MEMBERS && !members.some((m) => m._id === uid)) throw new GuildError('full', `公会已满（${MAX_MEMBERS} 人）。`);
  await api.putMember(code, uid, snap);
  return { code, name: g.name || '公会' };
}

export { keyOf };
