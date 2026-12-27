// 素材处理：压缩 VRoid 角色（只换贴图字节，不动索引），并把 CC0 动画库重定向成统一人形动画。
// 用法: node tools/build-assets.mjs <原始素材目录>
import fs from 'fs'; import sharp from 'sharp'; import zlib from 'zlib';
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
globalThis.self = globalThis; globalThis.ProgressEvent ??= class {};
const SRC = process.argv[2];
async function vrm(name, out) {
  const b = fs.readFileSync(`${SRC}/_v-idol_vidol-agent-sample-${name}/package/model.vrm`);
  const L = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + L)), B = b.subarray(28 + L);
  const rep = new Map();
  for (const im of j.images) {
    const v = j.bufferViews[im.bufferView], d = B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const m = await sharp(d).metadata(), n = im.name || '';
    let w = m.width; if (/Thumbnail/.test(n)) w = 4; else if (/nml/.test(n)) w = Math.min(w, 512); else if (/spe|Matcap/.test(n)) w = 256; else w = Math.min(w, 1024);
    rep.set(im.bufferView, w === 4 ? await sharp({ create: { width: 4, height: 4, channels: 3, background: '#000' } }).webp().toBuffer() : await sharp(d).resize(w).webp({ quality: /nml/.test(n) ? 80 : 88, alphaQuality: 90 }).toBuffer());
    im.mimeType = 'image/webp';
  }
  const parts = []; let off = 0;
  j.bufferViews.forEach((v, i) => { const d = rep.get(i) || B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const p = (4 - off % 4) % 4; if (p) { parts.push(Buffer.alloc(p)); off += p; } v.byteOffset = off; v.byteLength = d.length; parts.push(d); off += d.length; });
  const tail = (4 - off % 4) % 4; parts.push(Buffer.alloc(tail)); off += tail; j.buffers = [{ byteLength: off }];
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const h = Buffer.alloc(20); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + off, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(off, 0); h2.writeUInt32LE(0x004E4942, 4);
  const z = zlib.gzipSync(Buffer.concat([h, js, h2, ...parts]), { level: 9 }); fs.writeFileSync(`assets/${out}.vrm.gz`, z); console.log(out, (z.length / 1e6).toFixed(2), 'MB');
}
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const parse = f => { const b = fs.readFileSync(f); return new Promise((r, e) => loader.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, e)); };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const SIDE = (l, L) => ({ ['shoulder' + L]: 0 });
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot'];
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', leftUpperArm: 'chest', leftLowerArm: 'leftUpperArm', leftHand: 'leftLowerArm', rightUpperArm: 'chest', rightLowerArm: 'rightUpperArm', rightHand: 'rightLowerArm', leftUpperLeg: 'hips', leftLowerLeg: 'leftUpperLeg', leftFoot: 'leftLowerLeg', rightUpperLeg: 'hips', rightLowerLeg: 'rightUpperLeg', rightFoot: 'rightLowerLeg' };
const QMAP = { hips: 'Hips', spine: 'Abdomen', chest: 'Chest', neck: 'Neck', head: 'Head', leftUpperArm: 'UpperArmL', leftLowerArm: 'LowerArmL', leftHand: 'WristL', rightUpperArm: 'UpperArmR', rightLowerArm: 'LowerArmR', rightHand: 'WristR', leftUpperLeg: 'UpperLegL', leftLowerLeg: 'LowerLegL', leftFoot: 'FootL', rightUpperLeg: 'UpperLegR', rightLowerLeg: 'LowerLegR', rightFoot: 'FootR' };
const KMAP = { hips: 'hips', spine: 'spine', chest: 'chest', head: 'head', leftUpperArm: 'upperarml', leftLowerArm: 'lowerarml', leftHand: 'handl', rightUpperArm: 'upperarmr', rightLowerArm: 'lowerarmr', rightHand: 'handr', leftUpperLeg: 'upperlegl', leftLowerLeg: 'lowerlegl', leftFoot: 'footl', rightUpperLeg: 'upperlegr', rightLowerLeg: 'lowerlegr', rightFoot: 'footr' };
const DIR = b => /left(Upper|Lower)Arm/.test(b) ? ['x', 1] : /right(Upper|Lower)Arm/.test(b) ? ['x', -1] : /Leg/.test(b) ? ['y', -1] : null;
const NEXT = { leftUpperArm: 'leftLowerArm', leftLowerArm: 'leftHand', rightUpperArm: 'rightLowerArm', rightLowerArm: 'rightHand', leftUpperLeg: 'leftLowerLeg', leftLowerLeg: 'leftFoot', rightUpperLeg: 'rightLowerLeg', rightLowerLeg: 'rightFoot' };
const clips = {};
function bake(root, anims, map, rest, list) {
  const node = n => { let r; root.traverse(o => { if (o.name.replace(/[._]/g, '') === n) r ??= o; }); if (!r) throw Error('no bone ' + n); return r; };
  const N = {}; for (const b in map) N[b] = node(map[b]);
  const R0 = rest(N), wq = o => o.getWorldQuaternion(new THREE.Quaternion()), wp = o => o.getWorldPosition(new THREE.Vector3());
  const C = {}, hipH = R0.hips.p.y;
  for (const b in N) { const d = DIR(b); C[b] = new THREE.Quaternion(); if (d) { const t = (d[0] === 'x' ? X : Y).clone().multiplyScalar(d[1]); C[b].setFromUnitVectors(t, R0[NEXT[b]].p.clone().sub(R0[b].p).normalize()); } }
  for (const s of ['left', 'right']) C[s + 'Hand'].copy(C[s + 'LowerArm']);
  const mixer = new THREE.AnimationMixer(root);
  for (const [src, out] of list) {
    const c = anims.find(a => a.name === src); if (!c) throw Error('no clip ' + src);
    mixer.stopAllAction(); const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.reset().play();
    const n = Math.max(2, Math.round(c.duration * 30) + 1), q = [], h = [];
    for (let f = 0; f < n; f++) {
      mixer.setTime(Math.min(c.duration - 1e-4, f / 30)); root.updateMatrixWorld(true); const T = {};
      for (const b of BONES) { if (N[b]) T[b] = wq(N[b]).multiply(R0[b].q.clone().invert()).multiply(C[b]); else T[b] = T[PARENT[b]].clone().slerp(wq(N.head).multiply(R0.head.q.clone().invert()), .5); }
      for (const b of BONES) { const l = PARENT[b] ? T[PARENT[b]].clone().invert().multiply(T[b]) : T[b]; if (l.w < 0) l.set(-l.x, -l.y, -l.z, -l.w); q.push(...[l.x, l.y, l.z, l.w].map(v => Math.round(v * 32767))); }
      const p = wp(N.hips).sub(R0.hips.p).divideScalar(hipH); h.push(...[p.x, p.y, p.z].map(v => Math.round(THREE.MathUtils.clamp(v, -2, 2) * 16000)));
    }
    clips[out] = { n, d: c.duration, data: Buffer.from(new Int16Array([...q, ...h]).buffer) };
  }
}
await MeshoptDecoder.ready;
for (const [n, o] of [['a', 'girl'], ['b', 'violet'], ['c', 'boy']]) await vrm(n, o);
{ const g = await parse(`${SRC}/_netforge_asset-library-files/package/library/lowpoly/adventurer.glb`);
  let sk; g.scene.traverse(o => { if (o.isSkinnedMesh && (!sk || o.skeleton.bones.length > sk.skeleton.bones.length)) sk = o; }); g.scene.updateMatrixWorld(true);
  const all = []; g.scene.traverse(o => o.isSkinnedMesh && all.push(o));
  const rest = N => { const r = {}; for (const b in N) for (const s of all) { const i = s.skeleton.bones.indexOf(N[b]); if (i < 0) continue; const m = s.skeleton.boneInverses[i].clone().invert().premultiply(s.bindMatrix.clone().invert()).premultiply(s.matrixWorld); const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); m.decompose(p, q, sc); r[b] = { p, q }; break; }
    for (const b in r) console.log('rest', b, r[b].p.toArray().map(v => v.toFixed(2)).join(' ')); return r; };
  const P = 'CharacterArmature|';
  bake(g.scene, g.animations, QMAP, rest, [['Idle_Neutral', 'idle'], ['Idle_Sword', 'ready'], ['Walk', 'walk'], ['Run', 'run'], ['Roll', 'roll'], ['Sword_Slash', 'slash'], ['HitRecieve', 'hit'], ['Death', 'death'], ['Wave', 'wave'], ['Interact', 'interact']].map(([a, b]) => [P + a, b])); }
const K = f => parse(`${SRC}/_nice2dev_assets-3d-games/package/files/kaykit-animations/rig-medium-${f}.glb`);
const tp = await K('general'), T = tp.animations.find(a => a.name === 'T-Pose');
for (const [f, l] of [['general', [['Throw', 'throw'], ['Use_Item', 'use']]], ['simulation', [['Cheering', 'cheer']]], ['combat-melee', [['Melee_2H_Attack_Slice', 'slice'], ['Melee_2H_Attack_Chop', 'chop'], ['Melee_2H_Attack_Spin', 'spin'], ['Melee_1H_Attack_Slice_Diagonal', 'diag'], ['Melee_1H_Attack_Slice_Horizontal', 'horiz']]]]) {
  const g = await K(f); const rest = N => { const mx = new THREE.AnimationMixer(g.scene); mx.clipAction(T).play(); mx.setTime(0); g.scene.updateMatrixWorld(true); const r = {}; for (const b in N) r[b] = { p: N[b].getWorldPosition(new THREE.Vector3()), q: N[b].getWorldQuaternion(new THREE.Quaternion()) }; mx.stopAllAction(); return r; };
  bake(g.scene, g.animations, KMAP, rest, l);
}
let off = 0; const idx = {}; for (const k in clips) { const c = clips[k]; idx[k] = [off, c.n, +c.d.toFixed(3)]; off += c.data.length; }
fs.writeFileSync('assets/anims.bin.gz', zlib.gzipSync(Buffer.concat(Object.values(clips).map(c => c.data)), { level: 9 })); fs.writeFileSync('assets/anims.json', JSON.stringify({ bones: BONES, idx }));
console.log(idx);
