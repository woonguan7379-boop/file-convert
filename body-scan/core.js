// 一张照片：人体轮廓 + 关节点 → 身体各处宽度 → 体重 / 腰围 / 臀围。训练和网页共用这一份。

// 只保留最大的连通区域，去掉背景杂点
export function largest(mask, w, h) {
  const label = new Int32Array(w * h), stack = [];
  let id = 0, best = 0, bestSize = 0;
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || label[s]) continue;
    id++; label[s] = id; stack.push(s);
    let size = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % w; size++;
      if (x > 0 && mask[p - 1] && !label[p - 1]) { label[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && mask[p + 1] && !label[p + 1]) { label[p + 1] = id; stack.push(p + 1); }
      if (p >= w && mask[p - w] && !label[p - w]) { label[p - w] = id; stack.push(p - w); }
      if (p < w * (h - 1) && mask[p + w] && !label[p + w]) { label[p + w] = id; stack.push(p + w); }
    }
    if (size > bestSize) { bestSize = size; best = id; }
  }
  const out = new Uint8Array(w * h);
  if (best) for (let i = 0; i < out.length; i++) out[i] = label[i] === best ? 1 : 0;
  return { mask: out, area: bestSize };
}

export function bounds(m, w, h) {
  let top = h, bottom = 0, left = w, right = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) {
    if (y < top) top = y; if (y + 1 > bottom) bottom = y + 1;
    if (x < left) left = x; if (x + 1 > right) right = x + 1;
  }
  return { top, bottom, left, right, H: bottom - top };
}

const T = [.35, .45, .55, .65, .75, .85, .95, 1.05, 1.15];
const mix = (a, b, t) => a + (b - a) * t;

// m: 0/1 轮廓；lm: 33 个关节点 [x, y, 可见度]，坐标为 0–1
// 返回 { ok, why, full, side, L, H, torso, body, lines }
export function measure(m, w, h, lm) {
  const P = i => ({ x: lm[i][0] * w, y: lm[i][1] * h, v: lm[i][2] });
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const sh = mid(P(11), P(12)), hp = mid(P(23), P(24)), L = hp.y - sh.y;
  if (hp.y > h * 1.01) return { ok: false, why: 'crop' };
  if (L < h * .06 || L < 24) return { ok: false, why: 'small' };
  if (Math.abs(hp.x - sh.x) > L * .6) return { ok: false, why: 'lying' };
  const on = (x, y) => x >= 0 && x < w && y >= 0 && y < h && m[y * w + x];
  // 从 x 出发向两边走，直到离开轮廓
  const span = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (!on(x, y)) { let k = 1; const lim = L * .12; while (k < lim && !on(x - k, y) && !on(x + k, y)) k++; if (k >= lim) return null; x = on(x - k, y) ? x - k : x + k; }
    let a = x, b = x; while (on(a - 1, y)) a--; while (on(b + 1, y)) b++;
    return [a, b + 1];
  };
  const shoulder = Math.abs(P(11).x - P(12).x) / L;
  const side = Math.min(1, Math.max(0, (.42 - shoulder) / .25)); // 0 = 正面，1 = 侧面
  const armR = L * .085, lines = [];
  // 手臂在这一行的位置；贴着身体时用来把手臂切掉
  const armAt = (s, e, y) => { const a = P(s), b = P(e); return (y - a.y) * (y - b.y) <= 0 && Math.abs(b.y - a.y) > 1 ? mix(a.x, b.x, (y - a.y) / (b.y - a.y)) : null; };
  const torso = T.map(t => {
    const y = sh.y + L * t, cx = mix(sh.x, hp.x, Math.min(1, t)), s = span(cx, y);
    if (!s) return null;
    let [a, b] = s;
    if (side < .5) for (const [i, j] of [[11, 13], [13, 15], [15, 19], [12, 14], [14, 16], [16, 20]]) {
      const x = armAt(i, j, y); if (x === null) continue;
      if (x < cx - L * .2 && x + armR > a) a = Math.min(cx, x + armR);
      if (x > cx + L * .2 && x - armR < b) b = Math.max(cx, x - armR);
    }
    lines.push([a, b, y]); return (b - a) / L;
  });
  for (let i = 0; i < T.length; i++) if (torso[i] === null) { // 缺的行用邻近行补
    const n = [1, -1, 2, -2, 3, -3].map(d => torso[i + d]).find(v => v != null); if (n == null) return { ok: false, why: 'mask' }; torso[i] = n; }
  const b = bounds(m, w, h), kn = mid(P(25), P(26)), an = mid(P(27), P(28));
  const standing = kn.y - hp.y > L * .5 && an.y - kn.y > L * .5 && an.y < h * .99 && Math.min(P(27).v, P(28).v) > .3;
  // 坐着或张开腿时，大腿会混进髋部那几行，按腰上方的宽度限制
  if (!standing || Math.abs(P(27).x - P(28).x) > L * 1.3) for (let i = 5; i < T.length; i++) torso[i] = Math.min(torso[i], torso[4] * 1.25);
  const handsUp = Math.min(P(15).y, P(16).y) < P(0).y;
  let full = standing && !handsUp && b.top > 1 && b.bottom < h - 1 && b.H > L * 2.6 && b.H < L * 5.2, body = null;
  if (full) {
    const leg = (i, j, t) => {
      const y = mix(hp.y, kn.y, 1) && (i === 23 ? mix(hp.y, kn.y, t) : mix(kn.y, an.y, t)), q = [0, 1].map(k => mix(P(i + k).x, P(j + k).x, t)), c = (q[0] + q[1]) / 2;
      if (side > .5) { const s = span(c, y); return s && (s[1] - s[0]) / b.H; }
      const r = q.map(x => { const s = span(x, y); return s && (x < c ? Math.min(s[1], c) - s[0] : s[1] - Math.max(s[0], c)) / b.H; }).filter(v => v > 0);
      return r.length ? r.reduce((u, v) => u + v) / r.length : null;
    };
    const legs = [leg(23, 25, .35), leg(23, 25, .7), leg(25, 27, .35)];
    if (legs.some(v => !(v > 0))) full = false;
    else body = [...torso.map(v => v * L / b.H), ...legs, shoulder * L / b.H, L / b.H];
  }
  return { ok: true, full, side, L, H: b.H, torso: [...torso, shoulder], body, lines, bounds: b };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TYPICAL = { m: 168, f: 157 }; // 没填身高时用的假设

function run(M, f, male, h) {
  const z = [...f, male ? 1 : 0, h / 100].map((v, i) => clamp((v - M.mean[i]) / M.scale[i], -4, 4)), x = [...z, ...z.map(v => v * v - 1)];
  return M.w.map((w, k) => (w.reduce((s, c, i) => s + c * x[i], M.b[k])) * M.ys[k] + M.ym[k]);
}
export function maleProb(model, q) {
  const one = v => { const M = model[v + (q.full ? 'Body' : 'Torso')].sex, f = q.full ? q.body : q.torso;
    return 1 / (1 + Math.exp(-f.reduce((s, c, i) => s + clamp((c - M.mean[i]) / M.scale[i], -4, 4) * M.w[i], M.b))); };
  return mix(one('front'), one('side'), q.side);
}

// male: true / false / null（不知道）；heightCm: 数字或 null
export function predict(model, q, male, heightCm) {
  const guessed = male === null; if (guessed) male = maleProb(model, q) >= .5;
  const H = heightCm ?? (male ? TYPICAL.m : TYPICAL.f), h = H / 100, ext = q.full ? 'Body' : 'Torso', f = q.full ? q.body : q.torso;
  const a = run(model['front' + ext], f, male, H), s = run(model['side' + ext], f, male, H), y = a.map((v, i) => mix(v, s[i], q.side));
  const bmi = clamp(y[0], 14, 55), waist = clamp(y[1] * h, H * .33, H * 1.1), hip = clamp(y[2] * h, H * .42, H * 1.1);
  const er = v => model[v + ext].err[heightCm == null ? 1 : 0];
  return { weight: bmi * h * h, bmi, waist, hip, fat: bodyFat(male, H, waist), male, height: H, err: mix(er('front'), er('side'), q.side) };
}

// RFM 相对脂肪量公式，Woolcott & Bergman 2018 (Sci Rep 8:10980)
export function bodyFat(male, heightCm, waistCm) {
  return clamp((male ? 64 : 76) - 20 * heightCm / waistCm, 3, 60);
}
