// Pure game logic. No React, no storage — so it can be tested with plain Node.

export const GOAL_DAYS = 66;
export const STATS = { str: '力量', int: '智力', wil: '意志', vit: '体力' };
const RANKS = [
  [1, 'E级 · 新手'], [5, 'D级 · 见习者'], [10, 'C级 · 修行者'], [15, 'B级 · 觉醒者'],
  [20, 'A级 · 精英'], [30, 'S级 · 大师'], [40, 'S级 · 宗师'], [50, 'SS级 · 传说'],
];
export const MISS_PENALTY = 20;       // XP lost per missed quest in hard mode
export const PENALTY_QUEST_COST = 30; // extra XP lost if the penalty quest is skipped
export const EMERGENCY_XP = 40;       // reward for the surprise inspection
export const EMERGENCY_MISS = 20;     // lost if it expires (hard mode)
export const EMERGENCY_WINDOW_MIN = 10;
export const SCREEN_REPORT_HOUR = 20; // screen time can be reported from 20:00
export const CUSTOM_MAX_XP = 10;      // self-checked quests are worth little
export const PENALTY_TEXT = '【惩罚任务】深蹲 50 下 + 冷水洗脸';

const pad = (n) => (n < 10 ? '0' : '') + n;
export const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const uid = () => Math.random().toString(36).slice(2, 9);

export const need = (level) => 80 + 40 * level;
export function levelInfo(xp) {
  let level = 1, rest = Math.max(0, xp);
  while (rest >= need(level)) { rest -= need(level); level++; }
  return { level, into: rest, need: need(level) };
}
export function rankOf(level) {
  let r = RANKS[0][1];
  for (const [min, name] of RANKS) if (level >= min) r = name;
  return r;
}

/* Character forms: the hero's look changes at these levels. */
export const FORMS = [
  { key: 'E', min: 1, name: '落魄新人' },
  { key: 'D', min: 5, name: '觉醒修行者' },
  { key: 'C', min: 10, name: '短刃猎人' },
  { key: 'B', min: 15, name: '苍焰剑士' },
  { key: 'A', min: 20, name: '雷霆精英' },
  { key: 'S', min: 30, name: '紫焰之主' },
  { key: 'SS', min: 50, name: '传说之王' },
];
export function formIndex(level) {
  let i = 0;
  FORMS.forEach((f, j) => { if (level >= f.min) i = j; });
  return i;
}

/* ---------- difficulty that grows with the hero ---------- */
const REPS = [10, 15, 20, 30, 40, 60, 100];
const STEPS = [6000, 7000, 8000, 9000, 10000, 10000, 12000];
const FOCUS = [20, 25, 30, 40, 50, 60, 60];
export const workoutReps = (level) => REPS[formIndex(level)];
export const stepGoal = (level) => STEPS[formIndex(level)];
export const focusGoal = (level) => FOCUS[formIndex(level)];
/** Short-video allowance shrinks over the 66 days. dayN is 1-based. */
export function screenLimit(dayN) {
  if (dayN <= 10) return 60;
  if (dayN <= 25) return 45;
  if (dayN <= 45) return 30;
  if (dayN <= 60) return 15;
  return 10;
}
export const SECONDS_PER_REP = 1.6; // the "done" button unlocks only after reps × this
export const REST_SECONDS = 30;
export function workoutPlan(level) {
  const n = workoutReps(level);
  return [
    { key: 'pushup', name: '俯卧撑', reps: n },
    { key: 'squat', name: '深蹲', reps: n },
    { key: 'situp', name: '仰卧起坐', reps: n },
  ];
}
export const EMERGENCY_TASKS = [
  { key: 'squat', name: '深蹲', reps: 20 },
  { key: 'pushup', name: '俯卧撑', reps: 15 },
  { key: 'jack', name: '开合跳', reps: 30 },
  { key: 'plank', name: '平板支撑', reps: 45 },
];

/** Core quests: every one is verified by the app, none can be ticked by hand. */
export function coreQuests() {
  return [
    { id: 'workout', type: 'workout', name: '【体能训练】', xp: 40, stat: 'str' },
    { id: 'steps', type: 'steps', name: '【行走】', xp: 30, stat: 'vit' },
    { id: 'proof', type: 'photo', name: '【训练证明】', xp: 10, stat: 'wil' },
    { id: 'focus', type: 'timer', name: '【专注修炼】', xp: 30, stat: 'int' },
    { id: 'screen', type: 'screen', name: '【短视频封印】', xp: 30, stat: 'wil' },
  ];
}
export function questDesc(q, level, dayN) {
  switch (q.type) {
    case 'workout': { const n = workoutReps(level); return `俯卧撑 ${n} · 深蹲 ${n} · 仰卧起坐 ${n}（引导训练，离开 App 即失败）`; }
    case 'steps': return `今天走满 ${stepGoal(level).toLocaleString()} 步（自动侦测）`;
    case 'photo': return '训练后当场拍一张照（只能用相机）';
    case 'timer': return `阅读或专注 ${focusGoal(level)} 分钟（计时跑满才算）`;
    case 'screen': return `今天短视频 ≤ ${screenLimit(dayN)} 分钟，${SCREEN_REPORT_HOUR}:00 后回报`;
    default: return '自律任务（自己打勾，最多 10 XP）';
  }
}

export function freshState(todayKey, seed = uid()) {
  return {
    v: 2, seed, startDate: todayKey, lastDay: todayKey, xp: 0, streak: 0, best: 0, hard: true,
    focusTotal: 0, stats: { str: 0, int: 0, wil: 0, vit: 0 },
    quests: coreQuests(), history: {}, penalty: null, proofs: [],
    log: [{ t: Date.now(), m: '系统启动。66 天修炼从今天开始。' }],
  };
}
export function migrate(s, todayKey) {
  if (!s) return null;
  if (s.v === 2) return s;
  if (s.v !== 1) return null;
  const n = clone(s);
  n.v = 2; n.seed = n.seed || uid(); n.proofs = n.proofs || [];
  n.quests = coreQuests();
  const r = n.history[todayKey];
  if (r) { r.done = []; r.total = n.quests.length; }
  pushLog(n, '系统升级：每日任务改为需要验证。');
  return n;
}
export const isValid = (s) => !!(s && s.v === 2 && Array.isArray(s.quests) && typeof s.xp === 'number' && s.history && s.startDate);

const clone = (s) => JSON.parse(JSON.stringify(s));
function pushLog(s, m, now = Date.now()) { s.log.unshift({ t: now, m }); if (s.log.length > 50) s.log.length = 50; }
export const dayDone = (rec) => !!(rec && rec.total > 0 && rec.done.length >= rec.total);

/* ---------- surprise inspection: one per day at a stable pseudo-random time ---------- */
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Minutes after midnight (between 10:00 and 20:50) when the day's inspection starts. */
export function emergencyMinute(dayKey, seed) { return 600 + (hash(dayKey + '|' + seed) % 650); }
export function emergencyTask(dayKey, seed) { return EMERGENCY_TASKS[hash('t' + dayKey + seed) % EMERGENCY_TASKS.length]; }
/** 'pending' | 'active' | 'expired' | 'done', given minutes-after-midnight now. */
export function emergencyStatus(state, dayKey, nowMin) {
  const r = state.history[dayKey];
  if (r && r.emergencyDone) return 'done';
  const at = emergencyMinute(dayKey, state.seed);
  if (nowMin < at) return 'pending';
  if (nowMin < at + EMERGENCY_WINDOW_MIN) return 'active';
  return 'expired';
}
function startedOn(s, d) { return d > s.startDate; } // no inspection penalty on day 1

/** Close every day from lastDay up to (not including) today. Returns {state, lost}. */
export function settle(state, todayKey) {
  const s = clone(state);
  let lost = 0;
  if (s.lastDay >= todayKey) return { state: s, lost };
  let d = s.lastDay, guard = 0;
  while (d < todayKey && guard++ < 400) {
    const r = s.history[d] || { done: [], total: s.quests.length };
    if (dayDone(r)) {
      s.streak++; s.best = Math.max(s.best, s.streak);
      pushLog(s, `${d} 每日任务全部完成，连续 ${s.streak} 天`);
    } else {
      if (s.streak > 0) pushLog(s, `${d} 任务没完成，连续天数归零（原本 ${s.streak} 天）`);
      s.streak = 0;
    }
    if (s.hard) {
      let l = dayDone(r) ? 0 : MISS_PENALTY * Math.max(0, r.total - r.done.length);
      if (s.penalty && s.penalty.date === d && !s.penalty.done) l += PENALTY_QUEST_COST;
      if (startedOn(s, d) && !r.emergencyDone) l += EMERGENCY_MISS;
      if (l > 0) { s.xp = Math.max(0, s.xp - l); lost += l; pushLog(s, `${d} 困难模式惩罚 −${l} XP`); }
    }
    d = addDays(d, 1);
  }
  const y = s.history[addDays(todayKey, -1)];
  if (s.hard && !dayDone(y)) s.penalty = { date: todayKey, text: PENALTY_TEXT, done: false };
  else s.penalty = null;
  s.lastDay = todayKey;
  const cut = addDays(todayKey, -130);
  for (const k of Object.keys(s.history)) if (k < cut) delete s.history[k];
  return { state: s, lost };
}

function addXp(s, n) {
  const before = levelInfo(s.xp).level;
  s.xp = Math.max(0, s.xp + n);
  const after = levelInfo(s.xp).level;
  if (after > before) pushLog(s, `升级到 LV ${after}（${rankOf(after)}）`);
  return after > before ? after : null;
}
function recOf(s, todayKey) {
  const r = s.history[todayKey] || (s.history[todayKey] = { done: [], total: s.quests.length });
  r.total = s.quests.length;
  return r;
}

/** Mark a verified quest complete. Verified quests cannot be un-ticked. */
export function completeQuest(state, id, todayKey, extra = {}) {
  const s = clone(state);
  const q = s.quests.find((x) => x.id === id);
  if (!q) return { state: s, levelUp: null };
  const r = recOf(s, todayKey);
  if (r.done.includes(id)) return { state: s, levelUp: null };
  Object.assign(r, extra);
  r.done.push(id); s.stats[q.stat]++;
  const levelUp = addXp(s, q.xp);
  pushLog(s, `${q.name} 完成 +${q.xp} XP`);
  if (r.done.length === r.total) pushLog(s, '今天的每日任务全部完成 ✔');
  return { state: s, levelUp };
}

/** Self-checked custom quests only. */
export function toggleQuest(state, id, todayKey) {
  const s = clone(state);
  const q = s.quests.find((x) => x.id === id);
  if (!q || q.type !== 'check') return { state: s, levelUp: null };
  const r = recOf(s, todayKey);
  const i = r.done.indexOf(id);
  let levelUp = null;
  if (i >= 0) { r.done.splice(i, 1); s.stats[q.stat] = Math.max(0, s.stats[q.stat] - 1); addXp(s, -q.xp); }
  else {
    r.done.push(id); s.stats[q.stat]++; levelUp = addXp(s, q.xp);
    if (r.done.length === r.total) pushLog(s, '今天的每日任务全部完成 ✔');
  }
  return { state: s, levelUp };
}

export function recordSteps(state, todayKey, steps, level) {
  const s = clone(state);
  recOf(s, todayKey).steps = steps;
  if (steps >= stepGoal(level)) return completeQuest(s, 'steps', todayKey);
  return { state: s, levelUp: null };
}

/** Returns {state, levelUp, ok}. Over the limit counts as a failed report for the day. */
export function reportScreen(state, todayKey, minutes, dayN, shotUri) {
  const s = clone(state);
  const r = recOf(s, todayKey);
  if (r.done.includes('screen') || r.screenFailed) return { state: s, levelUp: null, ok: false };
  const lim = screenLimit(dayN);
  r.screenMin = minutes; if (shotUri) r.screenShot = shotUri;
  if (minutes <= lim) { const out = completeQuest(s, 'screen', todayKey); return { ...out, ok: true }; }
  r.screenFailed = true;
  pushLog(s, `短视频 ${minutes} 分钟，超过上限 ${lim} 分钟，封印失败`);
  return { state: s, levelUp: null, ok: false };
}

export function addProof(state, todayKey, uri) {
  const s = clone(state);
  s.proofs.unshift({ date: todayKey, t: Date.now(), uri });
  if (s.proofs.length > 90) s.proofs.length = 90;
  return completeQuest(s, 'proof', todayKey);
}

export function completeEmergency(state, todayKey) {
  const s = clone(state);
  const r = recOf(s, todayKey);
  if (r.emergencyDone) return { state: s, levelUp: null };
  r.emergencyDone = true; s.stats.str++;
  pushLog(s, `【紧急任务】完成 +${EMERGENCY_XP} XP`);
  return { state: s, levelUp: addXp(s, EMERGENCY_XP) };
}

export function togglePenalty(state) {
  const s = clone(state);
  if (s.penalty) { s.penalty.done = !s.penalty.done; if (s.penalty.done) pushLog(s, '惩罚任务已完成'); }
  return s;
}

export function addQuest(state, name, xp, stat, todayKey) {
  const s = clone(state);
  const n = String(name).trim().slice(0, 40);
  if (!n) return s;
  s.quests.push({ id: uid(), type: 'check', name: n, xp: Math.min(CUSTOM_MAX_XP, Number(xp) || CUSTOM_MAX_XP), stat });
  if (s.history[todayKey]) s.history[todayKey].total = s.quests.length;
  pushLog(s, `新增自律任务：${n}`);
  return s;
}

export function removeQuest(state, id, todayKey) {
  const s = clone(state);
  const q = s.quests.find((x) => x.id === id);
  if (!q || q.type !== 'check') return s;
  s.quests = s.quests.filter((x) => x.id !== id);
  const r = s.history[todayKey];
  if (r) {
    const i = r.done.indexOf(id);
    if (i >= 0) { r.done.splice(i, 1); s.stats[q.stat] = Math.max(0, s.stats[q.stat] - 1); addXp(s, -q.xp); }
    r.total = s.quests.length;
  }
  return s;
}

export function setHard(state, on) { const s = clone(state); s.hard = on; pushLog(s, on ? '开启困难模式' : '关闭困难模式'); return s; }

export const focusReward = (minutes) => Math.round((minutes / 25) * 15);
/** Free focus session (outside the daily quest). */
export function finishFocus(state, minutes, ok) {
  const s = clone(state);
  let levelUp = null;
  if (ok) {
    s.focusTotal += minutes; s.stats.wil++;
    pushLog(s, `专注 ${minutes} 分钟完成 +${focusReward(minutes)} XP`);
    levelUp = addXp(s, focusReward(minutes));
  } else pushLog(s, `专注 ${minutes} 分钟失败（中途离开）`);
  return { state: s, levelUp };
}

export function restart(state, todayKey) {
  const s = freshState(todayKey, state.seed);
  s.quests = clone(state.quests); s.hard = state.hard;
  s.log = [{ t: Date.now(), m: '重新开始 66 天修炼' }];
  s.uid = state.uid; s.team = state.team || null; // restarting keeps your guild
  return s;
}

/** Streak shown on screen: closed streak plus today if today is already cleared. */
export function shownStreak(s, todayKey) {
  const r = s.history[todayKey];
  return s.streak + (s.quests.length > 0 && dayDone(r) ? 1 : 0);
}

/* ---------- weekly boss ---------- */
export const BOSS_COUNT = 10, BOSS_HP = 28, BOSS_WIN_XP = 100, BOSS_LOSE_XP = 50;
export const weekOf = (dayN) => Math.floor((dayN - 1) / 7);
export const bossIndex = (week) => Math.min(week, BOSS_COUNT - 1);
/** Hits dealt on one day: each completed quest 1, a passed inspection 2. */
export function dayDamage(rec) { return rec ? rec.done.length + (rec.emergencyDone ? 2 : 0) : 0; }
export function weekDamage(state, week) {
  let dmg = 0;
  for (let i = 0; i < 7; i++) dmg += dayDamage(state.history[addDays(state.startDate, week * 7 + i)]);
  return dmg;
}
/** Settle any boss weeks that ended before todayKey. Returns {state, results:[{week, win}]}. */
export function settleBosses(state, todayKey) {
  const s = clone(state);
  s.bosses = s.bosses || {};
  const results = [];
  const doneWeeks = Math.floor(diffDays(s.startDate, todayKey) / 7);
  for (let w = 0; w < doneWeeks; w++) {
    if (s.bosses[w]) continue;
    const win = weekDamage(s, w) >= BOSS_HP;
    s.bosses[w] = win ? 'win' : 'lose';
    if (win) { addXp(s, BOSS_WIN_XP); pushLog(s, `第 ${w + 1} 周 BOSS 讨伐成功 +${BOSS_WIN_XP} XP`); }
    else if (s.hard) { s.xp = Math.max(0, s.xp - BOSS_LOSE_XP); pushLog(s, `第 ${w + 1} 周 BOSS 讨伐失败 −${BOSS_LOSE_XP} XP`); }
    else pushLog(s, `第 ${w + 1} 周 BOSS 讨伐失败`);
    results.push({ week: w, win });
  }
  return { state: s, results };
}

/* ---------- story unlocks ---------- */
export function clearedDays(state) { return Object.values(state.history).filter(dayDone).length; }
/** Episode i is unlocked once i days are cleared and the hero reached that chapter's form. */
export function unlockedEpisodes(state, episodes) {
  const cleared = clearedDays(state), fi = formIndex(levelInfo(state.xp).level);
  let n = 0;
  for (let i = 0; i < episodes.length; i++) { if (i <= cleared && episodes[i].ch - 1 <= fi) n = i + 1; else break; }
  return n;
}
export function setName(state, name) { const s = clone(state); s.name = String(name).trim().slice(0, 12) || '玩家'; return s; }

/* ---------- team (guild) — local side only; network code lives in guild.js ---------- */
export function setTeam(state, team) {
  const s = clone(state);
  if (team) { s.team = { claimed: {}, ...(s.team || {}), ...team }; pushLog(s, `加入公会「${team.name}」`); }
  else { if (s.team) pushLog(s, `离开公会「${s.team.name}」`); s.team = null; }
  return s;
}
export function ensureUid(state, makeUid) {
  if (state.uid) return state;
  const s = clone(state); s.uid = makeUid(); return s;
}
/** Reward for a defeated guild boss, once per calendar week. */
export function claimGuildReward(state, wk, xp) {
  if (!state.team || (state.team.claimed || {})[wk]) return { state, levelUp: null, ok: false };
  const s = clone(state);
  s.team.claimed = { ...(s.team.claimed || {}), [wk]: true };
  const levelUp = addXp(s, xp);
  pushLog(s, `公会 BOSS 讨伐成功 +${xp} XP`);
  return { state: s, levelUp, ok: true };
}
