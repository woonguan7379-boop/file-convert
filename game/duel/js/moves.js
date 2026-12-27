// 所有动作数据。角度用度，时间用帧（60 帧 = 1 秒）
export const STOP={ // 停顿帧数：定死，页面上不能改
 sword:{n:3,h:6},spear:{n:3,h:6},great:{n:4,h:9},axe:{n:4,h:10},clash:9,fin:[14,10,6]};
export const NAMES={sword:'剑',great:'大剑',axe:'斧',spear:'矛'};
export const ORDER=['sword','great','axe','spear'];
// 姿势参数：hz/hy 胯, lean/tw 躯干, hp 头, phi/r/sx 右手, th 武器角, roll/yaw 挥动平面,
// rz/ry 右脚, lz/ly 左脚, lh 左手握武器(0-1), lg 左手握的位置, ax/ay/az 左手自由位置, pitch 全身后仰, py 离地, adv 前冲(0-1)
export const BASE={hz:0,hy:.84,lean:6,tw:-14,hp:0,phi:-22,r:.4,sx:-.1,th:52,roll:0,yaw:0,rz:-.3,ry:0,lz:.26,ly:0,lh:0,lg:-.1,ax:.2,ay:1.05,az:.26,pitch:0,py:0,adv:0,spin:0,wo:0,wx:.2,wy:1.2,wa:0,
// sd 躯干侧弯, pt 骨盆额外转动, hx/rx/lx 胯和脚的左右位置
sd:0,pt:0,hx:0,rx:-.13,lx:.13};
export const GUARD={
 // 剑：侧身压低，双手握剑，剑尖指着对手的喉咙
 sword:{lh:1,lg:-.14,phi:-32,r:.35,sx:-.06,th:32,hy:.79,tw:-24,lean:8,rz:-.5,lz:.34,ax:.26,ay:1.08,az:.2},
 // 大剑：刀拖在身后，随时带起来
 great:{lh:1,lg:-.24,phi:-78,r:.4,sx:-.14,th:205,hy:.78,tw:-44,lean:17,rz:-.52,lz:.34},
 // 斧：扛在肩上，重心往前
 axe:{lh:1,lg:-.24,phi:22,r:.24,sx:-.16,th:138,hy:.79,tw:-26,lean:13,rz:-.5,lz:.32},
 // 矛：马步拉到最低
 spear:{lh:1,lg:.5,phi:-30,r:.16,sx:-.18,th:4,hy:.74,tw:-44,lean:14,rz:-.6,lz:.42}};
export const REACH={sword:.68,great:.98,axe:.9,spear:1.42};
const k=(f,p,e='io')=>({f,p,e});
export const MOVES={
sword:{
 n:[
 // 1 蹲低从身后往上撩
 {hit:12,end:36,ang:42,keys:[k(7,{phi:-108,r:.42,th:-150,roll:48,tw:-55,lean:27,hy:.53,hz:-.1,spin:-30,adv:.15}),k(12,{phi:0,r:.55,sx:-.06,th:2,roll:42,tw:20,lean:10,hy:.65,hz:.16,adv:1,lz:.6,rz:-.5}),k(17,{phi:78,r:.5,sx:-.06,th:84,roll:34,tw:50,lean:-12,hy:.8,hz:.1,adv:1,spin:26,lz:.5}),k(36,{})]},
 // 2 整个人转一圈横扫
 {hit:15,end:38,ang:-6,tr:12,keys:[k(6,{phi:74,r:.36,th:112,roll:82,tw:-48,lean:12,hy:.62,spin:84,adv:.25,ly:.14}),k(15,{phi:4,r:.55,th:4,roll:82,tw:18,lean:15,hy:.61,hz:.1,spin:360,adv:1,lz:.55,rz:-.46}),k(20,{phi:-66,r:.5,th:-80,roll:82,tw:48,lean:17,hy:.61,spin:404,adv:1,hz:.08}),k(38,{})]},
 // 3 弓步突刺，整个人拉成一条线
 {hit:12,end:36,ang:2,keys:[k(7,{phi:14,r:-.1,sx:-.26,th:0,tw:-62,lean:4,hy:.6,hz:-.2,rz:-.56,adv:.1}),k(12,{phi:0,r:.57,sx:-.05,th:0,tw:42,lean:25,hz:.3,hy:.56,adv:1,lz:.78,rz:-.66,ax:.32,ay:1.1,az:-.4}),k(18,{phi:-1,r:.56,sx:-.05,th:0,tw:42,lean:26,hz:.31,hy:.55,adv:1,lz:.78,rz:-.66,ax:.32,ay:1.1,az:-.42}),k(36,{})]},
 // 4 跳起来转身下劈
 {hit:22,end:50,ang:-58,tr:11,keys:[k(6,{phi:-60,r:.36,th:-50,hy:.48,lean:28,spin:-40,adv:.05}),k(15,{phi:122,r:.42,th:168,roll:18,py:.55,spin:215,hy:.82,lean:-12,adv:.55,rz:-.4,ry:.44,lz:.1,ly:.24}),k(22,{phi:0,r:.55,th:0,roll:18,spin:360,lean:31,hy:.56,hz:.2,adv:1,lz:.68,rz:-.5}),k(27,{phi:-56,r:.5,th:-50,roll:18,spin:372,lean:42,hy:.48,hz:.26,adv:1,lz:.68,rz:-.5}),k(50,{})]}],
 // 重击：收刀到腰，一口气拔出来
 h:{hit:27,end:70,ang:6,wait:20,tr:7,keys:[k(12,{phi:-50,r:.24,sx:.14,th:-186,roll:78,tw:58,lean:32,hy:.49,hz:-.16,spin:34,lz:.5,rz:-.5,ax:.22,ay:.98,az:.12,hp:-14}),k(20,{phi:-50,r:.23,sx:.14,th:-190,roll:78,tw:62,lean:35,hy:.46,hz:-.19,spin:38,lz:.5,rz:-.52,ax:.22,ay:.98,az:.1,hp:-16}),k(27,{phi:0,r:.57,sx:-.04,th:0,roll:78,tw:4,lean:22,hy:.55,hz:.26,adv:1,lz:.76,rz:-.6}),k(33,{phi:86,r:.55,sx:-.04,th:98,roll:78,tw:-50,lean:12,hy:.52,hz:.28,spin:-48,adv:1,lz:.76,rz:-.6,ax:.4,ay:1.05,az:-.1}),k(50,{phi:88,r:.55,sx:-.04,th:102,roll:78,tw:-52,lean:13,hy:.52,hz:.28,spin:-50,adv:1,lz:.76,rz:-.6,ax:.4,ay:1.05,az:-.1}),k(70,{})]}},
great:{
 n:[
 // 1 从身后拖出来横扫，身体跟着甩过去
 {hit:19,end:52,ang:-10,tr:9,keys:[k(10,{phi:150,r:.3,th:200,roll:66,tw:-60,lean:10,hy:.6,spin:-50,adv:.1,hz:-.1}),k(19,{phi:2,r:.52,th:3,roll:70,tw:20,lean:17,hy:.63,hz:.14,adv:1,lz:.55}),k(26,{phi:-70,r:.44,th:-80,roll:70,tw:46,lean:14,hy:.66,spin:95,adv:1,lz:.3,rz:-.32}),k(52,{})]},
 // 2 顺着力再转一整圈
 {hit:18,end:52,ang:-4,tr:13,keys:[k(8,{phi:44,r:.42,th:62,roll:76,tw:-32,lean:15,hy:.58,spin:196,adv:.35,ly:.16}),k(18,{phi:0,r:.53,th:0,roll:76,tw:22,lean:19,hy:.59,hz:.14,spin:360,adv:1,lz:.56,rz:-.46}),k(25,{phi:-74,r:.43,th:-90,roll:76,tw:48,lean:15,hy:.64,spin:436,adv:1,lz:.34}),k(52,{})]},
 // 3 举过头顶砸下来
 {hit:22,end:62,ang:-66,tr:9,keys:[k(13,{phi:126,r:.34,th:192,roll:14,tw:-40,lean:-20,hy:.82,hz:-.14,hp:10,adv:.15}),k(22,{phi:2,r:.52,th:0,roll:14,tw:12,lean:35,hy:.52,hz:.24,adv:1,lz:.7,rz:-.5}),k(28,{phi:-48,r:.47,th:-32,roll:14,tw:26,lean:48,hy:.45,hz:.3,adv:1,lz:.7,rz:-.5}),k(38,{phi:-48,r:.47,th:-31,roll:14,tw:26,lean:47,hy:.45,hz:.3,adv:1,lz:.7,rz:-.5}),k(62,{})]}],
 // 重击：拖刀冲两步，跳起来砸
 h:{hit:42,end:92,ang:-64,wait:15,tr:12,drag:[14,30],keys:[k(14,{phi:-96,r:.46,sx:-.16,th:197,roll:8,tw:-58,lean:32,hy:.5,hz:-.2,rz:-.54,lz:.4,hp:-12}),k(22,{phi:-98,r:.46,sx:-.16,th:196,roll:8,tw:-52,lean:44,hy:.74,adv:.22,rz:.46,ry:.08,lz:-.5,ly:.05,hp:-22}),k(29,{phi:-108,r:.46,sx:-.16,th:194,roll:8,tw:-56,lean:40,hy:.68,adv:.46,rz:-.52,lz:.5,ly:.06,hp:-20}),k(36,{phi:-236,r:.36,th:178,roll:14,tw:-40,lean:-24,hy:.86,py:.42,adv:.76,rz:-.42,ry:.36,lz:.3,ly:.34,hp:10}),k(42,{phi:-360,r:.53,th:0,roll:14,tw:12,lean:38,hy:.51,hz:.24,adv:1,lz:.7,rz:-.48}),k(47,{phi:-409,r:.47,th:-34,roll:14,tw:26,lean:52,hy:.43,hz:.3,adv:1,lz:.7,rz:-.48}),k(64,{phi:-409,r:.47,th:-33,roll:14,tw:26,lean:51,hy:.43,hz:.3,adv:1,lz:.7,rz:-.48}),k(92,{})]}},
axe:{
 n:[
 {hit:16,end:46,ang:-55,keys:[k(9,{phi:126,r:.34,th:186,roll:26,tw:-52,lean:-13,hy:.7,hz:-.14,spin:-30,lg:.3}),k(16,{phi:4,r:.5,th:4,roll:26,tw:24,lean:25,hy:.6,hz:.18,adv:1,lz:.6,rz:-.46,lg:.2}),k(22,{phi:-60,r:.44,th:-70,roll:26,tw:48,lean:33,hy:.55,hz:.18,adv:1,spin:32,lz:.6,rz:-.4,lg:.1}),k(46,{})]},
 // 2 反方向转一圈往上抡
 {hit:18,end:48,ang:140,tr:12,keys:[k(8,{phi:-80,r:.4,th:-112,roll:52,tw:48,lean:30,hy:.5,spin:-130,adv:.3,lg:.1}),k(18,{phi:4,r:.5,th:4,roll:52,tw:0,lean:6,hy:.66,hz:.14,adv:1,spin:-360,lz:.55,lg:.2}),k(24,{phi:82,r:.42,th:104,roll:50,tw:-44,lean:-15,hy:.8,adv:1,spin:-404,lg:.1}),k(48,{})]},
 // 3 小跳转身劈
 {hit:23,end:56,ang:-62,tr:11,keys:[k(6,{phi:-50,r:.34,th:-60,hy:.48,lean:30,spin:-40}),k(16,{phi:122,r:.4,th:182,roll:16,py:.5,spin:215,hy:.84,lean:-14,adv:.55,rz:-.42,ry:.44,lz:.1,ly:.22,lg:.2}),k(23,{phi:4,r:.5,th:2,roll:16,spin:360,lean:32,hy:.55,hz:.2,adv:1,lz:.66,rz:-.48,lg:.2}),k(28,{phi:-52,r:.46,th:-44,roll:16,spin:368,lean:46,hy:.46,hz:.26,adv:1,lz:.66,rz:-.48}),k(56,{})]}],
 // 重击：背弓跳劈，单手撑地，斧头甩到身后
 h:{hit:36,end:96,ang:-78,wait:12,tr:10,keys:[k(11,{phi:-66,r:.4,th:196,roll:6,tw:-40,lean:46,hy:.41,hz:-.12,rz:-.4,lz:.36,hp:-26}),k(24,{phi:118,r:.52,th:158,roll:4,tw:-8,lean:-36,hy:.86,py:.98,adv:.5,hp:18,rz:-.6,ry:.62,lz:-.02,ly:.05,lg:.24}),k(29,{phi:122,r:.52,th:170,roll:4,tw:-10,lean:-34,hy:.86,py:1.02,adv:.74,hp:16,rz:-.62,ry:.66,lz:.12,ly:.2,lg:.24}),k(36,{phi:20,r:.52,th:-6,roll:12,tw:4,lean:38,hy:.62,py:.03,hz:.16,adv:1,lz:.5,rz:-.52,ry:.12,lg:.2}),k(41,{phi:-82,r:.36,th:-84,roll:40,tw:14,lean:66,hy:.44,hz:.2,adv:1,lh:0,ax:.24,ay:.62,az:.66,lz:.4,rz:-.46,lg:.1}),k(48,{phi:-186,r:.5,th:-130,roll:24,tw:-26,lean:76,hy:.37,hz:.16,adv:1,lh:0,ax:.26,ay:.6,az:.66,lz:.34,rz:-.42,hp:-36,lg:.1}),k(68,{phi:-188,r:.5,th:-132,roll:24,tw:-27,lean:75,hy:.37,hz:.16,adv:1,lh:0,ax:.26,ay:.6,az:.66,lz:.34,rz:-.42,hp:-38,lg:.1}),k(96,{})]}},
spear:{
 n:[
 {hit:12,end:34,ang:0,keys:[k(7,{phi:0,r:-.2,sx:-.24,th:0,tw:-62,lean:4,hz:-.18,hy:.6,rz:-.56}),k(12,{phi:0,r:.5,sx:-.08,th:0,lg:.02,tw:26,lean:20,hz:.24,hy:.6,adv:1,lz:.68,rz:-.58}),k(17,{phi:0,r:.48,sx:-.08,th:0,lg:.04,tw:26,lean:19,hz:.23,hy:.6,adv:1,lz:.68,rz:-.58}),k(34,{})]},
 // 2 蹲到最低，扫一整圈
 {hit:18,end:46,ang:-3,low:1,tr:14,keys:[k(8,{phi:80,r:.32,sx:-.3,th:104,roll:84,tw:-36,lean:32,hy:.45,spin:100,adv:.3,lg:.3,lz:.44,rz:-.46}),k(18,{phi:0,r:.44,sx:-.32,th:-2,roll:84,tw:10,lean:38,hy:.41,spin:360,adv:1,lz:.52,rz:-.54,lg:.16}),k(24,{phi:-60,r:.4,sx:-.28,th:-74,roll:82,tw:36,lean:32,hy:.45,spin:424,adv:1,lz:.4,rz:-.46,lg:.2}),k(46,{})]},
 // 3 抡圆砸下
 {hit:18,end:48,ang:-60,tr:9,keys:[k(10,{phi:112,r:.36,th:166,roll:12,tw:-34,lean:-16,hy:.8,hz:-.1,lg:.4,adv:.15}),k(18,{phi:6,r:.48,th:3,roll:12,tw:14,lean:31,hy:.55,hz:.2,adv:1,lz:.68,rz:-.5,lg:.26}),k(24,{phi:-24,r:.46,th:-14,roll:12,tw:20,lean:42,hy:.48,hz:.24,adv:1,lz:.68,rz:-.5,lg:.26}),k(48,{})]}],
 // 重击：掷矛成轮，磨着对手转，再飞回手上
 h:{hit:29,end:100,ang:0,tr:11,wheel:[18,64],grind:[7,13,19],keys:[k(12,{phi:148,r:.44,th:168,roll:6,tw:-60,lean:-16,hy:.62,hz:-.22,lh:0,spin:-26,ax:.2,ay:1.3,az:.5,rz:-.56,wa:168,wx:.1,wy:1.2}),k(18,{phi:18,r:.56,th:18,tw:40,lean:27,hy:.57,hz:.22,lz:.7,rz:-.54,lh:0,wa:18,wx:.28,wy:1.2}),k(22,{phi:4,r:.56,th:18,tw:44,lean:29,hy:.56,hz:.24,lz:.7,rz:-.54,lh:0,wo:1,wa:-200,wx:.52,wy:1.24}),k(29,{phi:16,r:.52,th:18,tw:30,lean:16,hy:.62,hz:.14,lz:.62,rz:-.48,lh:0,wo:1,wa:-720,wx:1,wy:1.28}),k(48,{phi:34,r:.48,th:18,tw:20,lean:4,hy:.7,lz:.44,rz:-.44,lh:0,wo:1,wa:-2160,wx:1.02,wy:1.28}),k(62,{phi:52,r:.5,th:60,tw:12,lean:-6,hy:.76,lz:.34,rz:-.4,lh:0,wo:1,wa:-3150,wx:.36,wy:1.3}),k(65,{phi:50,r:.46,th:60,tw:4,lean:-8,hy:.74,lz:.34,rz:-.42,lh:0,wa:-3180,wx:.3,wy:1.34}),k(76,{phi:-34,r:.4,th:-20,tw:-30,lean:20,hy:.56,lh:0,wa:-3240,rz:-.5,lz:.44}),k(100,{wa:-3240})]},
 // 终结技：转矛蓄力，一枪贯穿
 f:{hit:50,end:112,ang:0,tr:8,keys:[k(6,{phi:-10,r:.34,sx:-.12,th:40,lh:0,tw:0,hy:.76}),k(24,{phi:20,r:.42,sx:-.12,th:-690,lh:0,tw:6,hy:.8,spin:0,lean:-4}),k(34,{phi:0,r:-.26,sx:-.26,th:-720,tw:-70,lean:6,hz:-.3,hy:.48,rz:-.6,lz:.34}),k(44,{phi:0,r:-.28,sx:-.26,th:-720,tw:-74,lean:8,hz:-.33,hy:.45,rz:-.62,lz:.34}),k(50,{phi:0,r:.57,sx:-.05,th:-720,tw:46,lean:30,lh:0,lg:.1,ax:.42,ay:1.12,az:-.46,hz:.34,hy:.52,adv:1,lz:.84,rz:-.68}),k(80,{phi:0,r:.56,sx:-.05,th:-720,tw:46,lean:30,lh:0,lg:.1,ax:.42,ay:1.12,az:-.46,hz:.34,hy:.52,adv:1,lz:.84,rz:-.68}),k(112,{})]}}};
for(const w of ORDER)for(const d of[...MOVES[w].n,MOVES[w].h,MOVES[w].f])if(d)for(const q of d.keys)if(q.p.lz>=.54&&!(q.p.py>.1))q.p.rz=Math.min(q.p.rz??0,-.66); // 弓步时后腿蹬直
for(const w of ORDER){ // 终结技：同一招，蓄力更久，最后停住更久
 if(MOVES[w].f)continue;const h=MOVES[w].h,ex=14,e=q=>q>=h.wait?q+ex:q;
 MOVES[w].f={...h,hit:h.hit+ex,end:h.end+ex+26,drag:h.drag&&h.drag.map(e),keys:h.keys.map((q,i,a)=>({...q,f:e(q.f)+(i===a.length-1?26:0)}))};
}
export const CLASH={hit:18,end:52,keys:[k(11,{phi:118,r:.34,th:160,roll:34,tw:-44,lean:-8,hz:-.12,hy:.76},'o'),k(18,{phi:14,r:.46,sx:.02,th:50,roll:0,tw:14,lean:16,hz:.12,hy:.74,adv:1,lz:.5},'i'),k(23,{phi:44,r:.36,th:92,roll:12,tw:-20,lean:-16,hz:-.12,hy:.78,adv:.62,lz:.3},'o'),k(52,{})]};
// 受击
const h0={lh:0};
export const REACT={
 light:[{rel:1,end:32,keys:[k(2,{lean:-20,tw:34,hp:-30,hz:-.12,hy:.7,phi:-46,th:30,spin:18}),k(7,{lean:-25,tw:42,hp:-14,hz:-.22,hy:.68,phi:-50,th:20,spin:30,rz:-.62}),k(32,{})]},
        {rel:1,end:32,keys:[k(2,{lean:-10,tw:-46,hp:-26,hz:-.1,hy:.7,phi:-40,th:34,spin:-22}),k(7,{lean:-14,tw:-54,hp:-10,hz:-.2,hy:.67,phi:-44,th:26,spin:-40,rz:-.6}),k(32,{})]}],
 // 被大力抡到，整个人转出去
 push:[{rel:1,end:52,keys:[k(2,{...h0,lean:-20,tw:44,hp:-34,hz:-.14,hy:.72,phi:-64,th:10,spin:24,ax:.5,ay:1.4,az:.1,rz:-.5}),k(12,{...h0,lean:14,tw:40,hp:0,hz:-.2,hy:.62,phi:-60,th:0,spin:190,ax:.56,ay:1.3,az:.1,rz:-.4,lz:.3,ly:.12}),k(26,{...h0,lean:28,tw:0,hp:14,hz:-.1,hy:.56,phi:-50,th:20,spin:350,ax:.34,ay:.9,az:.3,rz:-.56}),k(52,{spin:360})]}],
 crush:[{rel:1,end:72,keys:[k(2,{...h0,lean:44,tw:6,hp:36,hz:-.08,hy:.58,phi:-60,r:.36,th:-14,ax:.34,ay:.8,az:.3}),k(8,{...h0,lean:72,tw:10,hp:34,hz:-.16,hy:.38,phi:-58,r:.4,th:-20,ax:.3,ay:.58,az:.52,rz:-.5}),k(34,{...h0,lean:66,tw:8,hp:14,hz:-.14,hy:.39,phi:-58,r:.4,th:-18,ax:.3,ay:.58,az:.5,rz:-.5}),k(72,{})]}],
 stab:[{rel:1,end:56,keys:[k(2,{...h0,lean:36,tw:0,hp:26,hz:-.34,hy:.72,phi:-30,r:.44,th:20,ax:.24,ay:1.2,az:.5}),k(10,{...h0,lean:46,tw:4,hp:10,hz:-.5,hy:.66,phi:-36,r:.44,th:10,ax:.24,ay:1.2,az:.46,rz:-.76,lz:-.04}),k(30,{...h0,lean:38,tw:4,hp:4,hz:-.36,hy:.6,phi:-40,r:.4,th:16,ax:.24,ay:1.0,az:.36,rz:-.66,lz:.1}),k(56,{})]}],
 air:[{rel:1,end:400,keys:[k(2,{...h0,lean:-30,tw:30,hp:-34,hz:-.12,hy:.82,phi:-60,r:.44,th:30,ax:.5,ay:1.4,az:.2}),k(12,{...h0,lean:-14,tw:10,hp:-20,hy:.84,phi:20,r:.42,th:70,sx:-.3,ax:.56,ay:1.5,az:.2,rz:.1,ry:.24,lz:.34,ly:.3}),k(400,{...h0,lean:-6,tw:4,hp:-8,hy:.86,phi:30,r:.4,th:70,sx:-.32,ax:.56,ay:1.4,az:.05,rz:.04,ry:.05,lz:.16,ly:.1})]}],
 up:[{rel:1,end:46,keys:[k(20,{...h0,lean:46,tw:-10,hp:10,hy:.42,hz:-.05,phi:-60,r:.4,th:10,ax:.3,ay:.5,az:.3}),k(46,{})]}]};
// 每把武器的味道
export const FEEL={
 sword:{react:'light',reactH:'push',knock:.02,knockH:.05,shake:.35,shakeH:.75,zoom:.25,sparks:14,blood:10,shock:0,col:0xfff0d8},
 great:{react:'push',reactH:'push',knock:.05,knockH:.085,shake:.6,shakeH:1.2,zoom:.4,sparks:20,blood:20,shock:.5,col:0xffb072},
 axe:{react:'light',reactH:'crush',knock:.025,knockH:.02,shake:.6,shakeH:1.5,zoom:.4,sparks:18,blood:24,shock:1,col:0xffd9a8},
 spear:{react:'light',reactH:'stab',knock:.03,knockH:.09,shake:.3,shakeH:.8,zoom:1,sparks:12,blood:9,shock:1,col:0xffe3b8}};
