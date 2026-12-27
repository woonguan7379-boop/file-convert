// 金色草原和巨像：手绘背景分层，镜头动时各层移动速度不同
import * as T from 'three';
import {RIM} from './fighter.js';
let s=11;const R=()=>(s=(s*16807)%2147483647)/2147483647;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
// 场地清单
export const STAGES=[['grass','巨像草原','白天，金色的草'],['wall','紅葉の壁','夕阳下的红墙和枫叶'],['night','月下の像','月光、星空、萤火虫'],['snow','雪の鳥居','下雪的神社，石灯笼'],['bamboo','竹林の雨','雨夜的竹林和茶屋'],['castle','炎の城','烧起来的城，满天火星']];
export const RAND=['rand','ランダム','每一场自动换场地'];
export const roll=(id,last)=>{if(id!=='rand')return id;const a=STAGES.map(q=>q[0]).filter(k=>k!==last);return a[Math.random()*a.length|0]};
export function stage(scene,ren){
 const U={time:{value:0},tint:{value:new T.Color(1,1,1)},gd:{value:new T.Color(1,1,1)},ds:{value:0},gk:{value:1},lf:{value:0}},ld=new T.TextureLoader(),bg=[];
 const wait=[];const tex=(n,srgb=1)=>{let t;wait.push(new Promise((ok,no)=>{t=ld.load('./art/'+n+'.jpg',ok,undefined,()=>no(new Error(n)))}));if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
 const flat=o=>{const m=new T.MeshBasicMaterial({fog:false,depthWrite:false,...o});bg.push(m);return m};
 // 天空：两层，云慢慢飘
 const skyT=tex('sky');skyT.wrapS=T.MirroredRepeatWrapping;const sg=new T.PlaneGeometry(200,31);sg.attributes.uv.array.forEach((v,i,a)=>{if(i%2===0)a[i]=v*3.63});
 const skyN=tex('sky_n');skyN.wrapS=T.MirroredRepeatWrapping;const sky=new T.Mesh(sg,flat({map:skyT}));sky.position.set(0,11.5,-62);sky.renderOrder=-10;scene.add(sky);
 // 一条横带：中间是整张图，左右用图边的山镜像接下去
 const band=(name,w,ar,l,r,z,y,ord)=>{const h=w*ar,g=new T.BufferGeometry(),P=[],V=[],I=[];const xs=[[-w/2-w*l*2,0],[-w/2-w*l,l],[-w/2,0],[w/2,1],[w/2+w*r,1-r],[w/2+w*r*2,1]];xs.forEach(([x,u])=>{P.push(x,0,0,x,h,0);V.push(u,0,u,1)});for(let i=0;i<5;i++){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setIndex(I);const m=new T.Mesh(g,flat({map:tex(name+'_c'),alphaMap:tex(name+'_a',0),transparent:true}));m.position.set(0,y,z);m.renderOrder=ord;scene.add(m);return m};
 const statue=band('statue',34,.5625,.33,.22,-46,-1.2,-8),field=band('field',36,668/2048,.45,.45,-17,-3.1,-5);
 // 巨像腰间的云
 const puff=cv(256,128,x=>{for(let i=0;i<34;i++){const a=30+R()*196,b=74+R()*18-Math.sin((a-30)/196*3.14)*22,r=13+R()*20;const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba(255,252,246,.55)');g.addColorStop(1,'rgba(235,232,250,0)');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}});
 // 红墙：一整张手绘，两边镜像接下去；墙脚对准地面
 const WZ=-6.5,ww=16.5,wh=ww*.5625,wallM=(()=>{const g=new T.BufferGeometry(),P=[],V=[],I=[];[[-ww/2-ww*.6,.6],[-ww/2,0],[ww/2,1],[ww/2+ww*.6,.4]].forEach(([x,u])=>{P.push(x,0,0,x,wh,0);V.push(u,0,u,1)});for(let i=0;i<3;i++){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setIndex(I);const m=new T.Mesh(g,flat({map:tex('wall')}));m.position.set(0,-wh*(1-664/900),WZ);m.renderOrder=-9;scene.add(m);return m})();
 // 整张手绘的场地：图、地面线（900 里的第几行）、地面颜色、去色、边光、天光、地光、强度、主光、强度、飘的东西
 const PL={wall:{t:wallM.material.map,y:664,gd:[.92,.62,.44],ds:.15,rim:[1,.66,.28],sk:0xffd9b8,gl:0x8a3a26,hi:1.55,kc:0xffc98a,ki:2.6,lf:1},snow:{deep:1,y:742,gd:[1.02,1.16,1.62],ds:.75,rim:[1,.72,.45],sk:0xc3cfff,gl:0x6f7fb8,hi:1.6,kc:0xffe2c4,ki:2.1,lf:3},bamboo:{t:tex('bamboo'),y:690,gd:[.5,.74,.76],ds:.7,rim:[.42,.95,.9],sk:0x9fd8d6,gl:0x1f4a48,hi:1.5,kc:0xc4f0e6,ki:1.6,lf:4},castle:{t:tex('castle'),y:664,gd:[.95,.55,.34],ds:.3,rim:[1,.5,.14],sk:0xffb486,gl:0x7a2c10,hi:1.4,kc:0xffa45c,ki:2.5,lf:5}};
 // 有前后感的场地：一张大图加一张深度图。镜头左右移动时，近的灯笼、鸟居和远的山移动得不一样快
 const DH=wh*.8,DW=DH*2100/900,dU={map:{value:tex('snow')},dep:{value:tex('snow_d',0)},cx:{value:0},time:U.time,tint:U.tint},deep=new T.Mesh(new T.PlaneGeometry(DW*1.8,DH),new T.ShaderMaterial({depthWrite:false,uniforms:dU,vertexShader:`varying vec2 u;void main(){u=vec2((uv.x-.5)*1.8+.5,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map,dep;uniform float cx,time;uniform vec3 tint;varying vec2 u;vec2 mr(vec2 p){p.x=p.x<0.?-p.x:p.x>1.?2.-p.x:p.x;return p;}
  void main(){vec2 q=u;float k=cx*${(.58/DW).toFixed(5)};float d=1.;for(int i=0;i<20;i++){q.x=u.x-k*(1.-d)*1.0;if(texture2D(dep,mr(q)).r>=d)break;d-=.05;}
  float hi=d+.05,lo=d;for(int i=0;i<3;i++){float m=(hi+lo)*.5;vec2 p=vec2(u.x-k*(1.-m),u.y);if(texture2D(dep,mr(p)).r>=m){lo=m;q=p;}else hi=m;}
  q=mr(q);vec3 c=texture2D(map,q).rgb;float w=smoothstep(.12,.5,c.r-c.b)*smoothstep(.45,.9,c.r)*step(q.y,.62);c*=1.+w*(.16*sin(time*3.1+floor(q.x*26.)*2.3)+.1*sin(time*7.7+floor(q.x*26.)*5.1)+.12);
  gl_FragColor=vec4(c*tint,1.);
  #include <colorspace_fragment>
  }`}));deep.renderOrder=-9;deep.position.set(0,0,WZ);scene.add(deep);
 const moonT=cv(256,256,x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,250,232,1)');g.addColorStop(.30,'rgba(255,248,226,1)');g.addColorStop(.325,'rgba(190,210,255,.42)');g.addColorStop(.6,'rgba(120,160,255,.14)');g.addColorStop(1,'rgba(90,130,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);x.globalAlpha=.10;x.fillStyle='#8f9cc4';for(const[a,b,c]of[[112,118,12],[140,140,9],[132,106,6],[118,144,7]]){x.beginPath();x.arc(a,b,c,0,7);x.fill()}});
 const moon=new T.Mesh(new T.PlaneGeometry(13,13),flat({map:moonT,transparent:true}));moon.position.set(8,8.6,-60);moon.renderOrder=-9;scene.add(moon);
 const mist=[];for(let i=0;i<8;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),flat({map:puff,transparent:true,opacity:.8}));const w=9+R()*8;m.scale.set(w,w*.42,1);m.position.set(-24+i*7,1.8+R()*3.2,-44+R()*8);m.v=(.16+R()*.2);m.renderOrder=-7;scene.add(m);mist.push(m)}
 // 阳光
 const ray=cv(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,240,200,.7)');g.addColorStop(1,'rgba(255,236,190,0)');x.fillStyle=g;x.fillRect(0,0,w,h);x.globalCompositeOperation='destination-in';const k=x.createLinearGradient(0,0,w,0);k.addColorStop(0,'rgba(0,0,0,0)');k.addColorStop(.5,'#000');k.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=k;x.fillRect(0,0,w,h)});
 const rays=[[-9,.9,3.4],[-5.5,.7,2],[-1.5,.62,3]].map(([x,o,w],i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,17),new T.MeshBasicMaterial({map:ray,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.2*o,fog:false}));m.position.set(x+3,5.2,-15);m.rotation.z=.52;m.renderOrder=-4;m.o=.2*o;scene.add(m);return m});
 // 地面
 const tile=tex('tile');tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=8;
 const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:0}),vc=new T.PerspectiveCamera();
 const gu={tile:{value:tile},tint:U.tint,gd:U.gd,ds:U.ds,gk:U.gk,time:U.time,refl:{value:rt.texture},wet:{value:0},tm:{value:new T.Matrix4()},sh:{value:[new T.Vector4(),new T.Vector4()]}};
 const gr=new T.Mesh(new T.PlaneGeometry(80,46),new T.ShaderMaterial({uniforms:gu,vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D tile;uniform vec3 tint,gd;uniform float ds,gk;uniform float time;uniform vec4 sh[2];uniform sampler2D refl;uniform float wet;uniform mat4 tm;varying vec3 w;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 g=w.xz;vec3 c=texture2D(tile,g*vec2(.21,.24)).rgb;c*=c;c*=vec3(1.12,1.05,.93);
  float gn=n(g*3.)*.6+n(g*9.)*.4;vec3 gold=mix(vec3(.46,.24,.05),vec3(.86,.55,.16),gn);
  float e=smoothstep(1.5,2.3,(g.y>0.?g.y*.42:-g.y)+(n(g*1.6)-.5)*1.2);c=mix(c,gold,e*gk);c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),ds)*gd;
  float cl=smoothstep(.35,.7,n(g*.22+vec2(time*.05,0.)));c*=mix(1.,.72,cl*.8);
  float d=1.;for(int i=0;i<2;i++){vec2 q=(g-sh[i].xy-vec2(.34,-.1))/vec2(sh[i].z*1.35,sh[i].z*.5);d*=1.-sh[i].w*exp(-dot(q,q)*1.5);}c=mix(c*vec3(.6,.6,.75),c,d);
  c*=tint;{float pd=smoothstep(.38,.62,n(g*.75+3.7)*.65+n(g*2.3)*.35),wm=wet*(1.-e*gk)*mix(.35,1.,pd);vec2 rp=(vec2(n(g*7.+time*.6),n(g*7.-time*.5+9.))-.5)*mix(.03,.006,pd);vec3 V=normalize(cameraPosition-w);float fr=.22+.78*pow(1.-max(V.y,0.),3.);vec4 tc=tm*vec4(w.x,0.,w.z,1.);vec2 ruv=tc.xy/tc.w*.5+.5;vec3 rc=vec3(0.);for(int i=0;i<5;i++)rc+=texture2D(refl,ruv+rp+vec2(0.,float(i-2)*mix(.006,.0012,pd))).rgb;c=mix(c*(1.-.35*wm),rc*.26,clamp(wm*fr*1.7,0.,.9));}gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`}));gr.rotation.x=-Math.PI/2;gr.position.z=5;gr.renderOrder=-3;scene.add(gr);
 // 会摇的草：一丛一丛，风一阵一阵吹过去
 const tuft=(white)=>cv(256,256,(x,w,h)=>{x.lineCap='round';for(let i=0;i<30;i++){const b=w/2+(R()-.5)*92,t=b+(R()-.3)*96,H=h*(.32+R()*.5),L=36+R()*22;const g=x.createLinearGradient(0,h,0,h-H);g.addColorStop(0,`hsl(28 70% ${22+R()*8}%)`);g.addColorStop(.6,`hsl(${36+R()*8} 78% ${L}%)`);g.addColorStop(1,`hsl(46 88% ${L+20}%)`);x.fillStyle=g;x.beginPath();x.moveTo(b-4.5,h);x.quadraticCurveTo(b-2,h-H*.6,t,h-H);x.quadraticCurveTo(b+4,h-H*.55,b+4.5,h);x.fill()}
  if(white)for(let i=0;i<7;i++){const b=w/2+(R()-.5)*70,t=b+22+R()*48,H=h*(.72+R()*.22);x.strokeStyle='#a8762f';x.lineWidth=2.4;x.beginPath();x.moveTo(b,h);x.quadraticCurveTo(b,h-H*.7,t,h-H);x.stroke();for(let k=0;k<70;k++){const u=R(),px=t+u*u*26-6,py=h-H-4+u*62,l=9+R()*13,a=.95+R()*.5;x.strokeStyle=`rgba(255,${244-R()*22|0},${220-R()*50|0},${.45+R()*.45})`;x.lineWidth=1.3;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a)*l*.7,py+Math.sin(a)*l*.3,px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}}});
 const field2=(n,map,f)=>{const g=new T.PlaneGeometry(1,1,1,4);g.translate(0,.5,0);const ig=new T.InstancedBufferGeometry();ig.index=g.index;ig.attributes.position=g.attributes.position;ig.attributes.uv=g.attributes.uv;const a=new Float32Array(n*4),b=new Float32Array(n*2),L=Array.from({length:n},f).sort((p,q)=>p[1]-q[1]);L.forEach((v,i)=>{a.set([v[0],v[1],v[2],v[3]],i*4);b.set([v[4]??1,v[5]??0],i*2)});ig.setAttribute('i',new T.InstancedBufferAttribute(a,4));ig.setAttribute('k',new T.InstancedBufferAttribute(b,2));ig.instanceCount=n;
  const m=new T.Mesh(ig,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{map:{value:map},time:U.time,tint:U.tint,gd:U.gd,ds:U.ds},vertexShader:`attribute vec4 i;attribute vec2 k;uniform float time;varying vec2 u;varying float c,b;void main(){u=uv;c=k.x;b=k.y;float y=position.y;float g=sin(i.x*.55-time*1.5+i.y*.3);float w=(.16+.16*g+.05*sin(time*4.3+i.x*3.))*y*y;vec3 p=vec3(i.x+position.x*i.z+w*i.w,position.y*i.w-.04-w*w*.3,i.y);c*=1.+.16*g*y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`uniform sampler2D map;uniform vec3 tint,gd;uniform float ds;varying vec2 u;varying float c,b;void main(){vec4 t=texture2D(map,u);if(t.a<.05)discard;vec3 q=t.rgb*c;q=mix(q,vec3(.1,.055,.02),b);q=mix(q,vec3(dot(q,vec3(.3,.59,.11))),ds)*gd;gl_FragColor=vec4(q*tint,t.a);
  #include <colorspace_fragment>
  }`}));m.frustumCulled=false;scene.add(m);return m};
 const T1=tuft(0),T2=tuft(1);
 const gr1=field2(330,T1,()=>{const z=-1.9-Math.pow(R(),1.3)*11,q=.75+R()*.5;return[-13+R()*26,z,q*1.15,q*(.62+R()*.4),.86+R()*.34]});gr1.renderOrder=-2;
 const gr2=field2(90,T2,()=>{const z=-2.3-R()*8,q=.95+R()*.6;return[-12+R()*24,z,q*1.1,q*1.15,1]});gr2.renderOrder=-1;
 const gr3=field2(34,T1,()=>{const q=.5+R()*.3;return[-9+R()*18,3.3+R()*.8,q*1.3,q*.5,.8,.3]});gr3.renderOrder=6;
 // 飘的叶子
 const pn=150,pp=new Float32Array(pn*3);for(let i=0;i<pn;i++)pp.set([R(),R(),R()],i*3);const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
 const spl=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:U.time,px:{value:1},tint:U.tint,lf:U.lf},vertexShader:`uniform float time,px,lf;varying float a,h;void main(){vec3 q=position;h=q.y;if(lf>2.5){float s=lf>4.5?-.16-q.x*.14:lf>3.5?1.7+q.x*.5:.1+q.x*.07;float y=1.-fract(q.y+time*s);float dr=lf>3.5&&lf<4.5?-.9*(1.-y):sin(time*(.7+q.z)+q.x*50.)*.35;vec3 p=vec3(q.x*18.-9.+dr,y*5.4,-6.+q.z*8.);a=time*5.+q.x*60.;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=px*(lf>4.5?30.+q.z*26.:lf>3.5?230.:36.+q.x*40.)/-v.z;gl_Position=projectionMatrix*v;return;}if(q.z>.47){gl_Position=vec4(9.,9.,9.,1.);return;}q.z=q.z/.47;float t=time*(.05+q.z*.05);float x=fract(q.x+t);vec3 p=vec3(x*18.-9.,.15+q.y*4.2+sin(time*1.2+q.x*40.)*.28,-7.+q.z*8.5);a=time*(2.+q.x*3.)+q.y*9.;h=q.y;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=px*(62.+q.x*46.)/-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`uniform vec3 tint;uniform float lf;varying float a,h;void main(){if(lf>2.5){vec2 p=gl_PointCoord-.5;float g;vec3 k;if(lf>4.5){g=exp(-dot(p,p)*52.)*(.6+.4*sin(a));k=mix(vec3(1.,.36,.06),vec3(1.,.8,.3),h);}else if(lf>3.5){float x=p.x+p.y*.17;g=smoothstep(.012,.0,abs(x))*smoothstep(.5,.1,abs(p.y))*.34;k=vec3(.78,.95,1.);}else{g=smoothstep(.36,.12,length(p))*.9;k=vec3(.96,.98,1.);}if(g<.02)discard;gl_FragColor=vec4(k*tint,g);
  #include <colorspace_fragment>
  return;}if(lf>1.5){float d=length(gl_PointCoord-.5);float g=exp(-d*d*60.)*(.45+.55*sin(a*1.3));if(g<.02)discard;gl_FragColor=vec4(vec3(.75,1.,.35)*tint,g);
  #include <colorspace_fragment>
  return;}vec2 p=gl_PointCoord-.5;float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;p.y/=.34+.3*abs(sin(a*.7));float r=length(p*vec2(1.,1.4));if(r>.4)discard;vec3 k=mix(vec3(.95,.52,.1),vec3(1.,.86,.5),h);if(lf>.5)k=mix(vec3(.72,.06,.03),vec3(1.,.34,.06),h);gl_FragColor=vec4(k*tint*(.8+.3*s),.95);
  #include <colorspace_fragment>
  }`}));spl.frustumCulled=false;scene.add(spl);
 // 金属用的环境反光
 const eT=cv(16,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);[[0,'#2f63c4'],[.35,'#4a6f9a'],[.46,'#fff6e0'],[.50,'#ffdf9a'],[.54,'#3a2c22'],[1,'#15100d']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,w,h)}),eS=new T.Scene();eS.add(new T.Mesh(new T.SphereGeometry(20,24,24),new T.MeshBasicMaterial({map:eT,side:T.BackSide})));const lm=new T.Mesh(new T.SphereGeometry(3,12,12),new T.MeshBasicMaterial({color:new T.Color(9,8,6)}));lm.position.set(-9,10,8);eS.add(lm);scene.environment=new T.PMREMGenerator(ren).fromScene(eS,.02).texture;scene.environmentIntensity=.85;
 const hemi=new T.HemisphereLight(0xcfdcff,0xe8b060,1.75);scene.add(hemi);const key=new T.DirectionalLight(0xfff0d0,2.5);key.position.set(-4,5,5);scene.add(key,key.target);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-6.5,right:6.5,top:5,bottom:-3,near:1,far:26});key.shadow.bias=-.0006;key.shadow.normalBias=.018;key.shadow.radius=3;const KP=new T.Vector3();
 const shp=new T.Mesh(new T.PlaneGeometry(40,14),new T.ShadowMaterial({color:0x0a0818,opacity:.62,transparent:true,depthWrite:false,fog:false}));shp.rotation.x=-Math.PI/2;shp.position.y=.004;shp.receiveShadow=true;shp.renderOrder=-2.9;scene.add(shp);
 const day={skyT,st:statue.material.map,fi:field.material.map},nt={st:tex('statue_n'),fi:tex('field_n')};
 const st={ready:Promise.all(wait),id:'grass',set(id){st.id=id;const L=PL[id],w=!!L,n=id==='night';for(const m of[sky,statue,field,gr1,gr2,gr3,...mist])m.visible=!w;wallM.visible=w&&!L.deep;deep.visible=w&&!!L.deep;if(L){if(L.deep)deep.position.y=DH/2-DH*(1-L.y/900);else{wallM.material.map=L.t;wallM.position.y=-wh*(1-L.y/900)}}for(const m of rays)m.visible=!n;moon.visible=n;
   sky.material.map=n?skyN:skyT;statue.material.map=n?nt.st:day.st;field.material.map=n?nt.fi:day.fi;for(const m of mist)m.material.opacity=n?.22:.8;
   gr.position.z=w?WZ+23:5;U.gk.value=w?0:1;U.ds.value=n?.55:w?L.ds:0;U.gd.value.setRGB(...(n?[.30,.44,.80]:w?L.gd:[1,1,1]));U.lf.value=n?2:w?L.lf:0;
   hemi.color.set(n?0x8fb0ff:w?L.sk:0xcfdcff);hemi.groundColor.set(n?0x26325e:w?L.gl:0xe8b060);hemi.intensity=n?1.35:w?L.hi:1.75;key.color.set(n?0xb9ceff:w?L.kc:0xfff0d0);key.intensity=n?1.6:w?L.ki:2.5;KP.set(...(n?[5,4.4,4]:w?[6.5,3.3,4]:[-6.5,3.3,4]));hemi.intensity*=.62;key.intensity*=1.35;gu.wet.value=({grass:.1,wall:.5,night:.62,snow:.22,bamboo:.95,castle:.6})[id];RIM.value.setRGB(...(n?[.55,.72,1]:w?L.rim:[1,.93,.74]))},gr,spl,U,t:0,fl:0,dk:0,dt:0,col:new T.Color(1,1,1)},one=new T.Color(1,1,1),q=new T.Color();
 st.flash=(c,a)=>{st.col.set(c);st.fl=Math.max(st.fl,a)};st.dark=n=>{st.dt=n};
 st.step=k=>{if(st.dt>0)st.dt--;st.dk+=((st.dt>0?1:0)-st.dk)*.2;st.t+=k/60;st.fl*=k<1?.95:.87;if(st.fl<.01)st.fl=0};
 st.wide=w=>{statue.scale.setScalar(w?.82:.62);statue.position.set(w?-1:-1.9,w?-1.4:1.1,-46);field.scale.setScalar(w?1:.8);field.position.y=w?-4.9:-3.2};
 // 重击时背景压暗、染色，人物就跳出来
 st.draw=x=>{const t=st.t;dU.cx.value=x;U.time.value=t;q.copy(st.col).multiplyScalar(.42).lerp(one,.14);U.tint.value.copy(one).lerp(q,Math.min(1,st.fl)*.92).multiplyScalar(1-.72*st.dk);for(const m of bg)m.color.copy(U.tint.value);skyT.offset.x=t*.0011;skyN.offset.x=t*.0003;moon.position.x=8+x*.8;sky.position.x=x*.86;for(const m of mist){m.position.x+=m.v*.012;if(m.position.x>30)m.position.x=-30}rays.forEach((m,i)=>m.material.opacity=m.o*(.75+.25*Math.sin(t*.5+i*2))*(1-st.dk))};
 // 地面倒影：从地下的镜像镜头再画一次
 const rp=new T.Vector3(),rd=new T.Vector3(),ru=new T.Vector3(),pl=new T.Plane(),cp=new T.Vector4(),qv=new T.Vector4(),ds2=new T.Vector2();
 st.mirror=cam=>{key.target.position.set(cam.position.x,0,0);key.position.copy(KP).add(key.target.position);if(gu.wet.value<.05)return;ren.getDrawingBufferSize(ds2);const w=ds2.x>>1,h=ds2.y>>1;if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  rp.setFromMatrixPosition(cam.matrixWorld);cam.getWorldDirection(rd);ru.set(0,1,0).applyQuaternion(cam.quaternion);vc.position.set(rp.x,-rp.y,rp.z);vc.up.set(ru.x,-ru.y,ru.z);vc.lookAt(rp.x+rd.x,-(rp.y+rd.y),rp.z+rd.z);vc.updateMatrixWorld(true);
  vc.projectionMatrix.copy(cam.projectionMatrix);gu.tm.value.multiplyMatrices(vc.projectionMatrix,vc.matrixWorldInverse.copy(vc.matrixWorld).invert());
  pl.set(ru.set(0,1,0),-.01).applyMatrix4(vc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const pm=vc.projectionMatrix,e=pm.elements;qv.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(qv));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;vc.projectionMatrixInverse.copy(pm).invert();
  const vis=[gr,shp,gr3].map(o=>[o,o.visible]);vis.forEach(v=>v[0].visible=false);const sa=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(rt);ren.clear();ren.render(scene,vc);ren.setRenderTarget(null);ren.shadowMap.autoUpdate=sa;vis.forEach(v=>v[0].visible=v[1])};
 st.set('grass');return st}
