import * as L from './logic.mjs';
import { EPISODES, BOSSES, heroLine } from './story.mjs';
import assert from 'node:assert/strict';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++};
ok(BOSSES.length===L.BOSS_COUNT,'10 bosses'); ok(EPISODES.length>=28,'episodes '+EPISODES.length);
let s=L.freshState('2026-12-01','x');
ok(L.unlockedEpisodes(s,EPISODES)===1,'ep1 free at start');
// clear 3 days fully
for(let i=0;i<3;i++){const d=L.addDays('2026-12-01',i); s.history[d]={done:s.quests.map(q=>q.id),total:5};}
ok(L.clearedDays(s)===3,'3 cleared'); ok(L.unlockedEpisodes(s,EPISODES)===4,'eps 1-4: '+L.unlockedEpisodes(s,EPISODES));
for(let i=3;i<12;i++){const d=L.addDays('2026-12-01',i); s.history[d]={done:s.quests.map(q=>q.id),total:5};}
ok(L.unlockedEpisodes(s,EPISODES)===5,'chapter 2 gated by form at LV1: '+L.unlockedEpisodes(s,EPISODES));
s.xp=720; ok(L.unlockedEpisodes(s,EPISODES)===10,'LV5 opens chapter 2: '+L.unlockedEpisodes(s,EPISODES));
// boss: week 0 = days 1-7, 7 days*5=35 >= 28 win
let b=L.settleBosses(s,'2026-12-08'); ok(b.results.length===1&&b.results[0].win&&b.state.xp===820,'week1 win +100');
ok(L.settleBosses(b.state,'2026-12-08').results.length===0,'not settled twice');
let s2=L.freshState('2026-12-01','x'); s2.xp=60; s2.history['2026-12-02']={done:['workout'],total:5,emergencyDone:true};
ok(L.weekDamage(s2,0)===3,'damage 1+2');
b=L.settleBosses(s2,'2026-12-08'); ok(!b.results[0].win&&b.state.xp===10,'lose -50');
ok(L.settleBosses(s2,'2026-12-07').results.length===0,'week not over yet');
ok(L.bossIndex(15)===9,'boss index capped');
ok(typeof heroLine({doneCount:5,total:5,streak:8,penalty:false,hour:12,emergencyActive:false,name:'A'})==='string','hero line');
ok(L.setName(s,'  阿斯顿超级长的名字不会全部显示  ').name.length===12,'name trimmed');
// all episode lines reference valid cast
import { CAST } from './story.mjs';
ok(EPISODES.every(e=>e.lines.every(([w,t])=>CAST[w]&&t.length>0)),'cast valid');
console.log('PASS',n);
