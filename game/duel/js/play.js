// 剧情播放器：对白、镜头、姿势、打到一半的事件、章节和存档
import * as T from 'three';
import {MAIN,ROUTE,ENDS,VOICE} from './story.js';
import {toArr} from './fighter.js';
import {full,KIT} from './kit.js';
import {CAST,IDS} from './cast.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),$=i=>document.getElementById(i),KEY='ame_save1';
export const save=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}d={ch:0,bond:{},ends:{},rt:{},...d};return{d,put(){try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}}}})();
// 说话时的站姿：武器放低，不是打斗的架势
const REST={lh:0,hy:.885,hz:0,hx:0,tw:-16,lean:0,rz:-.10,lz:.10,ry:0,ly:0,roll:0,phi:-74,r:.42,sx:-.24,th:-66,ax:.27,ay:.84,az:.05,hp:4};
const TALK={sword:{},axe:{phi:-66,th:-40},great:{phi:-64,th:-52},dark:{phi:-60,th:-58},dual:{phi:-70,th:-50,ax:.27,ay:.88,az:.02},dag:{phi:-70,th:-56,ax:.26,ay:.86},umb:{phi:-74,th:-64},iai:{},spear:{phi:-12,r:.40,sx:-.26,th:88},scythe:{phi:-16,r:.40,sx:-.28,th:94}};
const POSES={talk:{},kneel:{hy:.43,hz:-.04,lean:30,tw:-16,hp:20,rz:-.34,lz:.30,phi:-62,r:.42,th:-46,sx:-.2,ax:.2,ay:.62,az:.34},point:{hy:.84,rz:-.24,lz:.2,phi:-2,r:.52,th:2,tw:10,lean:4}};
const poseOf=(q,n)=>toArr(full(q.w,{...REST,...(TALK[q.w]||{}),...(n==='talk'?{}:POSES[n])}));
const CN='一二三四五六七八九十';
export function player(M){
 let run=null,skip=0,next=null,typing=null,tok=0;const box=$('scene'),nar=$('scn'),tx=$('sct'),nm=$('scm'),im=$('sci'),qs=$('scq');
 const X={on:null,get need(){return X.on?X.on.F.rule.need:2}};
 const by=id=>M.pl.find(q=>q.c===id);
 // 镜头：说话的人给特写，慢慢推近
 const close=(q,near=0)=>{const t0=M.st.t;return()=>{const f=q.f,k=f.k,h=f.rig?f.rig.b[5].getWorldPosition(V()).y:1.4,x=f.root.position.x,u=Math.min(1,(M.st.t-t0)/6)*.12;return{p:V(x+f.face*(.62-near*.1),h+.02,(2.05-near*.4-u)*(k>1.05?1.12:1)),l:V(x+f.face*.14,h-.10*k,0),ox:f.face*.10,oy:.02,k:.13}}};
 const wide=()=>{const t0=M.st.t;return()=>{const u=Math.min(1,(M.st.t-t0)/8);return{p:V(-.5+u*.6,1.02,5.0-u*.5),l:V(0,.98,0),oy:.05,k:.08}}};
 const wait=ms=>new Promise(r=>setTimeout(r,skip?0:ms));
 const tap=()=>new Promise(r=>{if(skip)return r();next=()=>{next=null;r()}});
 const type=async(el,s,me)=>{el.textContent='';if(skip||M.calm){el.textContent=s;return}let done=0;typing=()=>{done=1};for(let i=1;i<=s.length&&!done&&!skip&&me===tok;i++){el.textContent=s.slice(0,i);await new Promise(r=>setTimeout(r,'，。！？…—'.includes(s[i-1])?90:30))}typing=null;if(me===tok)el.textContent=s};
 const act=()=>{if(typing)typing();else if(next)next()};
 box.addEventListener('click',e=>{M.S.unlock();if(e.target.closest('button'))return;act()});$('sck').onclick=()=>{M.S.unlock();skip=1;act();if(next)next()};
 addEventListener('keydown',e=>{if(M.scr!=='scene'||e.repeat||e.target.tagName==='BUTTON')return;if(['Enter',' ','j','J'].includes(e.key)){e.preventDefault();act()}});
 const ask=opts=>new Promise(r=>{skip=0;qs.innerHTML='';qs.hidden=false;opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o.t;if(o.off)b.disabled=true;b.onclick=()=>{M.S.unlock();M.S.spec();qs.hidden=true;r(i)};qs.append(b)})});
 const apply=(q,d)=>{if(!d)return;if(d.mp)q.mp=Math.min(100,q.mp+d.mp);if(d.heal)q.hp=Math.min(100,q.hp+d.heal);for(const k of['pw','df','rg','hr'])if(d[k])q[k]=d[k]};
 const doIt=d=>{if(!d)return;if(d.st)M.st.set(d.st);if(d.dark)X.dk=d.dark?240:0;if(d.hard&&X.on)M.g.hard=Math.min(2,M.g.hard+1);apply(M.pl[1],d);apply(M.pl[0],d.me);M.hud();if(d.note)M.note(d.note,1300)};
 // 播一段
 X.play=async(L,carry)=>{const me=++tok;skip=0;M.go('scene');box.hidden=false;qs.hidden=true;$('sck').hidden=false;const out=carry||{};M.shot(wide());
  const run=async L=>{for(const l of L){if(me!==tok)return;const[k,s,e]=l;
   if(k==='n'){nar.hidden=false;$('scd').hidden=true;await type($('scx'),s,me);await tap();if(me!==tok)return;nar.hidden=true}
   else if(k==='st')M.st.set(s);
   else if(k==='pose'){const q=by(s);if(q)q.hold=poseOf(q,e)}
   else if(k==='fx'){if(!skip){if(s==='flash'){M.st.flash(0xffffff,M.calm?.2:1);M.S.clang()}else if(s==='boom'){M.st.flash(0xfff0d0,M.calm?.2:1);M.E.shake=M.calm?0:1.6;M.S.slam()}else if(s==='quake'){M.E.shake=M.calm?0:1.2;M.S.quake()}await wait(500)}}
   else if(k==='wide'){M.shot(wide());$('scd').hidden=true;await wait(1100)}
   else if(k==='q'){$('scd').hidden=false;const i=await ask(s.map(o=>({t:o[0]})));if(me!==tok)return;const o=s[i];out.pick=o[1];if(o[1]){out.bond=out.bond||{};out.bond[o[1]]=o[2]}if(o[4])out.fx=o[4];await run(o[3]||[])}
   else if(k==='end'){const n=Object.values(save.d.bond).reduce((a,b)=>a+b,0),ks=['cut','take','all'],i=await ask(ks.map(k=>({t:ENDS[k].q+(k==='all'&&n<3?'（朋友还不够，要三个）':''),off:k==='all'&&n<3})));out.end=ks[i]}
   else{const q=by(k);$('scd').hidden=false;nm.textContent=k==='xuan'&&out.tru?'无雨':KIT[k].name;nm.style.color='#'+KIT[k].col2.toString(16).padStart(6,'0');im.src='./art/fc_'+k+'.jpg';
    for(const p of M.pl)p.em=0;if(q){q.em=e||0;if(X.cl!==k||M.calm)M.shot(close(q,e?1:0));X.cl=k;if(!skip)M.S.voice('sc',CAST[k].v+(e==='angry'?2:e==='sad'?3:0),3,{rate:CAST[k].vr||1,v:.34})}else X.cl=null;M.talk(q?{q,on:1}:null);await type(tx,s,me);M.talk(null);await tap()}}};
  await run(L);if(me!==tok)return null;M.talk(null);box.hidden=true;X.cl=null;for(const p of M.pl)p.em=0;return out};
 // 两个人就位
 const setUp=async(F)=>{$('ld').hidden=false;await Promise.all([M.ensure(F.me),M.ensure(F.op)]).catch(()=>{});$('ld').hidden=true;M.st.set(F.st);M.cast(F.me,F.op);M.g.mode='stand';M.pl.forEach((q,i)=>{q.f.x=(i?1:-1)*.98;q.f.px=q.f.x;q.hold=poseOf(q,'talk');q.f.pose=q.hold.slice();q.f.snap()})};
 const fight=F=>new Promise(r=>{for(const q of M.pl)q.hold=null;M.shot(null);M.me0();M.cast(F.me,F.op);X.on={F,r,ev:F.ev.map(e=>({...e})),rd:0,t:0,q:[]};const R=F.rule;M.g.mode='fight';M.g.hard=Math.max(0,F.hard-(F.ez||0));X.dk=0;rule(1);doIt(F.fx&&{me:F.fx.me,...F.fx.op});for(const i of[0,1])$('w'+i).className='wn n'+R.need;document.body.classList.add('sty');M.go('fight');M.note(R.note&&R.note.length<9?R.note:'いざ、勝負！',1900);if(R.note)setTimeout(()=>say(null,R.note),900);M.hud()});
 const rule=first=>{const R=X.on.F.rule,ez=X.on.F.ez||0;M.pl.forEach((q,i)=>{if(R.hp)q.hp=R.hp[i];if(first){if(R.pw)q.pw=R.pw[i];if(ez){if(i)q.pw*=ez>1?.5:.7;else q.df=ez>1?1.7:1.3}}})};
 // 打斗中的插话
 const sb=$('say');const say=(k,s,big)=>{clearTimeout(sb.t);sb.hidden=false;sb.className=big?'big':'';$('syi').hidden=!k;if(k)$('syi').src='./art/fc_'+k+'.jpg';$('syn').textContent=k?KIT[k].name:'';$('syt').textContent=s;sb.t=setTimeout(()=>{sb.hidden=true;const o=X.on;if(o&&o.q.length)say(...o.q.shift())},big?2300:2600)};
 X.tick=()=>{const o=X.on;if(!o||M.scr!=='fight')return;const[a,b]=M.pl,g=M.g;if(X.dk>0)M.st.dark(3);
  if(g.cine>0)return;if(X.cz){X.cz=0;M.shot(null);M.talk(null)}if(M.over)return;o.t++;for(const q of M.pl){if(q.rg&&!q.ko)q.mp=Math.min(100,q.mp+q.rg);if(q.hr&&!q.ko&&o.t%50===0&&q.hp>0&&q.hp<100){q.hp=Math.min(100,q.hp+q.hr);M.hud()}}if(o.t%20===0)M.hud();
  if(g.sup||g.cuts||g.stop||a.ko||b.ko||a.hp<=0||b.hp<=0)return;
  for(const e of o.ev){if(e.done)continue;if(e.r1&&o.rd<1||e.r0&&o.rd>0)continue;const full=o.F.rule.hp;const hit=e.o!==undefined?b.hp<=e.o:e.m!==undefined?a.hp<=e.m:e.t!==undefined?o.t>=e.t*60:e.r!==undefined?o.rd>=e.r:0;if(!hit)continue;const w=e.who==='me'?a:b;if(e.cut&&(!w.ground||w.st==='hit'&&w.t<6))continue;e.done=1;fire(e,w);break}};
 const fire=(e,w)=>{const o=X.on;let S=e.say.slice(),d=e.do;if(e.bond){const L=Object.keys(VOICE).filter(k=>save.d.bond[k]);S=L.map(k=>[k,VOICE[k]]);d={...d,me:{mp:100,heal:Math.max(10,L.length*12)}};if(!L.length){S=[['bai','还没完……我自己来！','angry']];d.note='不肯倒下'}}
  if(e.cut){M.g.cine=88;X.cz=1;w.em=(S[0]&&S[0][2])||'angry';M.shot(close(w,1));M.talk({q:w,on:1});M.S.power();M.st.flash(w.K.col,M.calm?.2:.6);M.glow(w)}
  if(S.length){const[k,s]=S[0];say(k,s,e.cut);o.q=S.slice(1).map(l=>[l[0],l[1],0]);if(!e.cut)M.S.voice('sc',CAST[k].v+1,2,{rate:CAST[k].vr||1,v:.4})}doIt(d);setTimeout(()=>{w.em=0},2200)};
 // 一局结束：i 赢的人。回传 1 表示还要打下一局
 X.round=()=>{const o=X.on;o.rd++;rule(0);o.t=0;M.hud()};
 X.done=i=>{const o=X.on;X.on=null;X.dk=0;document.body.classList.remove('sty');sb.hidden=true;o.r(i)};
 X.leave=()=>{tok++;X.on=null;X.dk=0;X.cz=0;next=null;typing=null;box.hidden=true;sb.hidden=true;nar.hidden=true;$('ld').hidden=true;document.body.classList.remove('sty');for(const i of[0,1])$('w'+i).className='wn';M.shot(null);M.talk(null);for(const q of M.pl||[]){q.hold=null;q.em=0}};
 const sheet=(t,m,bs)=>new Promise(r=>{M.go('st');$('stt').textContent=t;$('stm').textContent=m;const n=$('stb');n.innerHTML='';bs.forEach(([l,c],i)=>{const b=document.createElement('button');b.textContent=l;b.className=c||'';b.onclick=()=>{M.S.unlock();r(i)};n.append(b)})});
 // 打一场：前面的对白 → 打 → 输了可以重来
 const battle=async(F)=>{const my=++X.job;await setUp(F);if(my!==X.job)return null;const pre=await X.play(F.pre);if(!pre||my!==X.job)return null;let ez=0;
  for(;;){const i=await fight({...F,fx:pre.fx,ez});if(my!==X.job)return null;if(i===0)break;const k=await sheet('败北','输了不要紧，'+KIT[F.op].name+'还在等你。',[['再试一次','red'],['调容易一点再打'],['离开','lk']]);if(my!==X.job)return null;if(k===2){X.home();return null}if(k===1)ez=Math.min(2,ez+1)}
  if(pre.bond)Object.assign(save.d.bond,pre.bond);
  M.pl.forEach((q,i)=>{q.reset();q.f.x=(i?1:-1)*.98;q.f.px=q.f.x;q.hold=poseOf(q,'talk')});M.g.mode='stand';M.g.wave=null;M.st.set(F.st);const o=F.win.length?await X.play(F.win):{};if(!o||my!==X.job)return null;if(o.bond)Object.assign(save.d.bond,o.bond);save.put();return o};
 X.job=0;X.home=()=>{X.leave();X.job++;M.quit()};
 X.main=async n=>{for(;n<MAIN.length;n++){const F=MAIN[n];const o=await battle({...F,pre:[['n','第'+CN[n]+'章\n'+F.t],...F.pre]});if(!o)return;save.d.ch=Math.max(save.d.ch,n+1);save.put();if(o.end){const E=ENDS[o.end];const z=await X.play(E.l,{tru:1});if(!z)return;save.d.ends[o.end]=1;save.put();const k=await sheet('全剧终','结局「'+E.n+'」达成。已经收集 '+Object.keys(save.d.ends).length+' / 3 个结局。'+(save.d.ends.all?'':'对大家好一点，会有不一样的结局。'),[['看其他人的故事','red'],['回主画面']]);X.leave();k?X.home():X.routes();return}
   const my=X.job,k=await sheet('第'+CN[n]+'章　完','下一章：'+MAIN[n+1].t,[['继续','red'],['回章节目录'],['回主画面','lk']]);if(my!==X.job)return;if(k===1){X.leave();return X.story()}if(k===2)return X.home()}};
 X.route=async id=>{const R=ROUTE[id];let n=save.d['p_'+id]||0;if(n>=R.f.length)n=0;const my=X.job;if(!n){await setUp({me:id,op:R.f[0].op,st:R.f[0].st});if(my!==X.job)return;const z=await X.play([['n',KIT[id].name+'\n「'+R.t+'」'],...R.intro]);if(!z)return}
  for(;n<R.f.length;n++){const o=await battle({...R.f[n],me:id});if(!o)return;save.d['p_'+id]=n+1;save.put()}
  const z=await X.play(R.end);if(!z)return;save.d.rt[id]=1;save.d['p_'+id]=0;save.put();const c=Object.keys(save.d.rt).length,k=await sheet(KIT[id].name+'　完','已经看完 '+c+' / '+Object.keys(ROUTE).length+' 个人的故事。',[['看下一个人','red'],['回主画面']]);X.leave();k?X.home():X.routes()};
 // 章节目录
 X.story=()=>{M.go('story');const d=save.d;$('stl').innerHTML=MAIN.map((c,i)=>{const ok=i<=d.ch;return`<button class="card${i===Math.min(d.ch,MAIN.length-1)?' on':''}" data-n="${i}" ${ok?'':'disabled'}><img src="./art/${ok?'fc_'+c.op:'th_rand'}.jpg" alt="" draggable="false"><b>${ok?c.t:'？？？'}</b><span>第${CN[i]}章${ok?'　对 '+KIT[c.op].name:''}</span>${i<d.ch?'<em>过</em>':''}</button>`}).join('')+`<div class="card end"><b>结局</b><span>${['cut','take','all'].map(k=>d.ends[k]?ENDS[k].n:'？').join('　')}</span></div>`;$('stgo').textContent=d.ch?d.ch>=MAIN.length?'从最后一章再选一次':'继续第'+CN[d.ch]+'章':'开始'};
 $('stl').onclick=e=>{const b=e.target.closest('button');if(b){M.S.unlock();X.main(+b.dataset.n)}};$('stgo').onclick=()=>{M.S.unlock();X.main(Math.min(save.d.ch,MAIN.length-1))};$('stx').onclick=()=>X.home();
 X.routes=()=>{X.leave();M.pick('route')};X.locked=id=>id==='bai'?'主线':id==='xuan'&&!Object.keys(save.d.ends).length?'锁':save.d.rt[id]?'完':'';X.IDS=IDS;X.save=save;X.poseOf=poseOf;return X}
