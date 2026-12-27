// 有骨架的 3D 人物：把 solve() 算出来的姿势套到模型的骨头上
import * as T from 'three';
import BL from './bailing.js';
import TS from './tieshan.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),Y=V(0,1);
const raw=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
const B={hips:0,s2:1,s1:2,s0:3,neck:4,head:5,shL:8,arL:9,foL:10,haL:11,shR:12,arR:13,foR:14,haR:15,thL:16,caL:17,ftL:18,toL:19,thR:20,caR:21,ftR:22,toR:23,tail:24};
const SRC={sword:{d:BL,tex:'art/bailing.jpg',k:1.06},axe:{d:TS,tex:'art/tieshan.jpg',k:1.14,turn:.8,nod:-.06}};
export const hasRig=w=>!!SRC[w];
const cache={};
function load(w){if(cache[w])return cache[w];const{d,tex}=SRC[w],g=new T.BufferGeometry();const A=(n,a,s,nz)=>g.setAttribute(n,new T.BufferAttribute(a,s,nz));
 const p=new Int16Array(raw(d.pos)),f=new Float32Array(p.length);for(let i=0;i<f.length;i++)f[i]=p[i]/32767*2;A('position',f,3);A('normal',new Int8Array(raw(d.nor)),3,true);A('uv',new Uint16Array(raw(d.uv)),2,true);A('ink',new Uint8Array(raw(d.ink)),1,true);A('skinIndex',new Uint8Array(raw(d.j)),4);A('skinWeight',new Uint8Array(raw(d.w)),4,true);g.setIndex(new T.BufferAttribute(new Uint16Array(raw(d.i)),1));
 let map;const ready=new Promise((ok,no)=>{map=new T.TextureLoader().load(tex,ok,undefined,()=>no(new Error('人物贴图读不到')))});map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;return cache[w]={g,map,ready}}
export const rigReady=Promise.all(Object.keys(SRC).map(w=>load(w).ready));
const INK=new T.ShaderMaterial({side:T.BackSide,vertexShader:`#include <common>
#include <skinning_pars_vertex>
attribute float ink;
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 v=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize(normalMatrix*objectNormal);v.xyz+=n*(.0006+.00028*-v.z)*ink;v.z-=.006+.01*(1.-ink);gl_Position=projectionMatrix*v;}`,fragmentShader:`void main(){gl_FragColor=vec4(.105,.07,.11,1.);
#include <colorspace_fragment>
}`});
// 脸：眼睛、眉毛、嘴用清楚的线条重新画，贴在脸皮上（头发会自然盖住它）
const FX=[-.085,.17],FY=[1.385,.14];
export function face(mood=0){const W=1024,H=Math.round(W*FY[1]/FX[1]),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),X=x=>(x-FX[0])/FX[1]*W,Y=y=>H-(y-FY[0])/FY[1]*H,m=W/FX[1];
 const P=(a,close)=>{g.beginPath();g.moveTo(X(a[0][0]),Y(a[0][1]));for(const q of a.slice(1))q.length===2?g.lineTo(X(q[0]),Y(q[1])):q.length===4?g.quadraticCurveTo(X(q[0]),Y(q[1]),X(q[2]),Y(q[3])):g.bezierCurveTo(X(q[0]),Y(q[1]),X(q[2]),Y(q[3]),X(q[4]),Y(q[5]));if(close)g.closePath()};
 // 先用肤色盖掉原本糊掉的五官，边缘慢慢淡出
 const base=document.createElement('canvas');base.width=W;base.height=H;const b=base.getContext('2d');b.fillStyle='#fbcfb6';b.filter='none';for(let i=0;i<30;i++){b.globalAlpha=.2;const k=1-i*.006,p=[];for(let j=0;j<=60;j++){const a=j/60*6.2832,c=Math.cos(a),n=Math.sin(a),v=.32;p.push([Math.sign(c)*Math.abs(c)**v*.0815*k,1.4545+Math.sign(n)*Math.abs(n)**v*.0655*k])}P(p,1);b.beginPath();p.forEach((q,j)=>b[j?'lineTo':'moveTo'](X(q[0]),Y(q[1])));b.fill()}g.drawImage(base,0,0);
 const sh=g.createLinearGradient(0,Y(1.515),0,Y(1.488));sh.addColorStop(0,'rgba(196,120,110,.55)');sh.addColorStop(1,'rgba(196,120,110,0)');g.globalCompositeOperation='source-atop';g.fillStyle=sh;g.fillRect(0,0,W,H);
 for(const s of[-1,1]){const q=g.createRadialGradient(X(s*.05),Y(1.452),0,X(s*.05),Y(1.452),.019*m);q.addColorStop(0,'rgba(240,130,110,.28)');q.addColorStop(1,'rgba(240,130,110,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}// 脸的立体感：脸颊、眼窝、鼻梁、下唇的明暗
 const soft=(x,y,rx,ry,c,a)=>{g.save();g.translate(X(x),Y(y));g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx*m);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.5,`rgba(${c},${a*.45})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(-rx*m,-rx*m,rx*2*m,rx*2*m);g.restore()};
 for(const k of[-1,1]){soft(k*.078,1.430,.036,.052,'150,78,62',.5);soft(k*.044,1.484,.030,.015,'150,80,70',.34);soft(k*.0125,1.474,.011,.026,'160,88,72',.36);soft(k*.0085,1.4445,.0075,.006,'150,74,60',.42);soft(k*.040,1.447,.022,.013,'255,226,204',.4)}
 soft(0,1.468,.0055,.032,'255,236,218',.6);soft(.0,1.4475,.0055,.006,'255,240,225',.75);soft(0,1.4385,.013,.0045,'150,74,60',.42);soft(0,1.4095,.017,.0045,'150,76,62',.4);soft(0,1.398,.014,.009,'255,226,204',.35);soft(0,1.4155,.0135,.0042,'205,98,88',.5);
 g.globalCompositeOperation='source-over';
 g.lineCap='round';g.lineJoin='round';
 for(const s of[-1,1]){const e=(x,y)=>[s*x,y],cy=1.476,E=a=>a.map(q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(s*q[i],cy+(q[i+1]-cy)*(q[i+1]>1.4955?.86:.74));return o});
  const up=E([[.0225,cy-.0060],[.030,cy+.0055,.047,cy+.0090],[.060,cy+.0110,.0715,cy+.0065]]),lo=[[.0715,cy+.0065],[.067,cy-.0085,.050,cy-.0118],[.033,cy-.0130,.0225,cy-.0060]];
  g.save();P([...up,...E(lo).slice(1)],1);g.fillStyle='#ece2dc';g.fill();g.clip();
  const ix=X(s*.0462),iy=Y(cy-.0002),rx=.0101*m,ry=.0117*m,q=g.createLinearGradient(0,iy-ry,0,iy+ry);q.addColorStop(0,'#2a0f05');q.addColorStop(.42,'#7d4311');q.addColorStop(1,'#d79a45');g.fillStyle=q;g.beginPath();g.ellipse(ix,iy,rx,ry,0,0,7);g.fill();g.strokeStyle='#3a1505';g.lineWidth=.0016*m;g.stroke();
  g.fillStyle='#1d0a05';g.beginPath();g.ellipse(ix,iy-.0005*m,rx*.40,ry*.46,0,0,7);g.fill();
  g.fillStyle='rgba(50,22,30,.5)';g.fillRect(X(-.085),Y(cy+.02),W,.0165*m);
  g.fillStyle='#fff';g.beginPath();g.ellipse(ix-.0042*m,iy-.0036*m,.0021*m,.0024*m,0,0,7);g.fill();g.beginPath();g.ellipse(ix+.0045*m,iy+.0062*m,.0011*m,.0012*m,0,0,7);g.fill();g.restore();
  // 上眼线：眼尾往上挑
  P([...up,...E([[.0795,cy+.0140],[.069,cy+.0135],[.059,cy+.0165,.047,cy+.0140],[.031,cy+.0110,.0210,cy-.0050]])],1);g.fillStyle='#1b1016';g.fill();
  g.strokeStyle='rgba(80,35,35,.75)';g.lineWidth=.0013*m;P(E([[.0675,cy-.0015],[.062,cy-.0108,.049,cy-.0125]]));g.stroke();
  // 眉毛：眉头压低，看起来专注
  const d=mood*.003;P(E([[.0150,1.4875-d],[.036,1.4975,.0745,1.5065],[.052,1.5090,.0160,1.4955-d]]),1);g.fillStyle='#1b1620';g.fill()}
 g.strokeStyle='rgba(190,105,90,.6)';g.lineWidth=.0014*m;P([[-.0062,1.4425],[-.0045,1.4405,-.0025,1.4418]]);g.stroke();P([[.0062,1.4425],[.0045,1.4405,.0025,1.4418]]);g.stroke();
 g.strokeStyle='#7c3430';g.lineWidth=.0017*m;P([[-.0165,1.4186],[-.008,1.4202,0,1.4188],[.008,1.4202,.0170,1.4192]]);g.stroke();g.strokeStyle='rgba(205,120,100,.55)';g.lineWidth=.0014*m;P([[-.0045,1.4115],[.001,1.4100,.006,1.4117]]);g.stroke();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const withFace=(m,co)=>{const old=m.onBeforeCompile,u={fMap:{value:face()},hF:{value:V(0,0,1)}};m.userData.face=u;m.onBeforeCompile=(s,r)=>{old.call(m,s,r);Object.assign(s.uniforms,u);const N=co.map(v=>{const q=v.toPrecision(9);return/[.e]/.test(q)?q:q+'.'});
  s.vertexShader='varying vec3 rP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrP=position;');
  s.fragmentShader='varying vec3 rP;uniform sampler2D fMap;uniform vec3 hF;float fA;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
fA=0.;{float x=rP.x,y=rP.y-1.45,x2=x*x,y2=y*y;float f=${N[0]}+(${N[1]})*x2+(${N[2]})*y+(${N[3]})*y2+(${N[4]})*x2*x2+(${N[5]})*x2*y+(${N[6]})*y2*y+(${N[7]})*x2*y2;
 vec2 q=vec2((rP.x+.085)/.17,(rP.y-1.385)/.14);float on=step(abs(x),.082)*step(1.388,rP.y)*step(rP.y,1.522)*step(.0,rP.z)*(1.-smoothstep(.0085,.0105,rP.z-f))*step(-.03,rP.z-f);
 vec4 c=texture2D(fMap,q);fA=on;diffuseColor.rgb=mix(diffuseColor.rgb,c.rgb,c.a*on);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=normalize(mix(normal,normalize((viewMatrix*vec4(hF,0.)).xyz),fA*.55));`)};return m};
const basis=(y,z)=>{const a=V().copy(y).normalize(),c=V().copy(z).addScaledVector(a,-z.dot(a)).normalize(),x=V().crossVectors(a,c);return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,a,c))};
const inv=q=>q.clone().invert(),aa=(a,d)=>Q().setFromAxisAngle(a,d);
export class Rig{
 constructor(w,body,mk){const s=SRC[w],{g,map}=load(w);this.K=s.k;this.rest=s.d.rest.map(q=>V(...q));const R=this.rest;
  this.b=R.map(()=>{const b=new T.Bone();b.scale.setScalar(s.k);return b});const grp=this.grp=new T.Group();for(const b of this.b)grp.add(b);
  const sk=new T.Skeleton(this.b,R.map(r=>new T.Matrix4().makeTranslation(-r.x,-r.y,-r.z)));
  const m0=mk({color:0xffffff,map,side:T.DoubleSide}),skin=s.d.face?withFace(m0,s.d.face):m0;this.fu=skin.userData.face||{hF:{value:V()}};this.turn=s.turn??.98;this.nod=s.nod??-.17;this.r0=V(...(s.d.tail||[.25,-.6,-.75])).normalize();for(const m of[skin,INK]){const q=new T.SkinnedMesh(g,m);q.bind(sk,new T.Matrix4());q.frustumCulled=false;grp.add(q);if(m!==INK){this.mesh=q;q.castShadow=q.receiveShadow=true}}body.add(grp);
  const dir=(a,b)=>V().subVectors(R[b],R[a]),back=V(0,0,-1),fw=V(0,0,1),L=(a,b)=>dir(a,b).length()*s.k;
  this.q0={};for(const[a,b,z]of[[B.arL,B.foL,back],[B.foL,B.haL,back],[B.arR,B.foR,back],[B.foR,B.haR,back],[B.thL,B.caL,fw],[B.caL,B.ftL,fw],[B.thR,B.caR,fw],[B.caR,B.ftR,fw]])this.q0[a]=inv(basis(dir(a,b),z));
  this.L={arL:L(B.arL,B.foL),foL:L(B.foL,B.haL),arR:L(B.arR,B.foR),foR:L(B.foR,B.haR),thL:L(B.thL,B.caL),caL:L(B.caL,B.ftL),thR:L(B.thR,B.caR),caR:L(B.caR,B.ftR)};
  this.H={};for(const k of['L','R']){const h=s.d.grip[k],y=V(...h.y),z=V(...h.s);this.H[k]={qi:inv(basis(y,z)),g:V(...h.g).multiplyScalar(s.k)}}
  this.tq=Q();this.tv=V();this.tp=V();this.grip=V();this.hipA=V(0,R[B.thL].y+.06/s.k,R[B.thL].z)}
 set(i,p,q){this.b[i].position.copy(p);this.b[i].quaternion.copy(q)}
 off(a,b,q){return V().subVectors(this.rest[b],this.rest[a]).multiplyScalar(this.K).applyQuaternion(q)}
 child(a,b,q){const p=this.off(a,b,this.b[a].quaternion).add(this.b[a].position);this.set(b,p,q);return p}
 // 两节骨头伸到目标，关节朝 pole 弯
 ik(a,b,A,E,L1,L2,pole){const d=V().subVectors(E,A),l=Math.min(d.length(),L1+L2-.001);d.normalize();const c=(L1*L1+l*l-L2*L2)/(2*L1*l),h=Math.sqrt(Math.max(0,1-c*c))*L1,pp=V().copy(pole).addScaledVector(d,-pole.dot(d)).normalize(),k=V().copy(A).addScaledVector(d,c*L1).addScaledVector(pp,h),e=V().copy(A).addScaledVector(d,l);
  const q1=basis(V().subVectors(k,A),pp).multiply(this.q0[a]),fd=V().subVectors(e,k).normalize(),q2=basis(fd,pp).multiply(this.q0[b]);this.set(a,A,q1);this.set(b,k,q2);return{e,fd,q2,k}}
 arm(s,sh,ar,fo,ha,A,tgt,w,grip,pole){const L1=this.L['ar'+s],L2=this.L['fo'+s],H=this.H[s];let r,qh=null,wr=V().copy(tgt);
  for(let n=0;n<3;n++){r=this.ik(ar,fo,A,wr,L1,L2,pole);let y=r.fd.clone();qh=r.q2.clone();
   if(grip>.01){const c=Math.max(-1,Math.min(1,y.dot(w))),mx=.64;let p=V().copy(y).addScaledVector(w,-c);if(p.lengthSq()<1e-5)p.set(0,-1,0).addScaledVector(w,w.y);p.normalize();const u=Math.sign(c)*Math.min(Math.abs(c),mx);y=V().copy(w).multiplyScalar(u).addScaledVector(p,Math.sqrt(1-u*u));qh.slerp(basis(y,w).multiply(H.qi),Math.min(1,grip))}
   wr.copy(tgt).sub(V().copy(H.g).applyQuaternion(qh))}
  r=this.ik(ar,fo,A,wr,L1,L2,pole);
  // 手腕的扭转分一半给前臂
  const rel=qh.clone().multiply(inv(r.q2)),t=2*Math.atan2(rel.x*r.fd.x+rel.y*r.fd.y+rel.z*r.fd.z,rel.w),tw=Math.atan2(Math.sin(t),Math.cos(t));this.b[fo].quaternion.premultiply(aa(r.fd,tw*.5));
  this.set(ha,r.e,qh);return V().copy(H.g).applyQuaternion(qh).add(r.e)}
 // s：solve() 的结果；p：姿势；fR/fL：脚的旋转；face：朝向
 pose(s,fR,fL,face,lh,eR,eL){this.grp.updateWorldMatrix(true,false);this.im=(this.im||new T.Matrix4()).copy(this.grp.matrixWorld).invert();const R=this.rest,K=this.K,H=V().copy(s.hip);H.y*=1.1;const sl=t=>s.qp.clone().slerp(s.qt,t);
  this.set(B.hips,V().subVectors(R[B.hips],this.hipA).multiplyScalar(K).applyQuaternion(s.qp).add(H),s.qp);
  this.child(B.hips,B.s2,sl(.4));this.child(B.s2,B.s1,sl(.75));this.child(B.s1,B.s0,s.qt);
  const hq=aa(Y,-face*this.turn).multiply(s.qh).multiply(aa(V(1),this.nod));this.child(B.s0,B.neck,s.qt.clone().slerp(hq,.45));this.child(B.neck,B.head,hq);this.child(B.head,6,hq);this.child(B.head,7,hq);
  for(const k of['L','R'])this.child(B.s0,B['sh'+k],s.qt);
  const aL=this.off(B.shL,B.arL,s.qt).add(this.b[B.shL].position),aR=this.off(B.shR,B.arR,s.qt).add(this.b[B.shR].position);
  this.grip.copy(this.arm('R',B.shR,B.arR,B.foR,B.haR,aR,s.hr,s.dir,1,eR));this.arm('L',B.shL,B.arL,B.foL,B.haL,aL,s.hl,s.dir,lh,eL);
  const lift=.137*K-.075,hp=this.b[B.hips].position;
  for(const[k,f,q,o]of[['R',s.fr,fR,-.25],['L',s.fl,fL,.2]]){const A=this.off(B.hips,B['th'+k],s.qp).add(hp),E=this.floor(V(f.x,f.y+lift,f.z)),r=this.ik(B['th'+k],B['ca'+k],A,E,this.L['th'+k],this.L['ca'+k],V(o,.1,1));this.set(B['ft'+k],r.e,q);this.child(B['ft'+k],B['to'+k],q)}}
 // 脚不会插进地里（倒地、起身时）
 floor(E){const m=this.grp.matrixWorld;E.applyMatrix4(m);if(E.y<.13)E.y=.13;return E.applyMatrix4(this.im)}
 // 马尾：弹簧，跟着头甩（世界坐标）
 sway(k,face){const hb=this.b[B.head],L=.2;this.child(B.head,B.tail,hb.quaternion);const tb=this.b[B.tail];this.fu.hF.value.set(-.12*face,.32,1).normalize().applyQuaternion(hb.quaternion);this.grp.updateWorldMatrix(true,false);const a=V().copy(tb.position).applyMatrix4(this.grp.matrixWorld),wq=this.grp.getWorldQuaternion(Q()),hw=(this.fu.hF.value.applyQuaternion(wq),wq.clone().multiply(hb.quaternion)),r0=this.r0,rest=r0.clone().applyQuaternion(hw),tg=V().copy(a).addScaledVector(rest,L);
  if(!this.ok||this.tp.distanceTo(tg)>.9){this.tp.copy(tg);this.tv.set(0,0,0);this.ok=1}
  this.tv.addScaledVector(V().subVectors(tg,this.tp),.09*k).multiplyScalar(1-.13*k);this.tp.addScaledVector(this.tv,k);const d=V().subVectors(this.tp,a).normalize();const c=d.dot(rest);if(c<.35)d.addScaledVector(rest,.35-c+.2).normalize();this.tp.copy(a).addScaledVector(d,L);
  const dl=d.applyQuaternion(inv(wq));const rl=r0.clone().applyQuaternion(hb.quaternion);tb.quaternion.setFromUnitVectors(rl,dl).multiply(hb.quaternion);tb.updateMatrixWorld(true);}
}
