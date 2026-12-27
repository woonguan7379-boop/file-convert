import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {BASE,GUARD} from './moves.js';
import {BODY} from './body.js';
import {Rig,hasRig} from './rig.js';
import {ARMS} from './arms.js';
export const KEYS=Object.keys(BASE),N=KEYS.length,IX=Object.fromEntries(KEYS.map((k,i)=>[k,i]));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180,Q=()=>new T.Quaternion();
export const toArr=(o)=>KEYS.map(k=>o[k]);
export const guard=w=>({...BASE,...GUARD[w]});
// 一段动作：各参数用保形三次曲线，速度连续，不会一格一格停
export class Clip{
 constructor(def,w,from,vel){const g=guard(w);const one=ONE.has(w)&&def.keys.some(q=>q.p.ax!==undefined);let cur={...g};this.def=def;this.end=def.end;this.t=[0];this.v=[from];
  const WR=[IX.th,IX.phi,IX.spin,IX.wa];def.keys.forEach((q,j)=>{cur={...g,...(one&&j<def.keys.length-1?{lh:0}:0),...q.p};if(def.rel){if(q.p.th!==undefined)cur.th=g.th+(q.p.th-52)*.55;if(q.p.phi!==undefined)cur.phi=g.phi+(q.p.phi+22)*.7}const v=toArr(cur);if(j===0)for(const i of WR)from[i]-=360*Math.round((from[i]-v[i])/360);else if(j===def.keys.length-1){const u=this.v[this.v.length-1];for(const i of WR)if(q.p[KEYS[i]]===undefined)v[i]+=360*Math.round((u[i]-v[i])/360)}this.t.push(q.f);this.v.push(v)});
  const n=this.t.length,m=this.m=this.t.map(()=>new Float64Array(N));
  for(let i=0;i<N;i++){const d=[];for(let k=0;k<n-1;k++)d.push((this.v[k+1][i]-this.v[k][i])/(this.t[k+1]-this.t[k]));
   for(let k=1;k<n-1;k++){if(d[k-1]*d[k]<=0)m[k][i]=0;else{const a=this.t[k]-this.t[k-1],b=this.t[k+1]-this.t[k],w1=2*b+a,w2=b+2*a;m[k][i]=(w1+w2)/(w1/d[k-1]+w2/d[k])}}
   let v0=vel?vel[i]:0;const lim=3*Math.abs(d[0]);m[0][i]=v0*d[0]>0?Math.sign(v0)*Math.min(Math.abs(v0),lim):0;m[n-1][i]=0}}
 one(i,t){const T0=this.t,n=T0.length;if(t<=0)return this.v[0][i];if(t>=T0[n-1])return this.v[n-1][i];let k=0;while(t>T0[k+1])k++;const h=T0[k+1]-T0[k],s=(t-T0[k])/h,s2=s*s,s3=s2*s;
  return (2*s3-3*s2+1)*this.v[k][i]+(s3-2*s2+s)*h*this.m[k][i]+(-2*s3+3*s2)*this.v[k+1][i]+(s3-s2)*h*this.m[k+1][i]}
 sample(t,o){for(let i=0;i<N;i++)o[i]=this.one(i,t+LEAD[i]*Math.min(1,t/3));return o}
}
// 胯和脚先动，躯干跟上，手准时，头和空手最后
const LEAD=KEYS.map(k=>({spin:1,hz:1.3,hy:1.3,rz:1.5,lz:1.5,ry:1.5,ly:1.5,tw:.8,lean:.7,hp:-1,ax:-1.6,ay:-1.6,az:-1.6}[k]||0));

const qa=Q(),qb=Q(),X=V(1),Y=V(0,1),Z=V(0,0,1),ax=(q,a,d)=>q.setFromAxisAngle(a,d*D);
const clampTo=(p,o,L)=>{const d=p.distanceTo(o);if(d>L)p.sub(o).multiplyScalar(L/d).add(o);return p};
export const WD={v:1.6};
const turn=(v,p)=>{const b=p[IX.pitch];if(b){v.y-=.9;v.applyAxisAngle(X,b*D);v.y+=.9}return v.applyAxisAngle(Y,p[IX.spin]*D)};
export function solve(p,out){const g=k=>p[IX[k]];const o=out||{hip:V(),qt:Q(),qp:Q(),sr:V(),sl:V(),hr:V(),hl:V(),qw:Q(),fr:V(),fl:V(),nk:V(),qh:Q(),dir:V(),wp:V(),q0:Q(),ch:V()};
 o.hip.set(g('hx'),g('hy'),g('hz'));o.qt.copy(ax(qa,Y,g('tw'))).multiply(ax(qb,X,g('lean'))).multiply(ax(qa,Z,g('sd')));o.qp.copy(ax(qa,Y,g('tw')*.4+g('pt'))).multiply(ax(qb,X,g('lean')*.35));
 o.ch.set(0,.4,0).applyQuaternion(o.qt).add(o.hip);o.sr.set(-.215,.47,0).applyQuaternion(o.qt).add(o.hip);o.sl.set(.215,.47,0).applyQuaternion(o.qt).add(o.hip);
 o.nk.set(0,.56,.01).applyQuaternion(o.qt).add(o.hip);o.qh.copy(ax(qa,Y,g('tw')*.3)).multiply(ax(qb,X,g('lean')*.4+g('hp')));
 o.q0.copy(ax(qa,Z,g('roll'))).multiply(ax(qb,Y,g('yaw')));const f=g('phi')*D,r=g('r');
 o.hr.set(g('sx'),r*Math.sin(f),r*Math.cos(f)).applyQuaternion(o.q0).add(o.ch);clampTo(o.hr,o.sr,.585);
 o.qw.copy(o.q0).multiply(ax(qb,X,-g('th')));o.dir.set(0,0,1).applyQuaternion(o.qw);
 o.wp.copy(o.hr);const wo=Math.max(0,Math.min(1,g('wo')));if(wo>0){const u=ax(new T.Quaternion(),Y,-g('spin')),wq=new T.Quaternion().copy(u).multiply(ax(qb,X,-g('wa')));const c=V(0,g('wy'),g('wx')*WD.v).applyQuaternion(u),q=wo>=1?wq:o.qw.clone().slerp(wq,wo);const dd=V(0,0,1).applyQuaternion(q);o.wp.lerp(c.addScaledVector(dd,-.3),wo);o.qw.copy(q);o.wd=dd}else o.wd=o.dir;
 const lh=Math.max(0,Math.min(1,g('lh')));o.hl.set(g('ax'),g('ay')+g('hy')-.84,g('az')+g('hz')*.6).lerp(V().copy(o.dir).multiplyScalar(g('lg')).add(o.hr),lh);clampTo(o.hl,o.sl,.585);
 o.fr.set(g('rx'),.075+g('ry'),g('rz'));o.fl.set(g('lx'),.075+g('ly'),g('lz'));return o}

export const G={box:(x,y,z,r=.02)=>new RoundedBoxGeometry(x,y,z,2,Math.min(r,x/2.01,y/2.01,z/2.01)),cyl:(a,b,h,n=14,open)=>new T.CylinderGeometry(a,b,h,n,1,!!open),sph:(r,a=16,b=12,...k)=>new T.SphereGeometry(r,a,b,...k),lat:(pts,n=20)=>new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),n)};
const ramp=(()=>{const t=new T.DataTexture(new Uint8Array([118,118,118,255,176,176,176,255,255,255,255,255,255,255,255,255]),4,1);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t})();
export const RIM={value:new T.Color(1,.93,.74)};
// 写实材质：贴图明暗当凹凸，布料有织纹，皮肤透一点暖光，边缘有轮廓光
export const toon=o=>{const{flatShading,...r}=o;const m=new T.MeshStandardMaterial({roughness:.78,metalness:0,...r,...(r.map?{bumpMap:r.map,bumpScale:1.1}:{})});m.envMapIntensity=.55;m.onBeforeCompile=s=>{s.uniforms.rimC=RIM;
 s.vertexShader='varying vec3 oP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;');
 s.fragmentShader=`uniform vec3 rimC;varying vec3 oP;float skinM;
float h3(vec3 p){p=fract(p*vec3(.1031,.1130,.1377)*7.);p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fold(vec3 p){p.xz+=(n3(p*5.)-.5)*.12;float a=n3(p*vec3(26.,7.,26.)),b=n3(p*vec3(13.,17.,13.)+5.);return (1.-abs(a*2.-1.))*.6+(1.-abs(b*2.-1.))*.4;}
`+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{vec3 c=diffuseColor.rgb;skinM=smoothstep(.10,.22,c.r-c.b)*smoothstep(.35,.55,c.r)*smoothstep(.12,.3,c.g)*(1.-smoothstep(.62,.8,c.b));
 float fade=1.-smoothstep(.0007,.0016,length(fwidth(oP)));vec3 q=oP*900.;float wv=(sin(q.x+q.z)*sin(q.y))*.5+.5;diffuseColor.rgb*=mix(1.,.86+.2*wv,fade*(1.-skinM));
 roughnessFactor=mix(roughnessFactor,.5,skinM);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float cl=(1.-skinM)*smoothstep(.0,.03,dot(diffuseColor.rgb,vec3(.33)))*FOLD*(1.-smoothstep(1.33,1.38,oP.y))*(1.-smoothstep(.0035,.008,length(fwidth(oP))));float H=fold(oP)*.008;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2);normal=normalize(abs(dt)*normal-gd*cl+normal*1e-9);if(dot(normal,vViewPosition)<0.)normal=normalize(normal-1.02*dot(normal,normalize(vViewPosition))*normalize(vViewPosition));diffuseColor.rgb*=mix(1.,.8+.28*fold(oP),cl);}`.replace('FOLD',r.map?'1.':'0.')).replace('#include <opaque_fragment>',`float nv=saturate(dot(normalize(vViewPosition),normal));vec3 up=normalize((viewMatrix*vec4(-.75,.65,-.25,0.)).xyz);
 float rm=pow(1.-nv,3.)*smoothstep(-.1,.6,dot(normal,up));outgoingLight+=rimC*rm*.9;outgoingLight+=diffuseColor.rgb*vec3(.32,.09,.04)*skinM*(1.-nv);
 outgoingLight=mix(outgoingLight,1.-exp(-outgoingLight*1.35),smoothstep(.55,1.1,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))));
#include <opaque_fragment>`)};return m};
const INK=new T.ShaderMaterial({side:T.BackSide,vertexShader:`void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);v.xyz+=n*(.0012+.0003*-v.z);v.z-=.004;gl_Position=projectionMatrix*v;}`,fragmentShader:`void main(){gl_FragColor=vec4(.105,.07,.11,1.);
#include <colorspace_fragment>
}`});
export class Part{constructor(){this.m=new Map()}
 add(mat,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const g=geo.index?geo.toNonIndexed():geo.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));if(!this.m.has(mat))this.m.set(mat,[]);this.m.get(mat).push(g);return this}
 build(){const o=new T.Group();for(const[mat,gs]of this.m){const m=new T.Mesh(mergeGeometries(gs),mat);m.castShadow=m.receiveShadow=true;o.add(m)}const all=mergeGeometries([...this.m.values()].flat().map(g=>{const c=new T.BufferGeometry();c.setAttribute('position',g.attributes.position);c.setAttribute('normal',g.attributes.normal);return c}));o.add(new T.Mesh(all,INK));return o}}
export const steel=()=>new T.MeshStandardMaterial({color:0xdfe5ec,metalness:1,roughness:.17,emissive:0x9aa6b8,emissiveIntensity:.08});
export function weapon(w,o={}){if(ARMS[w])return ARMS[w](o,{Part,G,steel});const P=new Part(),S=steel(),edge=new T.MeshStandardMaterial({color:0xffffff,metalness:.8,roughness:.16}),wood=new T.MeshStandardMaterial({color:0x6b3f24,roughness:.7}),brass=new T.MeshStandardMaterial({color:0xd9a648,metalness:.9,roughness:.35}),red=new T.MeshStandardMaterial({color:0xc9341f,roughness:.8,side:T.DoubleSide}),dark=new T.MeshStandardMaterial({color:0x5d6672,metalness:.85,roughness:.42});
 const blade=(pts,th,bv)=>{const s=new T.Shape(pts.map(q=>new T.Vector2(...q)));const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:th*.7,bevelSize:bv,bevelSegments:1,steps:1});g.translate(0,0,-th/2);g.rotateY(-Math.PI/2);return g};
 const c=Math.PI/2;
 if(w==='sword'){P.add(S,blade([[.09,-.013],[.5,-.0125],[.84,-.0105],[.96,.008],[.84,.0105],[.5,.0115],[.09,.011]],.0022,.0035)).add(brass,G.box(.03,.13,.026,.01),0,0,.068).add(brass,G.sph(.02),0,0,-.215).add(wood,G.cyl(.0145,.0155,.27),0,0,-.07,c);for(let i=0;i<7;i++)P.add(brass,new T.TorusGeometry(.0155,.0022,5,12),0,0,-.19+i*.036);P.add(red,G.cyl(.005,.012,.12,8),0,-.07,-.217)}
 if(w==='great'){P.add(S,blade([[.12,-.055],[.35,-.066],[1.1,-.08],[1.38,.05],[1.3,.066],[.35,.05],[.12,.05]],.014,.016)).add(edge,blade([[.36,-.088],[1.1,-.1],[1.37,.03],[1.1,-.074],[.36,-.066]],.004,.003)).add(brass,G.box(.07,.24,.045),0,0,.1).add(wood,G.cyl(.02,.023,.5),0,0,-.17,c).add(brass,G.sph(.04),0,0,-.43);for(let i=0;i<4;i++)P.add(brass,new T.TorusGeometry(.03,.006,6,14),0,.066,.45+i*.18,0,c)}
 if(w==='axe'){P.add(wood,G.cyl(.02,.024,1.36),0,0,.36,c).add(dark,G.box(.075,.13,.16),0,0,.9).add(S,blade([[.86,-.05],[.76,-.2],[.68,-.33],[.92,-.375],[1.16,-.32],[1.06,-.2],[.96,-.05]],.018,.014)).add(edge,blade([[.66,-.335],[.92,-.385],[1.18,-.325],[.92,-.35]],.005,.006)).add(dark,blade([[.87,.05],[.9,.24],[.95,.05]],.02,.008)).add(brass,G.sph(.036),0,0,-.33);P.add(red,G.box(.03,.05,.22,.01),0,0,.62)}
 if(w==='spear'){P.add(wood,G.cyl(.017,.02,2.15),0,0,.16,c).add(S,blade([[1.24,-.015],[1.31,-.05],[1.56,0],[1.31,.05],[1.24,.015]],.01,.007)).add(brass,G.cyl(.026,.026,.08),0,0,1.21,c).add(brass,G.cyl(.024,.01,.1),0,0,-.94,c);for(let i=0;i<9;i++){const a=i/9*6.283;P.add(red,G.cyl(.004,.016,.2,5),Math.cos(a)*.04,Math.sin(a)*.04,1.1,c-.28*Math.sin(a),0,.28*Math.cos(a))}}
 return P.build()}
export const TIP={sword:.95,great:1.36,axe:1.0,spear:1.55},ROOT={sword:.3,great:.42,axe:.62,spear:1.2};
// 新武器：从哪里到哪里算刀刃
Object.assign(TIP,{dual:.80,scythe:1.12,umb:1.02,iai:1.08,dag:.46,dark:1.22});Object.assign(ROOT,{dual:.22,scythe:.62,umb:.4,iai:.3,dag:.12,dark:.36});
const ONE=new Set(['sword','dual','umb','iai','dag','dark']);

export class Fighter{
 constructor(scene,face,o){this.o=o;this.face=face;this.scene=scene;this.k=o.scale||1;
  this.root=new T.Group();this.root.scale.setScalar(this.k);this.pit=new T.Group();this.pit.position.y=.9;this.body=new T.Group();this.body.position.y=-.9;this.root.add(this.pit);this.pit.add(this.body);scene.add(this.root);this.mats=[];
  const M=q=>{const m=q.metalness>.5?new T.MeshStandardMaterial(q):toon(q);this.mats.push(m);return m},A=p=>{const g=p.build();this.body.add(g);return g};
  const b=(BODY[o.c]||BODY.any)(A,M,()=>{const g=new T.Group();this.body.add(g);return g},o);Object.assign(this,b);if(hasRig(o.c))this.rig=new Rig(o.c,this.body,M);this.wh=new T.Group();this.body.add(this.wh);this.ws={};
  // 飘带和衣摆
  this.sc=b.rib.map(([part,at,w,n,len,mat],i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));const id=[];for(let k=0;k<n-1;k++){const a=k*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(id);const m=new T.Mesh(g,b[mat]);m.frustumCulled=false;scene.add(m);return{m,part,at:V(...at),w,len:len*this.k,p:Array.from({length:n},()=>V()),q:Array.from({length:n},()=>V()),i}});
  this.S=null;this.x=0;this.lift=0;this.pitch=0;this.jx=0;this.px=0;this.pl=0;this.pp=0;this.ph=this.pph=0;this.wk=this.pwk=0;this.setWeapon(o.w);this.flash=0;this.col=new T.Color(0xffffff);this.snap()}
 alt(v){for(const m of this.mats){if(!m.userData.c0)m.userData.c0=m.color.clone();m.color.copy(m.userData.c0);if(v)m.color.multiply(new T.Color(.62,.78,1.15))}}
 setWeapon(w){this.w=w;if(!this.ws[w]){this.ws[w]=weapon(w,this.o);this.wh.add(this.ws[w]);const L=this.ws[w].userData;if(L.left){this.wl=L.left;this.body.add(L.left);this.rig.two=L.rev?-1:1}if(L.hip){this.pel.add(L.hip)}this.canopy=L.canopy}for(const k in this.ws)this.ws[k].visible=k===w;const g=toArr(guard(w));this.pose=g;this.prev=g.slice();this.vel=new Float64Array(N)}
 settle(n){this.play({end:n,keys:[{f:n,p:{}}]})}
 play(def,t0=0){this.pose[IX.adv]=0;this.prev[IX.adv]=0;this.vel[IX.adv]=0;this.clip=new Clip(def,this.w,this.pose.slice(),this.vel);for(const i of[IX.th,IX.phi,IX.spin,IX.wa]){const d=this.clip.v[0][i]-this.pose[i];this.pose[i]+=d;this.prev[i]+=d}this.t=0;if(t0){this.t=t0;this.clip.sample(t0,this.pose)}}
 tick(){this.prev=this.pose.slice();if(this.clip){this.t++;this.clip.sample(this.t,this.pose);for(let i=0;i<N;i++)this.vel[i]=this.pose[i]-this.prev[i];if(this.t>=this.clip.end){this.clip=null;this.vel.fill(0)}}else this.vel.fill(0)}
 // 站、走、蹲、挡、跳：弹簧追目标姿势，速度连续
 seek(tg,w=.3){this.prev=this.pose.slice();for(const i of[IX.th,IX.phi,IX.spin,IX.wa]){const d=360*Math.round((this.pose[i]-tg[i])/360);if(d){this.pose[i]-=d;this.prev[i]-=d}}for(let i=0;i<N;i++){this.vel[i]+=w*w*(tg[i]-this.pose[i])-2*w*this.vel[i];this.pose[i]+=this.vel[i]}this.pose[IX.adv]=this.prev[IX.adv]=0}
 hold(){this.prev=this.pose.slice()}
 snap(){this.pph=this.ph;this.pwk=this.wk;this.px=this.x;this.pl=this.lift;this.pp=this.pitch}
 blade(pose,x,lift){const s=solve(pose,this.bs=this.bs||solve(pose)),a=[];for(const L of[ROOT[this.w],TIP[this.w]]){const v=turn(V().copy(s.wd).multiplyScalar(L).add(s.wp),pose).multiplyScalar(this.k);v.y+=lift+pose[IX.py];v.applyAxisAngle(Y,this.face*Math.PI/2);v.x+=x;a.push(v)}return a}
 zAt(pose,L){const s=solve(pose),v=turn(V().copy(s.wd).multiplyScalar(L).add(s.wp),pose).multiplyScalar(this.k);return{z:v.z,y:v.y+pose[IX.py],x:v.x}}
 limb(a,b,L1,L2,pole,m1,m2){const d=V().subVectors(b,a);let l=Math.min(d.length(),L1+L2-.002);d.normalize();const c=(L1*L1+l*l-L2*L2)/(2*L1*l),h=Math.sqrt(Math.max(0,1-c*c))*L1,pp=V().copy(pole).addScaledVector(d,-pole.dot(d)).normalize(),k=V().copy(a).addScaledVector(d,c*L1).addScaledVector(pp,h),e=V().copy(a).addScaledVector(d,l);
  const put=(m,s,t,fw)=>{const y=V().subVectors(t,s).normalize(),z=V().copy(fw).addScaledVector(y,-fw.dot(y)).normalize(),x=V().crossVectors(y,z);m.position.copy(s);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};put(m1,a,k,pp);put(m2,k,e,pp);return e}
 draw(al,time){const p=this.pose.map((v,i)=>this.prev[i]+(v-this.prev[i])*al),idle=this.clip?0:1;this.br=(this.br||0)+(idle-(this.br||0))*.08;const calm=1-Math.min(1,this.lift*4);const b=calm*Math.sin(time*3.1+this.face)*this.br;p[IX.hy]+=b*.016;p[IX.hz]+=Math.sin(time*1.55+this.face*2)*this.br*.022;p[IX.phi]+=b*1.6;p[IX.lean]+=b*.8;p[IX.th]+=Math.sin(time*2.1-.6)*this.br*1.5;p[IX.ay]+=b*.01;
  // 走路：脚踩住地面，身体从上面过去
  const w=this.pwk+(this.wk-this.pwk)*al;if(w>.01){const f=this.pph+(this.ph-this.pph)*al,A=this.stride,h=.1;p[IX.rz]+=(-A*Math.cos(f)+.1)*w;p[IX.ry]+=Math.max(0,Math.sin(f))*h*w;p[IX.lz]+=(A*Math.cos(f)-.04)*w;p[IX.ly]+=Math.max(0,-Math.sin(f))*h*w;p[IX.hy]+=(Math.cos(f*2)*.012-.01)*w;p[IX.tw]+=Math.cos(f)*6*w;p[IX.phi]+=Math.sin(f*2)*2*w}
  if(this.rig&&p[IX.lh]>0){const s=solve(p,this.S),d=V().copy(s.dir).multiplyScalar(p[IX.lg]).add(s.hr).distanceTo(s.sl),u=Math.max(0,Math.min(1,(d-.53)/.13));p[IX.lh]*=1-u*u*(3-2*u)} // 伸太远时左手自然放开
  const s=solve(p,this.S);this.S=s;this.root.position.set(this.px+(this.x-this.px)*al+this.jx,this.pl+(this.lift-this.pl)*al+p[IX.py],0);this.pit.rotation.x=(this.pp+(this.pitch-this.pp)*al+p[IX.pitch])*D;this.root.rotation.y=this.face*Math.PI/2+p[IX.spin]*D;
  this.torso.position.copy(s.hip);this.torso.quaternion.copy(s.qt);this.pel.position.copy(s.hip);this.pel.quaternion.copy(s.qp);this.head.position.copy(s.nk);this.head.quaternion.copy(s.qh);
  const eR=V(-.75,-1,-.35).applyQuaternion(s.qt),eL=V(.75,-1,-.35).applyQuaternion(s.qt);
  if(this.rig){const lh=Math.max(0,Math.min(1,p[IX.lh])),wo=Math.max(0,Math.min(1,p[IX.wo])),q=(x,y)=>Q().setFromEuler(new T.Euler(x,y,0));
   this.rig.pose(s,q(Math.min(.7,Math.max(0,s.fr.y-.075)*2+(p[IX.rz]<-.42?.35:0)),-.2),q(Math.max(0,s.fl.y-.075)*1.5,.02),this.face,lh,eR,eL);
   this.torso.position.y*=1.1;this.head.position.copy(this.rig.b[5].position);this.wh.position.copy(s.wp).addScaledVector(V().subVectors(this.rig.grip,s.hr),1-wo);this.wh.quaternion.copy(s.qw);
   if(this.wl){this.wl.position.copy(this.rig.gripL);this.wl.quaternion.copy(this.rig.qL)}
   if(this.canopy){const u=this.canopy.userData;u.v=(u.v||0)+((this.open?1:0)-(u.v||0))*.35;const k=.085+.915*u.v;this.canopy.scale.set(k,k,2.1-1.1*u.v);this.canopy.rotation.z+=(this.open===2?.5:0)}
   for(const m of this.mats){m.emissive.copy(this.col);m.emissiveIntensity=this.flash}this.root.updateMatrixWorld(true);return}
  this.limb(s.sr,s.hr,.3,.305,eR,this.ur,this.lr);this.limb(s.sl,s.hl,.3,.305,eL,this.ul,this.ll);
  const hR=V(-.09,-.06,0).applyQuaternion(s.qp).add(s.hip),hL=V(.09,-.06,0).applyQuaternion(s.qp).add(s.hip);
  const a=this.limb(hR,s.fr,.44,.44,V(-.25,.1,1),this.tr,this.cr),c=this.limb(hL,s.fl,.44,.44,V(.2,.1,1),this.tl,this.cl);
  this.fR.position.copy(a);this.fL.position.copy(c);this.fR.rotation.set(Math.min(.7,Math.max(0,s.fr.y-.075)*2+(p[IX.rz]<-.42?.35:0)),-.35,0);this.fL.rotation.set(Math.max(0,s.fl.y-.075)*1.5,.08,0);
  this.wh.position.copy(s.wp);this.wh.quaternion.copy(s.qw);
  for(const m of this.mats){m.emissive.copy(this.col);m.emissiveIntensity=this.flash}
  this.root.updateMatrixWorld(true)}
 cloth(k,t){const wind=.0011;if(this.rig)this.rig.sway(k,this.face);for(const s of this.sc){const o=this[s.part],a=V().copy(s.at).applyMatrix4(o.matrixWorld),n=s.p.length,L=s.len;if(!s.ok||s.p[0].distanceTo(a)>1.2){s.p.forEach((v,i)=>{v.copy(a);v.y-=i*L;s.q[i].copy(v)});s.ok=1}
   for(let i=1;i<n;i++){const v=s.p[i],q=s.q[i],vx=(v.x-q.x)*.94,vy=(v.y-q.y)*.94,vz=(v.z-q.z)*.94;q.copy(v);v.x+=(vx+wind*1.5+Math.sin(t*2.2+i*.7+s.i*2)*.0007)*k;v.y+=(vy-.0024)*k;v.z+=(vz+Math.cos(t*1.7+i*.6+s.i*3)*.0006)*k}
   for(let r=0;r<5;r++){s.p[0].copy(a);for(let i=1;i<n;i++){const u=s.p[i-1],v=s.p[i],d=V().subVectors(v,u),l=d.length()||1,e=(l-L)/l;if(i===1)v.addScaledVector(d,-e);else{u.addScaledVector(d,e*.5);v.addScaledVector(d,-e*.5)}if(v.y<.03)v.y=.03}}
   // 披风和围巾不能穿过身体：一定留在背后
   if(this.rig&&this.rig.vr){const bk=V(0,0,-1).applyQuaternion(this.torso.getWorldQuaternion(this.tq=this.tq||Q())).setY(0).normalize(),c=this.torso.getWorldPosition(V());for(let i=1;i<n;i++){const v=s.p[i],m=(.12+Math.min(.14,i*.022))*this.k-((v.x-c.x)*bk.x+(v.z-c.z)*bk.z);if(m>0){v.addScaledVector(bk,m);s.q[i].addScaledVector(bk,m*.9)}}}
   s.p[0].copy(a);const P=s.m.geometry.attributes.position,rx=V(1,0,0).applyQuaternion(o.getWorldQuaternion(this.tq=this.tq||Q())).multiplyScalar(s.w*this.k);for(let i=0;i<n;i++){const v=s.p[i],w=.7+.3*Math.min(1,i/3);P.setXYZ(i*2,v.x+rx.x*w,v.y+rx.y*w,v.z+rx.z*w);P.setXYZ(i*2+1,v.x-rx.x*w,v.y-rx.y*w,v.z-rx.z*w)}P.needsUpdate=true;s.m.geometry.computeVertexNormals()}}
}
