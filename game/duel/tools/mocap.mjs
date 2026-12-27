// 读取 Quaternius Universal Animation Library（CC0）的 GLB，输出每帧的人体关键数据
// 坐标：+z 是角色正前方，+x 是角色左边，y 向上
import fs from 'fs';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.self??=globalThis;globalThis.ProgressEvent??=class{};
const NM={hips:['pelvis','DEF-hips'],ch:['spine_03','DEF-spine003'],hd:['Head','DEF-head'],nk:['neck_01','DEF-neck'],
 uR:['upperarm_r','DEF-upper_armR'],fR:['lowerarm_r','DEF-forearmR'],hR:['hand_r','DEF-handR'],iR:['index_01_r','DEF-f_index01R'],pR:['pinky_01_r','DEF-f_pinky01R'],mR:['middle_01_r','DEF-f_middle01R'],
 uL:['upperarm_l','DEF-upper_armL'],fL:['lowerarm_l','DEF-forearmL'],hL:['hand_l','DEF-handL'],mL:['middle_01_l','DEF-f_middle01L'],
 tR:['thigh_r','DEF-thighR'],kR:['calf_r','DEF-shinR'],aR:['foot_r','DEF-footR'],oR:['ball_r','DEF-toeR'],tL:['thigh_l','DEF-thighL'],kL:['calf_l','DEF-shinL'],aL:['foot_l','DEF-footL'],oL:['ball_l','DEF-toeL']};
export async function load(file){const b=fs.readFileSync(file),g=await new Promise((ok,no)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',ok,no));
 const N={};for(const k in NM){for(const n of NM[k]){const o=g.scene.getObjectByName(n);if(o){N[k]=o;break}}if(!N[k])throw Error('缺骨头 '+k)}
 const mix=new T.AnimationMixer(g.scene),pos=o=>o.getWorldPosition(new T.Vector3()),rot=o=>o.getWorldQuaternion(new T.Quaternion());
 const set=(c,t)=>{mix.stopAllAction();const a=mix.clipAction(c);a.reset().play();a.setLoop(T.LoopOnce);a.clampWhenFinished=true;mix.setTime(Math.min(t,c.duration-1e-4));g.scene.updateMatrixWorld(true)};
 const rest=(()=>{set(g.animations.find(c=>c.name==='A_TPose'),0);const r={};for(const k in N)r[k]={p:pos(N[k]),q:rot(N[k])};return r})();
 return{names:g.animations.map(c=>c.name),rest,sample(name,fps=60){const c=g.animations.find(c=>c.name===name);if(!c)throw Error(name);const n=Math.round(c.duration*fps),o=[];for(let i=0;i<=n;i++){set(c,i/fps);const f={};for(const k in N)f[k]={p:pos(N[k]),q:rot(N[k]).multiply(rest[k].q.clone().invert())};o.push(f)}return o}}}
