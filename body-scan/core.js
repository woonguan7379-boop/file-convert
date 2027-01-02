// 轮廓 → 特征 → 体重 / 腰围 / 臀围。与 tools/feat.py 逐行对应，改一边必须改另一边。
export const N = 64;

// 只保留最大的连通区域（4 邻接），去掉背景杂点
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

const rowAt = (b, i) => Math.min(b.bottom - 1, b.top + Math.floor((i + 0.5) * b.H / N));

export function frontFeatures(c, w, h) {
  const m = c.mask, b = bounds(m, w, h), run = [], tot = [];
  let sx = 0, n = 0;
  for (let y = b.top + Math.floor(0.2 * b.H); y < b.top + Math.floor(0.5 * b.H); y++)
    for (let x = 0; x < w; x++) if (m[y * w + x]) { sx += x; n++; }
  const cx = Math.floor(sx / n), spans = [];
  for (let i = 0; i < N; i++) {
    const o = rowAt(b, i) * w;
    let t = 0; for (let x = 0; x < w; x++) t += m[o + x];
    tot.push(t / b.H);
    if (!m[o + cx]) { run.push(0); spans.push(null); continue; }
    let a = cx, z = cx;
    while (a > 0 && m[o + a - 1]) a--;
    while (z < w - 1 && m[o + z + 1]) z++;
    run.push((z - a + 1) / b.H); spans.push([a, z]);
  }
  return { x: [...run, ...tot, c.area / b.H / b.H], bounds: b, spans };
}

export function sideFeatures(c, w, h) {
  const m = c.mask, b = bounds(m, w, h), run = [], tot = [];
  for (let i = 0; i < N; i++) {
    const o = rowAt(b, i) * w;
    let t = 0, r = 0, mx = 0;
    for (let x = 0; x < w; x++) { if (m[o + x]) { t++; r++; if (r > mx) mx = r; } else r = 0; }
    run.push(mx / b.H); tot.push(t / b.H);
  }
  return { x: [...run, ...tot, c.area / b.H / b.H], bounds: b };
}

export function predict(model, front, side, male, heightCm) {
  const h = heightCm / 100;
  const x = [...front, ...side, male ? 1 : 0, h].map((v, i) => (v - model.mean[i]) / model.scale[i]);
  const D = x.length, K = 3;
  const dense = (W, B, v, n) => Array.from({ length: n }, (_, j) => {
    let s = B[j]; const o = j * v.length;
    for (let i = 0; i < v.length; i++) s += W[o + i] * v[i];
    return s;
  });
  if (model.ridge.w.length !== D * K) throw new Error('model shape');
  const r = dense(model.ridge.w, model.ridge.b, x, K), a = [0, 0, 0];
  for (const q of model.mlp) {
    const hid = dense(q.w1, q.b1, x, q.b1.length).map(v => Math.max(0, v));
    dense(q.w2, q.b2, hid, K).forEach((v, i) => { a[i] += v / model.mlp.length; });
  }
  const y = r.map((v, i) => (v + a[i]) / 2 * model.ys[i] + model.ym[i]);
  return limit({ bmi: y[0], waist: y[1] * h, hip: y[2] * h }, male, heightCm);
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// 训练数据之外的极端输入，限制在人体合理范围内
export function limit(p, male, heightCm) {
  const h = heightCm / 100, bmi = clamp(p.bmi, 13, 60);
  const waist = clamp(p.waist, heightCm * 0.33, heightCm * 1.1), hip = clamp(p.hip, heightCm * 0.42, heightCm * 1.1);
  return { weight: bmi * h * h, bmi, waist, hip, fat: bodyFat(male, heightCm, waist) };
}

// RFM 相对脂肪量公式，Woolcott & Bergman 2018 (Sci Rep 8:10980)
export function bodyFat(male, heightCm, waistCm) {
  return clamp((male ? 64 : 76) - 20 * heightCm / waistCm, 3, 60);
}
