// Guild tests. Pure logic always; REST flow against a Firestore (emulator or real) when FS_HOST/FS_PROJECT given.
// Run: node tests/run-guild.mjs  (it copies sources to .mjs first)
import * as L from './build/logic.mjs';
import * as G from './build/guild.mjs';
import assert from 'node:assert/strict';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

ok(G.weekKey('2026-12-11') === '2026-12-07', 'Fri → Mon ' + G.weekKey('2026-12-11'));
ok(G.weekKey('2026-12-07') === '2026-12-07', 'Mon stays');
ok(G.weekKey('2026-12-13') === '2026-12-07', 'Sun → Mon');
ok(G.validCode(G.makeCode()), 'code valid');
ok(!G.validCode('ABC0O1'), 'ambiguous rejected');
ok(G.normCode(' abc-def ') === 'ABCDEF', 'normalised');
ok(/^[a-z0-9]{16}$/.test(G.makeUid()), 'uid shape');
const enc = G.toFields({ a: 'x', b: 3, c: 1.5, d: true });
ok(JSON.stringify(G.fromFields(enc)) === JSON.stringify({ a: 'x', b: 3, c: 1.5, d: true }), 'fields round trip');

let s = L.freshState('2026-12-07', 'seed'); s.name = '阿斯顿';
s.history['2026-12-07'] = { done: ['workout', 'steps'], total: 5, emergencyDone: true };
s.history['2026-12-06'] = { done: ['workout'], total: 5 }; // previous week, must not count
s.history['2026-12-08'] = { done: ['workout', 'steps', 'proof'], total: 5, screenMin: 25 };
const snap = G.memberSnapshot(s, '2026-12-08', 1);
ok(snap.wkDmg === 2 + 2 + 3, 'week damage ' + snap.wkDmg);
ok(snap.done === 3 && snap.total === s.quests.length, 'today progress');
ok(!('screenMin' in snap) && !JSON.stringify(snap).includes('uri'), 'no private data');
const v = G.guildView([{ name: 'A', xp: 10, wk: '2026-12-07', wkDmg: 20, day: '2026-12-08', done: 2 }, { name: 'B', xp: 50, wk: '2026-11-30', wkDmg: 99, day: '2026-12-01', done: 5 }], '2026-12-08');
ok(v.list[0].name === 'B' && v.list[0].weekDmg === 0 && v.list[0].doneToday === 0, 'stale week/day ignored');
ok(v.hp === 50 && v.dmg === 20 && v.left === 30 && !v.defeated, 'boss hp');

if (process.env.FS_PROJECT) {
  const cfg = { projectId: process.env.FS_PROJECT, apiKey: process.env.FS_KEY || '', host: process.env.FS_HOST || '' };
  const api = G.client(cfg);
  const u1 = G.makeUid(), u2 = G.makeUid();
  const g = await G.createGuild(api, '测试公会', u1, snap);
  ok(G.validCode(g.code), 'created ' + g.code);
  const j = await G.joinGuild(api, g.code.toLowerCase(), u2, { ...snap, name: '朋友', xp: 999, level: 5, form: 'D' });
  ok(j.name === '测试公会', 'joined');
  let ms = await api.listMembers(g.code);
  ok(ms.length === 2, 'two members');
  const view = G.guildView(ms, '2026-12-08');
  ok(view.list[0].name === '朋友' && view.dmg === 14 && view.hp === 50, 'ranking + boss from server');
  await api.putMember(g.code, u1, { ...snap, done: 5 });
  ms = await api.listMembers(g.code);
  ok(ms.find((m) => m._id === u1).done === 5, 'update');
  await assert.rejects(G.joinGuild(api, 'ZZZZZZ', u2, snap), (e) => e.code === 'not_found'); n++;
  await assert.rejects(api.createGuild(g.code, 'x', u1), (e) => e.code === 'exists'); n++;
  // rules: bad data / private fields / listing all guilds must be refused
  await assert.rejects(api.putMember(g.code, u1, { ...snap, screenMin: 30 }), (e) => e.code === 'denied'); n++;
  await assert.rejects(api.putMember(g.code, u1, { ...snap, level: -1 }), (e) => e.code === 'denied'); n++;
  await assert.rejects(api.putMember('ABCDEF', u1, snap), (e) => e.code === 'denied'); n++;
  const base = `${cfg.host || 'https://firestore.googleapis.com'}/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const lr = await fetch(base + '/guilds' + (cfg.apiKey ? '?key=' + cfg.apiKey : ''));
  ok(lr.status === 403, 'listing guilds refused: ' + lr.status);
  await api.removeMember(g.code, u2);
  ms = await api.listMembers(g.code);
  ok(ms.length === 1, 'left');
  await api.removeMember(g.code, u1);
  console.log('REST flow OK on', cfg.host || 'firestore.googleapis.com', 'guild', g.code);
}
console.log('PASS', n);
