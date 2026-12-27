// 联机：两边各自跑同一套规则，只传“按了什么键”。规则算法两边一模一样，所以画面会一致
const enc=n=>n.join(''),h3=v=>v.toString(16).padStart(3,'0');
export const pack=n=>(n.x+1)|(n.y+1)<<2|(n.L?16:0)|(n.H?32:0)|(n.G?64:0)|(n.D?128:0)|(n.S?256:0)|(n.U?512:0)|(n.K?1024:0);
export const unpack=v=>({x:(v&3)-1,y:(v>>2&3)-1,L:v&16?1:0,H:v&32?1:0,G:v&64?1:0,D:v&128?1:0,S:v&256?1:0,U:v&512?1:0,K:v&1024?1:0});
const NEU=5,HIST=48;
let room=null;
// 自己网址上的房间（/ws/…）：不用登入。做成跟 Claude 房间一样的用法，下面的 Net 不用分两套
export const site=!window.claude;
function wsJoin(name,sd){const id=Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>(v%36).toString(36)).join('');let ws,me={},op=null,ops={},cb=null,er=null,q={},qd=0,dead=0,tries=0,first=1;
 const fire=()=>cb&&cb({peers:[{peer:id,sameTab:true,presence:me},...(op?[{peer:op,sameTab:false,presence:ops}]:[])]});
 const tx=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
 const api={name,presence:async p=>{Object.assign(me,p);Object.assign(q,p);if(!qd){qd=1;queueMicrotask(()=>{qd=0;const o=q;q={};tx(o)})}},onPeers:(f,e)=>{cb=f;er=e;setTimeout(fire,0);return()=>{cb=null}},leave:async()=>{dead=1;try{ws.close(1000)}catch{}}};
 return new Promise((ok,no)=>{const go=()=>{ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws/${name}?sd=${sd}&id=${id}`);const tm=setTimeout(()=>{try{ws.close()}catch{}},7000);
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.t==='full'){dead=1;clearTimeout(tm);if(first)no({code:'full'});else er&&er({code:'full'})}
   else if(m.t==='hi'){clearTimeout(tm);tries=0;if(m.peer!==op){op=m.peer;ops={}}tx(me);if(first){first=0;ok(api)}fire()}
   else if(m.t==='in'){if(m.id!==op){op=m.id;ops={}}tx(me);fire()}
   else if(m.t==='out'){if(m.id===op){op=null;fire()}}
   else if(m.t==='m'&&m.p&&typeof m.p==='object'){if(m.id!==op){op=m.id;ops={}}Object.assign(ops,m.p);fire()}};
  // 断线：四秒内自己接回去，接不回去才算断
  ws.onclose=()=>{clearTimeout(tm);if(dead)return;if(first){dead=1;no({code:'none'})}else if(++tries>8){dead=1;er&&er({code:'closed'})}else setTimeout(go,tries*150)}};go()})}
const wsRoom={ws:1,join:wsJoin};
export async function open(ms=9000){if(room)return room;const use=window.claude&&window.claude.use;if(!use)return room=wsRoom;room=await Promise.race([Promise.resolve(use('room')).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),ms))]);return room}
export class Net{
 constructor(r,code,side,on){this.r=r;this.code=code;this.sd=side;this.on=on;this.me={v:1,sd:side,j:Date.now(),w:null,st:null,ok:0};this.op=null;this.seen=0;this.rtt=[];this.ep=0;this.live=0;this.un=[r.onPeers(c=>this.peers(c),e=>on.lost(e.code))];this.push({});this.tm=setInterval(()=>this.beat(),250)}
 static async join(code,side,on){const rm=await open();if(!rm)throw{code:'none'};return new Net(await(rm.ws?rm.join('ame-'+code,side):rm.join('ame-'+code)),code,side,on)}
 push(p){Object.assign(this.me,p);this.r.presence({...p,...(this.sd===undefined?{}:{sd:this.sd,v:1})}).catch(e=>{if(e&&/revoked|not_granted|not_permitted/.test(e.code))this.on.lost(e.code)})}
 peers({peers}){const o=peers.filter(p=>!p.sameTab&&p.presence&&p.presence.v===1&&p.presence.sd===1-this.sd);const mine=peers.find(p=>p.sameTab);if(mine)this.id=mine.peer;let q=o.find(p=>p.peer===this.op);
  if(!q&&o.length){q=o[0];if(this.sd===0){this.op=q.peer;this.push({op:q.peer})}else if(!q.presence.op||q.presence.op===this.id)this.op=q.peer;else{this.on.full();return}this.on.here(1)}
  if(!q){if(this.op&&!this.gone){this.gone=performance.now()}return}
  if(this.sd===1&&q.presence.op&&this.id&&q.presence.op!==this.id){this.on.full();return}
  this.gone=0;this.read(q.presence)}
 read(p){this.seen=performance.now();if(typeof p.p==='number'&&p.p!==this.pp){this.pp=p.p;this.pt=performance.now()}if(Array.isArray(p.e)&&p.e[0]!==this.le){this.le=p.e[0];const t=performance.now()-p.e[0]-p.e[1];if(t>0&&t<4000){this.rtt.push(t);if(this.rtt.length>20)this.rtt.shift()}}
  this.o=p;this.on.peer(p);if(p.go&&p.go.ep>this.ep)this.on.go(p.go);
  if(this.live&&p.ep===this.ep&&typeof p.i==='string'){const n=p.n|0,c=p.i.length/3|0;for(let k=0;k<c;k++){const t=n-c+1+k;if(t>=0&&this.rin[t]===undefined){const v=parseInt(p.i.substr(k*3,3),16);if(v>=0&&v<2048)this.rin[t]=v}}if(Array.isArray(p.h))this.cmp(p.h)}}
 cmp([t,h]){const m=this.hs.get(t);if(m!==undefined&&m!==h&&!this.bad){this.bad=1;this.on.desync(t)}}
 get ping(){const a=[...this.rtt].sort((x,y)=>x-y);return a.length?a[a.length>>1]:0}
 get delay(){return Math.max(4,Math.min(14,Math.ceil((this.ping/2+38)/16.67)))}
 // 开打：两边都从第 0 格开始
 begin(ep,d){this.ep=ep;this.D=d;this.lin=[];this.rin=[];for(let i=0;i<d;i++)this.lin[i]=this.rin[i]=NEU;this.t=0;this.hs=new Map();this.hh=null;this.bad=0;this.live=1;this.wait=0;this.flush()}
 stop(){this.live=0;this.wait=0}
 can(){return this.rin[this.t]!==undefined||this.lin[this.t+this.D]===undefined}
 // 回传 [左边, 右边] 的按键；对方的还没到就回传 null，这一格先等
 frame(inp){if(this.lin[this.t+this.D]===undefined)this.lin[this.t+this.D]=pack(inp);const a=this.lin[this.t],b=this.rin[this.t];if(b===undefined){if(!this.wait)this.wait=performance.now();this.flush();return null}this.wait=0;this.t++;this.flush();const L=unpack(a),R=unpack(b);return this.sd===0?[L,R]:[R,L]}
 mark(h){this.hs.set(this.t,h);if(this.hs.size>30)this.hs.delete(this.hs.keys().next().value);this.hh=[this.t,h];const p=this.o;if(p&&p.ep===this.ep&&Array.isArray(p.h))this.cmp(p.h)}
 flush(){const n=this.lin.length-1,i=[];for(let k=Math.max(0,n-HIST+1);k<=n;k++)i.push(h3(this.lin[k]));this.push({ep:this.ep,n,i:enc(i),h:this.hh,...this.clock()})}
 clock(){const t=performance.now();return{p:Math.round(t),...(this.pp?{e:[this.pp,Math.round(t-this.pt)]}:{})}}
 beat(){if(!this.live)this.push(this.clock());else if(this.wait)this.push({c:(this.me.c|0)+1&1023});if(this.op){const q=performance.now()-this.seen;if(this.gone&&performance.now()-this.gone>4000||q>9000)this.on.left()}}
 leave(){clearInterval(this.tm);for(const f of this.un)f();this.r.leave().catch(()=>{})}
}
