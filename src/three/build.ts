import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, LatheGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Design, TemplateId } from '../domain/schema';

/**
 * Real geometry for each supported template, built from the same Design the 2D art reads.
 * These are simplified demo models, not patterns or production files.
 * Units are centimetres for clothing, bags and furniture, and millimetres for jewelry.
 */
export interface PartMesh {
  part: string;
  geometry: BufferGeometry;
  /** How many times a pattern repeats across the surface. */
  repeat: [number, number];
}
export interface Model { meshes: PartMesh[]; /** Fixed parts that can't be designed. */ extras: BufferGeometry[]; /** Has an inside worth looking into. */ hollow: boolean }

type P3 = [number, number, number];
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** A grid surface. `wrap` joins the u edges so shading has no visible seam. */
function surface(nu: number, nv: number, at: (u: number, v: number) => P3, wrap = true, uvAt: (u: number, v: number, p: P3) => [number, number] = (u, v) => [u, v]): BufferGeometry {
  const pos: number[] = []; const uv: number[] = []; const idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); pos.push(...p); uv.push(...uvAt(i / nu, j / nv, p)); }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (wrap) {
    const n = g.getAttribute('normal') as BufferAttribute; const v = new Vector3(); const q = new Vector3();
    for (let j = 0; j <= nv; j++) { const [a, b] = [j * w, j * w + nu]; v.fromBufferAttribute(n, a).add(q.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  }
  return g;
}

/** Merges after levelling attributes, since mixed indexed and plain geometry can't be joined. */
function join(list: BufferGeometry[]): BufferGeometry {
  const flat = list.map((g) => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; });
  return mergeGeometries(flat)!;
}
const moved = (g: BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const tube = (pts: P3[], r: number, seg = 48) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), seg, r, 12);

// ---- Clothing --------------------------------------------------------------

/** Height of the top edge at a given distance from the centre line. y = 0 is the shoulder. */
function topEdge(neck: string, x: number, front: boolean, bust: number): number {
  const a = Math.abs(x);
  if (neck === 'sweetheart') return front ? -14 + 3.4 * Math.exp(-(((a - 6.5) / 4) ** 2)) - smooth((a - 11) / (bust - 11)) * 2.5 : -16.5;
  const open = { round: 8, v: 7.5, square: 9.5 }[neck] ?? 8;
  if (a < open) {
    const t = a / open;
    if (!front) return -2.2 * Math.sqrt(1 - t * t);
    if (neck === 'v') return -17 * (1 - t);
    if (neck === 'square') return -12.5 * (1 - smooth((t - 0.93) / 0.07));
    return -9 * Math.sqrt(1 - t * t);
  }
  const tip = bust - 2.6;
  if (a < tip) return -(a - open) * 0.28;
  return lerp(-(tip - open) * 0.28, -17, smooth((a - tip) / (bust - tip)) ** 0.7);
}

interface Trunk { neck: string; hem: number; bust: number; rx: (y: number) => number; folds: (y: number) => number; n: number }
function trunk({ neck, hem, bust, rx, folds, n }: Trunk): BufferGeometry {
  // Depth closes to nothing at the shoulder, which is what joins front to back.
  const rz = (y: number) => rx(y) * (y > -17 ? lerp(0.06, 0.66, smooth(-y / 15)) : 0.66);
  return surface(200, 90, (u, v) => {
    const th = u * TAU; const [s, c] = [Math.sin(th), -Math.cos(th)];
    const y = lerp(hem, topEdge(neck, bust * s, c > 0, bust), v);
    const r = 1 + folds(y) * Math.sin(th * n);
    return [rx(y) * s * r, y, rz(y) * c * r];
  }, true, (u, _v, p) => [u, clamp((p[1] - hem) / -hem)]);
}

const SLEEVES: Record<string, { len: number; r: (t: number) => number }> = {
  short: { len: 19, r: (t) => lerp(7.6, 8.4, t) },
  puff: { len: 20, r: (t) => 7 + 6 * Math.sin(Math.PI * clamp(t * 1.02)) ** 0.8 - 0.8 * t },
  long: { len: 58, r: (t) => lerp(7.4, 4.2, t) },
  loose: { len: 56, r: (t) => 7.2 + 8.5 * t ** 2 },
};
function sleevePair(kind: string, bust: number, thick = 0): BufferGeometry | null {
  const s = SLEEVES[kind];
  if (!s) return null;
  const one = (side: 1 | -1) => surface(48, 40, (u, v) => {
    const t = 1 - v; const a = u * TAU; const r = s.r(t) + thick;
    // Hangs from the armhole, first outwards and then down.
    const lean = 0.5 - 0.18 * t; const d = s.len * t;
    const [cx, cy] = [bust - 4.5 + d * Math.sin(lean), -8.5 - d * Math.cos(lean)];
    const across = Math.cos(a) * r; const cap = t < 0.12 ? (0.12 - t) * 18 * Math.cos(a) : 0;
    return [side * (cx + across * Math.cos(lean) - cap * 0.3), cy + across * Math.sin(lean) + cap, Math.sin(a) * r * 0.86];
  });
  return join([one(1), one(-1)]);
}

function band(rx: (y: number) => number, y1: number, y2: number, depth = 0.66, lift = 0.4): BufferGeometry {
  return surface(96, 6, (u, v) => { const a = u * TAU; const y = lerp(y2, y1, v); const r = rx(y) + lift; return [r * Math.sin(a), y, -(rx(y) * depth + lift) * Math.cos(a)]; });
}

function dress({ options: o, dims }: Design): Model {
  const hem = -dims.length; const bust = 17.5;
  const flare = { column: 0.045, aline: 0.24, full: 0.44 }[o.silhouette] ?? 0.24;
  const rx = (y: number) => {
    if (y > -18) return bust;
    if (y > -37) return lerp(bust, 13, smooth((-y - 18) / 19));
    return 13 + 4.6 * smooth((-y - 37) / 20) + flare * Math.max(0, -y - 40);
  };
  const amount = { column: 0.006, aline: 0.028, full: 0.05 }[o.silhouette] ?? 0.028;
  const meshes: PartMesh[] = [{ part: 'body', geometry: trunk({ neck: o.neckline, hem, bust, rx, folds: (y) => amount * smooth((-y - 40) / 40), n: o.silhouette === 'full' ? 15 : 11 }), repeat: [9, Math.round(dims.length / 11)] }];
  if (o.neckline === 'sweetheart' && o.sleeves === 'none') {
    const strap = (x: number) => tube([[x, -12, 11], [x * 1.05, -3, 5], [x * 1.05, 0, 0], [x, -4, -5], [x * 0.9, -16.5, -11.4]], 0.35);
    meshes[0].geometry = join([meshes[0].geometry, strap(7.5), strap(-7.5)]);
  }
  const s = sleevePair(o.sleeves, bust);
  if (s) meshes.push({ part: 'sleeves', geometry: s, repeat: [4, o.sleeves === 'long' || o.sleeves === 'loose' ? 5 : 2] });
  meshes.push({ part: 'waist', geometry: band(rx, -35.5, -39), repeat: [12, 1] });
  return { meshes, extras: [], hollow: true };
}

function top({ options: o, dims }: Design): Model {
  const hem = -dims.length; const bust = { slim: 17.2, relaxed: 19, boxy: 22 }[o.fit] ?? 19;
  const waist = o.fit === 'slim' ? 14 : bust - 0.6;
  const rx = (y: number) => (y > -18 ? bust : y > -38 ? lerp(bust, waist, smooth((-y - 18) / 20)) : lerp(waist, o.fit === 'slim' ? 17.5 : bust, smooth((-y - 38) / 26)));
  const meshes: PartMesh[] = [{ part: 'body', geometry: trunk({ neck: o.neckline, hem, bust, rx, folds: (y) => 0.014 * smooth((-y - 24) / 30), n: 9 }), repeat: [9, Math.round(dims.length / 11)] }];
  const s = sleevePair(o.sleeves, bust);
  if (s) meshes.push({ part: 'sleeves', geometry: s, repeat: [4, o.sleeves === 'long' || o.sleeves === 'loose' ? 5 : 2] });
  return { meshes, extras: [], hollow: true };
}

function trousers({ options: o, dims }: Design): Model {
  const rise = { high: 29, mid: 25, low: 21 }[o.rise] ?? 25;
  const waist = { high: 13.6, mid: 14.8, low: 16 }[o.rise] ?? 14.8;
  const end = { slim: 7.2, straight: 10, wide: 16.5 }[o.leg] ?? 10;
  const out = { slim: 8.6, straight: 10.2, wide: 17 }[o.leg] ?? 10.2;
  const hip = 19.2; const L = dims.inseam;
  const rx = (y: number) => lerp(waist, hip, smooth(-y / (rise * 0.72)));
  const hem = -(rise + L);
  const uvY = (_u: number, _v: number, p: P3): [number, number] => [_u, clamp((p[1] - hem) / -hem)];
  const seat = surface(120, 30, (u, v) => { const a = u * TAU; const y = lerp(-rise, 0, v); return [rx(y) * Math.sin(a), y, -rx(y) * 0.66 * Math.cos(a)]; }, true, uvY);
  const leg = (side: 1 | -1) => surface(64, 60, (u, v) => {
    const y = lerp(hem, -rise + 5, v); const d = clamp((-rise - y) / L); const a = u * TAU;
    const w = lerp(9.5, end, smooth(d * 1.15)); const cx = lerp(9.6, out, smooth(d)); const fold = 1 + 0.02 * d * Math.sin(a * 7);
    return [side * cx + w * Math.sin(a) * fold, y, -lerp(12.4, end * 0.86, smooth(d * 1.3)) * Math.cos(a) * fold];
  }, true, uvY);
  return { meshes: [{ part: 'legs', geometry: join([seat, leg(1), leg(-1)]), repeat: [8, 9] }, { part: 'waist', geometry: band(rx, 0.4, -4), repeat: [12, 1] }], extras: [], hollow: true };
}

// ---- Bags ------------------------------------------------------------------

/** Rounded rectangle outline: n = 2 is an ellipse, higher is squarer. */
const squircle = (a: number, w: number, d: number, n: number): [number, number] => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [(w / 2) * Math.sign(s) * Math.abs(s) ** (2 / n), -(d / 2) * Math.sign(c) * Math.abs(c) ** (2 / n)];
};
function shell(h: number, size: (t: number) => [number, number], n: number, lift = 0, from = 0, to = 1, fold = 0): BufferGeometry {
  return surface(144, 40, (u, v) => { const t = lerp(from, to, v); const [w, d] = size(t); const [x, z] = squircle(u * TAU, w + lift, d + lift, n); const f = 1 + fold * t ** 6 * Math.sin(u * TAU * 16); return [x * f, t * h, z * f]; });
}
const lid = (y: number, [w, d]: [number, number], n: number) => surface(96, 8, (u, v) => { const [x, z] = squircle(u * TAU, w, d, n); return [x * v, y, z * v]; });

function bag({ options: o, dims }: Design): Model {
  const w = dims.width;
  if (o.shape === 'bucket') {
    const h = w * 1.02; const size = (t: number): [number, number] => { const k = 0.9 + 0.1 * Math.sin(Math.PI * clamp(t * 0.95)) - 0.12 * smooth((t - 0.75) / 0.25); return [w * k, w * 0.82 * k]; };
    return { hollow: true, extras: [], meshes: [
      { part: 'body', geometry: join([shell(h, size, 2.2, 0, 0, 1, 0.045), lid(0.2, size(0), 2.2)]), repeat: [16, 9] },
      { part: 'handle', geometry: tube([[-w * 0.4, h * 0.84, 0], [-w * 0.44, h * 1.2, 0], [0, h * 1.75, 0], [w * 0.44, h * 1.2, 0], [w * 0.4, h * 0.84, 0]], w * 0.02, 80), repeat: [1, 1] },
      { part: 'trim', geometry: shell(h, size, 2.2, 0.7, 0.74, 0.83), repeat: [18, 1] }] };
  }
  if (o.shape === 'baguette') {
    const h = w * 0.48; const d = w * 0.22;
    const flap = surface(48, 24, (u, v) => { const x = lerp(-w / 2, w / 2, u) * 0.985; const drop = h * 0.56 * (1 - (Math.abs(u - 0.5) * 2) ** 2.4); return v < 0.3 ? [x, h + 0.35, lerp(-d / 2, d / 2 + 0.25, v / 0.3)] : [x, h + 0.35 - drop * ((v - 0.3) / 0.7), d / 2 + 0.3]; }, false);
    return { hollow: false, extras: [], meshes: [
      { part: 'body', geometry: join([toCreasedNormals(moved(new RoundedBoxGeometry(w, h, d, 6, h * 0.14), 0, h / 2, 0), 0.6), flap]), repeat: [9, 4] },
      { part: 'handle', geometry: tube([[-w * 0.44, h * 0.92, 0], [-w * 0.4, h * 1.5, 0], [0, h * 2.05, 0], [w * 0.4, h * 1.5, 0], [w * 0.44, h * 0.92, 0]], w * 0.019, 80), repeat: [1, 1] },
      { part: 'trim', geometry: moved(new RoundedBoxGeometry(w * 0.15, w * 0.12, 1, 4, 0.4), 0, h * 0.44, d / 2 + 0.8), repeat: [1, 1] }] };
  }
  const h = w * 0.8; const size = (t: number): [number, number] => [w * lerp(0.87, 1, t), w * 0.4 * lerp(1, 0.86, t)];
  const handle = (z: number) => tube([[-w * 0.23, h * 0.86, z], [-w * 0.22, h * 1.15, z], [0, h * 1.52, z * 0.9], [w * 0.22, h * 1.15, z], [w * 0.23, h * 0.86, z]], w * 0.02, 80);
  const z = w * 0.4 * 0.45;
  return { hollow: true, extras: [], meshes: [
    { part: 'body', geometry: join([shell(h, size, 5), lid(0.2, size(0), 5)]), repeat: [18, 9] },
    { part: 'handle', geometry: join([handle(z), handle(-z)]), repeat: [1, 1] },
    { part: 'trim', geometry: shell(h, size, 5, 0.5, 0.7, 0.85), repeat: [18, 1.4] }] };
}

// ---- Jewelry (mm) ----------------------------------------------------------

const lathe = (pts: [number, number][], seg = 64) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg);

function earrings({ options: o, dims }: Design): Model {
  const S = dims.size; const metal: BufferGeometry[] = []; const stone: BufferGeometry[] = [];
  const r = S * 0.018 + 0.5;
  for (const x of [-S * 0.62 - 6, S * 0.62 + 6]) {
    metal.push(moved(new TubeGeometry(new CatmullRomCurve3([[0, 0, 0], [0, 7, -1], [0, 11, -6], [0, 6, -11], [0, -4, -11]].map((p) => new Vector3(...(p as P3)))), 40, 0.7, 10), x, 0, 0));
    if (o.shape === 'hoop') { const R = S * 0.42; metal.push(moved(new TorusGeometry(R, r * 1.5, 20, 96), x, -R - r, 0)); stone.push(moved(new SphereGeometry(S * 0.09, 32, 24), x, -R * 2 - S * 0.09, 0)); }
    else if (o.shape === 'fan') {
      const A = 0.72;
      metal.push(surface(96, 20, (u, v) => { const a = lerp(-A, A, u); const d = S * 0.86 * lerp(0.04, 1, v); return [x + Math.sin(a) * d, -Math.cos(a) * d, Math.sin(u * Math.PI * 16) * 1.1 * v]; }, false));
      for (let i = 0; i < 5; i++) { const a = lerp(-A * 0.9, A * 0.9, i / 4); stone.push(moved(new SphereGeometry(S * 0.07, 24, 18), x + Math.sin(a) * S * 0.93, -Math.cos(a) * S * 0.93, 0)); }
    } else {
      const R = S * 0.26; const pts: [number, number][] = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [R * Math.sin(Math.PI * t ** 0.62) * (t < 1 ? 1 : 0) + 0.001, -S * (0.14 + 0.86 * (1 - t))]; });
      stone.push(moved(lathe(pts), x, 0, 0)); metal.push(moved(new CylinderGeometry(R * 0.22, R * 0.52, S * 0.24, 32), x, -S * 0.12, 0));
    }
  }
  return { meshes: [{ part: 'metal', geometry: join(metal), repeat: [1, 1] }, { part: 'stone', geometry: join(stone), repeat: [1, 1] }], extras: [], hollow: false };
}

function necklace({ options: o, dims }: Design): Model {
  // A loop whose outline is as long as the chain, hanging longer than it is wide.
  const L = dims.length * 10; const a = L / TAU / 1.09; const [rx, ry] = [a * 0.86, a * 1.3];
  const at = (t: number): P3 => [rx * Math.sin(t), ry * Math.cos(t), 14 * Math.cos(t * 0.5) ** 2 - 7];
  const metal: BufferGeometry[] = []; const stone: BufferGeometry[] = [];
  const loop = new CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => new Vector3(...at((i / 60) * TAU))), true);
  if (o.style === 'beaded') {
    metal.push(new TubeGeometry(loop, 160, 0.5, 6, true));
    const n = Math.round(L / 9.6);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * TAU; const [x, y, z] = at(t); const k = 3.6 + 1.6 * Math.sin(t / 2) ** 2; stone.push(moved(new SphereGeometry(k, 20, 14).scale(1 + (i % 3) * 0.05, 1 - (i % 2) * 0.06, 1), x, y, z)); }
  } else {
    const n = Math.round(L / 3.4);
    for (let i = 0; i < n; i++) { const link = new TorusGeometry(1.7, 0.48, 6, 14).scale(1.25, 1, 1); const p = loop.getPointAt(i / n); const d = loop.getTangentAt(i / n); if (i % 2) link.rotateX(Math.PI / 2); link.rotateZ(Math.atan2(d.y, d.x)); metal.push(moved(link, p.x, p.y, p.z)); }
    metal.push(moved(new CylinderGeometry(2, 3.4, 6, 24), 0, -ry - 5, -7)); stone.push(moved(new SphereGeometry(10, 40, 30).scale(1, 1.15, 0.7), 0, -ry - 18, -7));
  }
  metal.push(moved(new SphereGeometry(3, 20, 14), 0, ry, 7));
  return { meshes: [{ part: 'metal', geometry: join(metal), repeat: [1, 1] }, { part: 'stone', geometry: join(stone), repeat: [1, 1] }], extras: [], hollow: false };
}

function ring({ options: o, dims }: Design): Model {
  const [R, T, b] = [8.6, 1.7, dims.band / 2];
  const hoop = lathe([[R, -b], [R + T * 0.7, -b], [R + T, -b * 0.6], [R + T, b * 0.6], [R + T * 0.7, b], [R, b], [R, -b]], 128).rotateX(Math.PI / 2);
  const y = R + T;
  const seat = moved(new CylinderGeometry(4.4, 3.2, 2.2, 40), 0, y + 0.5, 0);
  const stone = o.cut === 'square' ? toCreasedNormals(moved(new CylinderGeometry(3.6, 5.4, 3, 4).rotateY(Math.PI / 4), 0, y + 2.9, 0), 0.4) : moved(new SphereGeometry(4.4, 48, 24, 0, TAU, 0, Math.PI / 2).scale(1, 0.85, 1), 0, y + 1.5, 0);
  return { meshes: [{ part: 'metal', geometry: join([toCreasedNormals(hoop, 0.7), seat]), repeat: [1, 1] }, { part: 'stone', geometry: stone, repeat: [1, 1] }], extras: [], hollow: false };
}

// ---- Everything else -------------------------------------------------------

function hat({ dims }: Design): Model {
  const b = dims.brim / 10; const R = 9.6;
  const crown = lathe([[R, 0], [R * 0.985, 3], [R * 0.94, 7], [R * 0.88, 9.4], [R * 0.78, 10.4], [R * 0.5, 10.8], [0.001, 10.9]], 96);
  const brim = lathe([[R + b * 0.92, -b * 0.74], [R + b * 0.62, -b * 0.46], [R + b * 0.28, -b * 0.18], [R, 0.05]], 96);
  return { meshes: [{ part: 'crown', geometry: crown.scale(0.92, 1, 1.06), repeat: [14, 3] }, { part: 'brim', geometry: brim.scale(0.92, 1, 1.06), repeat: [18, 2] }], extras: [], hollow: true };
}

function phonecase(): Model {
  // A generic slab. No phone's real size is implied.
  const back = toCreasedNormals(new RoundedBoxGeometry(7.4, 15, 1.05, 6, 0.5), 0.5);
  const frame = moved(new RoundedBoxGeometry(3.7, 3.7, 0.3, 4, 0.14), -1.5, 5.2, 0.6);
  return { hollow: false, meshes: [{ part: 'shell', geometry: back, repeat: [7, 14] }, { part: 'ring', geometry: frame, repeat: [1, 1] }], extras: [moved(new RoundedBoxGeometry(2.9, 2.9, 0.3, 4, 0.14), -1.5, 5.2, 0.68), moved(new RoundedBoxGeometry(6.8, 14.4, 0.2, 4, 0.09), 0, 0, -0.49)] };
}

function stool({ dims }: Design): Model {
  const { width: w, height: h } = dims; const d = Math.min(w * 0.86, 38); const leg = 3.4;
  const post = (x: number, z: number) => moved(new BoxGeometry(leg, h - 2, leg), x, (h - 2) / 2, z);
  const [x, z] = [w / 2 - leg / 2 - 0.4, d / 2 - leg / 2 - 0.4]; const rail = h * 0.3;
  const wood = [post(x, z), post(-x, z), post(x, -z), post(-x, -z), moved(new BoxGeometry(w - leg, 2.2, 2), 0, rail, z), moved(new BoxGeometry(w - leg, 2.2, 2), 0, rail, -z), moved(new BoxGeometry(2, 2.2, d - leg), x, rail + 4, 0), moved(new BoxGeometry(2, 2.2, d - leg), -x, rail + 4, 0)];
  if (w > 80) wood.push(post(0, z), post(0, -z));
  return { meshes: [{ part: 'seat', geometry: toCreasedNormals(moved(new RoundedBoxGeometry(w, 5, d, 5, 1.6), 0, h - 2.5, 0), 0.5), repeat: [w / 4.2, d / 4.2] }, { part: 'frame', geometry: join(wood), repeat: [1, 1] }], extras: [], hollow: false };
}

const BUILD: Partial<Record<TemplateId, (d: Design) => Model>> = { dress, top, trousers, bag, earrings, necklace, ring, hat, phonecase, stool };

/** The templates with a real model. Labels elsewhere are tested against this list. */
export const MODELLED = Object.keys(BUILD) as TemplateId[];

/** Null when there is no model, so callers must show the 2D drawing instead. */
export const buildModel = (d: Design): Model | null => BUILD[d.templateId]?.(d) ?? null;
