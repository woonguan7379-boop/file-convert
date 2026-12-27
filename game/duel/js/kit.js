// 两个角色的所有数据。时间单位是帧，60 帧等于 1 秒；距离单位是米
import {MO,COL} from './mocap.js';
import {kits} from './kits.js';
import {MOVES as M,CLASH as C0,REACT as R0,BASE,GUARD} from './moves.js';
const k=(f,p)=>({f,p});
// 把旧动作压到格斗游戏的速度，map 是 [旧帧,新帧]
const warp=(d,map)=>{const at=f=>{for(let i=1;i<map.length;i++)if(f<=map[i][0]){const[a,b]=map[i-1],[c,e]=map[i];return Math.round(b+(f-a)*(e-b)/(c-a))}return map[map.length-1][1]};let last=0;return{hit:at(d.hit),end:at(d.end),ang:d.ang,keys:d.keys.map(q=>{let f=at(q.f);if(f<=last)f=last+1;last=f;return{f,p:{...q.p}}})}};
const mv=(d,o)=>({act:3,stop:4,stun:17,bstun:12,kn:.05,go:.3,dmg:5,lvl:'mid',p:0,...d,...o});
// 真人感动作：map 是 [游戏第几帧, 动作来源, 来源第几帧]，中间自动补
const mo=(end,map,x)=>{const keys=[];for(let i=1;i<map.length;i++){const[a,c,s]=map[i-1],[b,c2,e]=map[i];if(c!==c2)continue;for(let f=Math.max(a+(i>1&&map[i-2][1]===c?1:0),2);f<=b;f++){const u=s+(e-s)*(f-a)/(b-a),M0=MO[c],j=Math.min(M0.length-2,Math.floor(u)),w=u-j,p={lh:0,...x};COL.forEach((n,q)=>p[n]=M0[j][q]+(M0[j+1][q]-M0[j][q])*w);if(keys.length&&keys[keys.length-1].f>=f)continue;keys.push({f,p})}}
 // 换来源时角度接近着接上，不多转一圈
 for(let i=1;i<keys.length;i++)for(const n of['th','phi','tw','roll','pt'])keys[i].p[n]-=360*Math.round((keys[i].p[n]-keys[i-1].p[n])/360);
 keys.push({f:end,p:{}});return{end,keys,mo:1}};
export const STOP={sword:{L:3,H:6},axe:{L:6,H:13},clash:9,ko:[14,10,6]}; // 停顿定死，页面不能改
// 蹲、挡、跳的姿势
export const POSE={
 sword:{crouch:{hy:.5,hz:-.06,lean:20,tw:-34,rz:-.46,lz:.36,phi:-22,r:.34,sx:-.06,th:24,ax:.2,ay:1.1,az:.36},
  block:{phi:6,r:.36,sx:-.04,th:84,roll:-22,tw:-18,lean:-4,hy:.75,hz:-.08,ax:.1,ay:1.28,az:.34},
  cblock:{hy:.48,hz:-.08,lean:10,tw:-16,rz:-.46,lz:.36,phi:4,r:.36,sx:-.04,th:84,roll:-22,ax:.12,ay:1.2,az:.36},
  rise:{lh:0,hy:.86,lean:10,tw:-30,rz:-.3,ry:.12,lz:.24,ly:.36,phi:62,r:.3,sx:-.2,th:20,ax:.4,ay:1.3,az:.1},fall:{lh:0,hy:.8,lean:14,tw:-30,rz:-.32,ry:.3,lz:.16,ly:.12,phi:70,r:.32,sx:-.2,th:30,ax:.42,ay:1.42,az:.1}},
 axe:{crouch:{lh:1,lg:-.24,hy:.52,hz:-.04,lean:24,tw:-24,rz:-.48,lz:.36,phi:10,r:.26,sx:-.16,th:128},
  block:{lh:1,lg:.5,phi:30,r:.38,sx:-.12,th:74,roll:-30,tw:-6,lean:-3,hy:.76,hz:-.08},
  cblock:{lh:1,lg:.5,hy:.5,hz:-.06,lean:10,tw:-6,rz:-.48,lz:.36,phi:24,r:.4,sx:-.12,th:74,roll:-30},
  rise:{lh:1,lg:-.24,hy:.86,lean:14,tw:-26,rz:-.3,ry:.14,lz:.26,ly:.34,phi:50,r:.28,sx:-.16,th:140},fall:{lh:1,lg:-.24,hy:.8,lean:18,tw:-26,rz:-.3,ry:.3,lz:.16,ly:.12,phi:60,r:.3,sx:-.16,th:150}}};
const CS=POSE.sword.crouch,CA=POSE.axe.crouch,AS={rz:-.34,ry:.34,lz:.2,ly:.16},A2={lh:1,lg:.2,...AS};
const Hs=M.sword.h,Ha=M.axe.h;
const high=(c,n)=>({...c,keys:c.keys.map(q=>q.p&&q.p.py>0?{...q,p:{...q.p,py:q.p.py*n}}:q)});
let CHARGE0,MOVES0;
export const KIT={
 sword:{name:'白笠',col:0xff2a14,col2:0xffb09a,walk:.036,back:.028,jump:.047,stride:.2,rad:.34,
  // 轻：一直按会接三下，突刺、上撩、转身斩
  L:[mv({...mo(27,[[2,'A',5],[7,'A',15],[14,'A',25]]),hit:7,ang:30},{go:.42,dmg:4,tr:5}),
     mv({...mo(30,[[2,'B',4],[8,'B',15],[15,'B',26]]),hit:8,ang:-4},{go:.3,dmg:4,tr:5,stun:20}),
     mv({...mo(38,[[2,'C',29],[11,'C',40],[21,'C',54]]),hit:11,ang:-50},{go:.5,dmg:7,tr:6,kn:.11,stun:22,re:'push'})],
  // 必杀技一：穿过对手的突进斩
  S1:mv({...mo(40,[[2,'D',5],[10,'D',14],[15,'D',19],[25,'D',32]]),hit:15,ang:6},{name:'穿雨',from:10,act:8,mv:[8,17],go:2.5,thru:1,dmg:16,p:1,sp:1,tr:8,kn:.02,stun:32,bstun:20,re:'push'}),
  // 必杀技二：转着往上升，连打三下
  S2:mv({hit:8,end:56,ang:70,keys:[k(4,{phi:-70,r:.42,th:-90,roll:60,tw:-50,lean:30,hy:.42,spin:-40}),k(8,{phi:4,r:.56,th:12,roll:62,tw:14,lean:6,hy:.74,spin:360,py:.12,lz:.4}),k(14,{phi:14,r:.56,th:24,roll:58,tw:10,lean:0,hy:.86,spin:720,py:.66,rz:-.2,ry:.3,lz:.14,ly:.1}),k(20,{phi:30,r:.56,th:44,roll:46,tw:16,lean:-8,hy:.88,spin:1080,py:.98,rz:-.24,ry:.34,lz:.1,ly:.06}),k(27,{phi:96,r:.5,th:112,roll:16,tw:30,lean:-12,hy:.86,spin:1100,py:.9,rz:-.24,ry:.3,lz:.1,ly:.1}),k(38,{phi:60,r:.36,th:50,hy:.56,lean:26,spin:1080,py:0,rz:-.46,lz:.36}),k(56,{spin:1080})]},{name:'卷云',act:14,multi:[13,18],go:.55,dmg:6,p:0,sp:1,tr:8,launch:.082,hiY:2.9,bstun:18,stop:4}),
  U:mv(warp(Hs,[[0,0],[12,8],[20,14],[27,19],[33,24],[50,36],[70,54]]),{name:'一闪',from:13,act:10,mv:[12,21],go:3.4,thru:1,dmg:8,p:1,sp:1,sup:1,cuts:6,tr:9,kn:0,stun:70,bstun:26,re:'stab'}),
  // 重：双手把刀收到肩后，沉下去，腰先转，再整个人劈下来，刀停在低处
  H:mv({...mo(44,[[2,'H',7],[9,'H',19],[14,'H',26],[25,'H',42],[36,'H',58]]),hit:14,ang:-56},{go:.7,dmg:14,p:1,tr:7,kn:.1,stun:27,bstun:18,re:'push'}),
  cL:mv({hit:6,end:20,ang:-12,keys:[k(3,{...CS,phi:-20,r:-.06,th:-12,tw:-54}),k(6,{...CS,phi:-34,r:.57,sx:-.05,th:-16,tw:36,lean:30,hz:.16,lz:.62,rz:-.6,hy:.46,az:-.3}),k(9,{...CS,phi:-34,r:.56,sx:-.05,th:-16,tw:36,lean:30,hz:.16,lz:.62,rz:-.6,hy:.46,az:-.3}),k(20,CS)]},{go:.12,dmg:4,lvl:'low',tr:3,cr:1,stun:24}),
  // 蹲重：从地上往上撩，专打跳进来的人
  cH:mv({hit:9,end:38,ang:72,keys:[k(5,{phi:-104,r:.42,th:-140,roll:22,tw:-52,lean:30,hy:.42,hz:-.08,rz:-.5,lz:.4}),k(9,{phi:12,r:.56,sx:-.06,th:26,roll:16,tw:18,lean:4,hy:.66,hz:.14,lz:.5,rz:-.56}),k(14,{phi:96,r:.52,sx:-.06,th:112,roll:12,tw:48,lean:-16,hy:.86,hz:.08,lz:.4,rz:-.44,ry:.05}),k(22,{phi:98,r:.5,sx:-.06,th:116,roll:12,tw:46,lean:-14,hy:.84,hz:.06,lz:.4,rz:-.44}),k(38,{})]},{act:5,go:.2,dmg:12,p:1,tr:7,launch:.088,hiY:2.7,bstun:16}),
  jL:mv({hit:6,end:26,ang:-34,keys:[k(3,{...AS,phi:20,r:0,th:-20,tw:-50}),k(6,{...AS,phi:-34,r:.57,th:-38,tw:30,lean:26,lz:-.1,ry:.4}),k(14,{...AS,phi:-34,r:.56,th:-38,tw:30,lean:26,lz:-.1,ry:.4}),k(26,POSE.sword.fall)]},{act:9,go:0,dmg:5,lvl:'over',tr:3,stun:18,air:1}),
  jH:mv({hit:9,end:34,ang:-60,keys:[k(5,{...AS,phi:124,r:.42,th:172,roll:16,tw:-44,lean:-16,ry:.44}),k(9,{...AS,phi:4,r:.56,th:-4,roll:16,tw:20,lean:30}),k(14,{...AS,phi:-60,r:.5,th:-62,roll:16,tw:40,lean:40,ry:.4}),k(34,POSE.sword.fall)]},{act:6,go:0,dmg:12,p:1,lvl:'over',tr:6,stun:24,kn:.07,air:1})},
 axe:{name:'铁山',col:0x6a2cff,col2:0xdcc8ff,walk:.025,back:.02,jump:.04,stride:.17,rad:.46,
  L:[mv(warp(M.axe.n[0],[[0,0],[9,12],[16,17],[22,24],[46,48]]),{go:.3,dmg:8,stop:6,tr:5,stun:40,bstun:14,kn:.05}),
     mv(warp(M.axe.n[1],[[0,0],[8,11],[18,20],[24,27],[48,54]]),{go:.4,dmg:11,stop:7,tr:8,stun:42,bstun:15,kn:.09,re:'push'})],
  // 必杀技一：砸地，冲击波沿着地面跑过去，要跳过去
  S1:mv(warp(Ha,[[0,0],[11,10],[24,21],[29,27],[36,32],[41,36],[48,43],[68,56],[96,76]]),{name:'裂地',go:.35,dmg:15,p:1,sp:1,tr:8,kn:.06,stun:30,bstun:20,re:'crush',quake:1,wave:{v:.1,life:42,dmg:12,lvl:'low',launch:.066,p:1,sp:1,st:6,bstun:18,kn:.06,ang:60,id:'裂地波'},hop:[12,28]}),
  // 必杀技二：抱着斧头转三圈往前碾
  S2:mv({hit:19,end:74,ang:-4,keys:[k(10,{phi:70,r:.38,th:96,roll:80,tw:-46,lean:20,hy:.6,spin:120,lg:.1}),k(19,{phi:4,r:.52,th:4,roll:82,tw:6,lean:18,hy:.62,spin:360,lg:.2,lz:.44,rz:-.4}),k(31,{phi:4,r:.52,th:4,roll:82,tw:6,lean:14,hy:.66,spin:720,lg:.2,lz:-.2,rz:.24}),k(43,{phi:4,r:.52,th:4,roll:80,tw:6,lean:18,hy:.6,spin:1080,lg:.2,lz:.5,rz:-.5}),k(51,{phi:-60,r:.44,th:-70,roll:76,tw:44,lean:20,hy:.6,spin:1140,lg:.1,lz:.4,rz:-.44}),k(74,{spin:1080})]},{name:'旋风',act:27,multi:[30,42],go:1.5,mv:[7,44],dmg:10,p:0,sp:1,tr:12,kn:.075,stun:32,bstun:16,last:.075,stop:4}),
  // 跳得很高，在空中停一下，再整个人砸下来；落地后岩刺一路往前冲
  U:mv(high(warp(Ha,[[0,0],[11,10],[24,23],[29,36],[36,41],[41,46],[48,58],[68,78],[96,104]]),1.2),{name:'开山',go:1.8,dmg:36,p:1,sp:1,sup:1,tr:22,kn:.12,stun:60,bstun:34,stop:22,quake:2,launch:.1,hop:[12,40],wave:{v:.17,life:26,dmg:16,lvl:'low',launch:.085,p:1,sp:1,st:9,bstun:24,kn:.09,ang:70,id:'开山波'}}),
  // 重：背弓跳劈，跳起来的时候扫腿打不到
  H:mv(warp(Ha,[[0,0],[11,11],[24,22],[29,28],[36,33],[41,37],[48,44],[68,58],[96,80]]),{go:1,dmg:28,p:1,tr:8,kn:.03,stun:44,bstun:22,re:'crush',lvl:'over',quake:1,hop:[14,30]}),
  cL:mv({hit:14,end:42,ang:-4,keys:[k(9,{...CA,phi:66,r:.36,th:90,roll:82,yaw:-21,tw:-44,lg:.1}),k(14,{...CA,phi:4,r:.5,th:4,roll:82,yaw:-21,tw:14,lean:34,hy:.46,hz:.08,lg:.2,lz:.5}),k(20,{...CA,phi:-52,r:.44,th:-62,roll:82,yaw:-19,tw:40,lean:32,hy:.46,lg:.1}),k(42,CA)]},{go:.15,dmg:9,stun:24,lvl:'low',tr:6,cr:1}),
  // 蹲重：蹲着转一整圈扫腿，打中就倒地
  cH:mv({hit:24,end:64,ang:-4,keys:[k(12,{...CA,phi:70,r:.38,th:96,roll:82,yaw:-21,tw:-46,spin:120,lg:.1,hy:.46}),k(24,{...CA,phi:4,r:.52,th:4,roll:82,yaw:-21,tw:10,spin:360,lean:36,hy:.44,lg:.2,lz:.52}),k(32,{...CA,phi:-56,r:.46,th:-66,roll:82,yaw:-19,tw:42,spin:420,lean:32,hy:.46,lg:.1}),k(64,CA)]},{go:.35,dmg:18,p:1,lvl:'low',tr:12,launch:.06,bstun:18,cr:1}),
  jL:mv({hit:11,end:34,ang:-50,keys:[k(6,{...A2,phi:96,r:.34,th:130,tw:-30}),k(11,{...A2,phi:-10,r:.5,th:-20,tw:16,lean:26}),k(18,{...A2,phi:-34,r:.48,th:-44,tw:22,lean:30}),k(34,POSE.axe.fall)]},{act:8,go:0,dmg:8,lvl:'over',tr:4,stun:20,air:1}),
  jH:mv({hit:17,end:44,ang:-70,keys:[k(11,{...A2,phi:122,r:.48,th:172,roll:6,tw:-10,lean:-32,rz:-.5,ry:.6,lz:0,ly:.1}),k(17,{...A2,phi:4,r:.52,th:-6,roll:10,tw:6,lean:34}),k(23,{...A2,phi:-66,r:.46,th:-66,roll:10,tw:14,lean:48}),k(44,POSE.axe.fall)]},{act:6,go:0,dmg:17,p:1,lvl:'over',tr:8,stun:28,kn:.06,re:'crush',air:1})}};
kits({k,mv,mo,warp,high,POSE,KIT,STOP,CHARGE:(CHARGE0={}),MOVELIST:(MOVES0={})});
// 角色编号：白笠 bai、铁山 tie
Object.assign(KIT.sword,{w:'sword'});Object.assign(KIT.axe,{w:'axe',heavy:1});KIT.bai=KIT.sword;KIT.tie=KIT.axe;delete KIT.sword;delete KIT.axe;
for(const w in KIT)for(const m of['L','H','cL','cH','jL','jH','S1','S2','U'])[].concat(KIT[w][m]).forEach((d,i)=>{d.id=m+(m==='L'?i+1:'');d.from??=d.hit;d.st=d.stop!==4&&w!=='bai'&&w!=='tie'?d.stop:STOP[KIT[w].w][d.p?'H':'L']});
export const CLASH=C0;
const sc=(d,end)=>({rel:1,end,keys:d.keys.map((q,i,a)=>({f:i===0?2:i===a.length-1?end:Math.max(3+i,Math.round(q.f*end/d.end)),p:q.p}))});
export const react=(n,i,end)=>sc(R0[n][i%R0[n].length],end);
export const AIR=R0.air[0],UP=sc(R0.up[0],30);
export const BSTUN=(P,n)=>({end:n,keys:[k(2,{...P,lean:P.lean-9,hz:P.hz-.1,r:P.r-.08,th:P.th+16}),k(Math.max(5,n>>1),{...P,hz:P.hz-.05,lean:P.lean-4}),k(n,P)]});
export const DASH={f:{end:17,dist:1.35,keys:[k(4,{hy:.66,lean:32,hz:.12,rz:-.6,ry:.12,lz:.5,ly:.1}),k(9,{hy:.7,lean:26,hz:.05,rz:.1,ry:.14,lz:-.2}),k(17,{})]},b:{end:21,dist:.95,keys:[k(5,{hy:.7,lean:-8,hz:-.12,rz:-.66,ry:.1,lz:.1,ly:.14}),k(11,{hy:.72,lean:4,hz:-.04,rz:-.4,lz:.3,ly:.05}),k(21,{})]}};
// 大招蓄力：身体一直在动，不会整个定住
export const CHARGE={sword:{end:15,keys:[k(5,{hy:.7,lean:-6,tw:16,phi:70,r:.3,th:60,sx:-.1,rz:-.4,lz:.3}),k(11,{hy:.5,lean:30,tw:-62,phi:-86,r:.4,th:-118,sx:-.1,rz:-.56,lz:.44,hz:-.1}),k(15,{hy:.46,lean:34,tw:-70,phi:-92,r:.38,th:-126,sx:-.1,rz:-.6,lz:.48,hz:-.14})]},
 axe:{end:40,keys:[k(10,{lh:1,lg:.2,hy:.6,lean:26,tw:-20,phi:10,r:.36,th:40}),k(26,{lh:1,lg:.2,hy:.88,lean:-16,tw:-10,phi:112,r:.46,th:150,rz:-.4,lz:.3,lly:.1}),k(40,{lh:1,lg:.2,hy:.54,lean:-14,tw:-16,phi:118,r:.44,th:166,rz:-.46,lz:.36})]}};
CHARGE.axe.keys.forEach(q=>delete q.p.lly);Object.assign(CHARGE,CHARGE0);
// 一闪的连斩：每一刀都真的从对手身上穿过去，四种刀路轮流
export const PASS=[
 [{phi:70,r:.4,th:96,roll:70,tw:-46,lean:26,hy:.6},{phi:0,r:.56,th:4,roll:70,tw:12,lean:30,hy:.56,rz:-.6,lz:.5},{phi:-70,r:.5,th:-84,roll:70,tw:50,lean:22,hy:.58,rz:-.5,lz:.44}],
 [{phi:-100,r:.42,th:-136,roll:24,tw:-50,lean:30,hy:.46},{phi:8,r:.56,th:18,roll:20,tw:14,lean:14,hy:.66,rz:-.56,lz:.46},{phi:92,r:.5,th:108,roll:16,tw:46,lean:-8,hy:.82,rz:-.4,lz:.34}],
 [{phi:118,r:.42,th:160,roll:14,tw:-40,lean:-10,hy:.86,ry:.16},{phi:6,r:.56,th:2,roll:14,tw:16,lean:28,hy:.64,rz:-.56,lz:.5},{phi:-64,r:.5,th:-66,roll:14,tw:40,lean:36,hy:.52,rz:-.54,lz:.5}],
 [{phi:-60,r:.42,th:-90,roll:-66,tw:44,lean:24,hy:.56},{phi:0,r:.56,th:-2,roll:-66,tw:-8,lean:28,hy:.56,rz:-.6,lz:.5},{phi:60,r:.5,th:78,roll:-66,tw:-46,lean:18,hy:.6,rz:-.5,lz:.44}]].map(a=>({end:7,keys:[k(2,a[0]),k(4,a[1]),k(7,a[2])]}));
export const SHEATH={end:34,keys:[k(5,{phi:-60,r:.52,th:-70,roll:60,tw:48,lean:34,hy:.46,rz:-.62,lz:.52}),k(13,{phi:-50,r:.46,th:-54,roll:46,tw:34,lean:22,hy:.52,rz:-.56,lz:.46}),k(22,{phi:40,r:.34,th:40,tw:-8,lean:6,hy:.7,rz:-.42,lz:.34}),k(34,{})]};
export const MOVELIST={bai:[['连斩','一直点攻击，最后自动接重斩'],['重斩','按住攻击'],['穿雨','技能'],['卷云','拉下或拉后 + 技能'],['一闪','气满，按大招'],['连招 1','攻击 攻击 技能'],['连招 2','攻击 攻击 冲刺 攻击 攻击 技能']],
 tie:[['连劈','一直点攻击，最后自动接跳劈'],['跳劈','按住攻击'],['裂地','技能，对手要跳过'],['旋风','拉下或拉后 + 技能'],['开山','气满，按大招'],['连招 1','攻击 攻击 技能'],['连招 2','攻击 攻击 拉下技能']]};
Object.assign(MOVELIST,MOVES0);
export const full=(w,p)=>({...BASE,...GUARD[w],...p});
