import * as L from './logic.mjs';
import assert from 'node:assert/strict';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++};
const D1='2026-12-11', D2='2026-12-12', D3='2026-12-13';
let s=L.freshState(D1,'seedA');
ok(s.quests.map(q=>q.type).join()==='workout,steps,photo,timer,screen','5 verified core quests');
// verified quests cannot be hand-toggled
ok(L.toggleQuest(s,'workout',D1).state.xp===0,'cannot tick workout by hand');
// workout
let r=L.completeQuest(s,'workout',D1); s=r.state; ok(s.xp===40,'workout +40');
ok(L.completeQuest(s,'workout',D1).state.xp===40,'no double reward');
// steps
s=L.recordSteps(s,D1,5999,1).state; ok(!s.history[D1].done.includes('steps')&&s.history[D1].steps===5999,'below goal not done');
s=L.recordSteps(s,D1,6000,1).state; ok(s.history[D1].done.includes('steps')&&s.xp===70,'steps auto complete');
// photo
s=L.addProof(s,D1,'file://p.jpg').state; ok(s.proofs.length===1&&s.xp===80,'proof');
// screen limit day1 = 60
let sr=L.reportScreen(s,D1,61,1); ok(!sr.ok && sr.state.history[D1].screenFailed,'over limit fails');
ok(!L.reportScreen(sr.state,D1,10,1).ok,'cannot retry after failing');
sr=L.reportScreen(s,D1,60,1); ok(sr.ok && sr.state.xp===110,'within limit ok'); s=sr.state;
s=L.completeQuest(s,'focus',D1).state; ok(L.dayDone(s.history[D1]) && s.xp===140,'all 5 done =140');
ok(L.screenLimit(1)===60&&L.screenLimit(11)===45&&L.screenLimit(26)===30&&L.screenLimit(46)===15&&L.screenLimit(66)===10,'screen limits');
ok(L.workoutReps(1)===10&&L.workoutReps(5)===15&&L.workoutReps(50)===100,'reps scale');
// emergency
const at=L.emergencyMinute(D2,'seedA'); ok(at>=600&&at<1250,'emergency between 10:00 and 20:50: '+at);
ok(L.emergencyMinute(D2,'seedA')===at,'stable per day');
ok(L.emergencyStatus(s,D2,at-1)==='pending'&&L.emergencyStatus(s,D2,at)==='active'&&L.emergencyStatus(s,D2,at+10)==='expired','status window');
// settle: day1 cleared, no emergency penalty on start day
r=L.settle(s,D2); s=r.state; ok(r.lost===0&&s.streak===1,'day1 cleared, no penalty: '+r.lost);
s=L.completeEmergency(s,D2).state; ok(s.xp===180&&L.emergencyStatus(s,D2,at+100)==='done','emergency +40');
// day2 nothing else -> 5 missed*20 = 100, emergency done
r=L.settle(s,D3); ok(r.lost===100&&r.state.penalty,'day2 penalty 100: '+r.lost);
// day3 skipped entirely, emergency missed too, penalty quest missed: 100+30+20
r=L.settle(r.state,'2026-12-14'); ok(r.lost===150,'day3 penalty 150: '+r.lost);
// custom quests capped at 10 XP, removable; core not removable
let c=L.addQuest(L.freshState(D1),'冥想',50,'wil',D1); ok(c.quests[5].xp===10&&c.quests[5].type==='check','custom capped 10');
ok(L.removeQuest(c,'workout',D1).quests.length===6,'core not removable');
// migration from v1
const v1={v:1,startDate:D1,lastDay:D1,xp:300,streak:2,best:2,hard:true,focusTotal:0,stats:{str:1,int:0,wil:0,vit:0},quests:[{id:'a',name:'x',xp:20,stat:'str'}],history:{[D1]:{done:['a'],total:1}},penalty:null,log:[]};
const m=L.migrate(v1,D1); ok(L.isValid(m)&&m.xp===300&&m.quests.length===5&&m.history[D1].done.length===0,'migrate keeps xp, resets today');
// PROPERTY
for(let run=0;run<3000;run++){
  let st=L.freshState(D1,'s'+run),day=D1;
  for(let step=0;step<60;step++){
    const x=Math.random(), lv=L.levelInfo(st.xp).level, dn=L.diffDays(st.startDate,day)+1;
    if(x<.15) st=L.completeQuest(st,['workout','focus'][step%2],day).state;
    else if(x<.25) st=L.recordSteps(st,day,Math.floor(Math.random()*15000),lv).state;
    else if(x<.32) st=L.addProof(st,day,'u').state;
    else if(x<.40) st=L.reportScreen(st,day,Math.floor(Math.random()*90),dn).state;
    else if(x<.48) st=L.completeEmergency(st,day).state;
    else if(x<.6){day=L.addDays(day,1+Math.floor(Math.random()*3));st=L.settle(st,day).state}
    else if(x<.66) st=L.togglePenalty(st);
    else if(x<.70) st=L.setHard(st,!st.hard);
    else if(x<.76) st=L.addQuest(st,'q'+step,50,'wil',day);
    else if(x<.82){const cq=st.quests.find(q=>q.type==='check'); if(cq) st=L.toggleQuest(st,cq.id,day).state;}
    else if(x<.86){const cq=st.quests.find(q=>q.type==='check'); if(cq) st=L.removeQuest(st,cq.id,day);}
    else st=L.finishFocus(st,[25,50,90][step%3],Math.random()<.5).state;
    assert.ok(st.xp>=0&&Number.isFinite(st.xp),'xp>=0');
    assert.ok(Object.values(st.stats).every(v=>v>=0),'stats>=0');
    assert.ok(st.quests.filter(q=>q.type!=='check').length===5,'core intact');
    const rec=st.history[day]; if(rec){ assert.ok(rec.done.every(id=>st.quests.some(q=>q.id===id)),'done ids exist'); assert.ok(new Set(rec.done).size===rec.done.length,'no duplicate done'); assert.ok(!(rec.screenFailed&&rec.done.includes('screen')),'screen fail xor done'); }
    assert.ok(L.isValid(st));
  }
}
console.log('PASS',n,'checks + 3000 random runs x 60 steps');
