import { memo } from 'react';
import type { Design, TemplateId } from '../domain/schema';
import { stoolBox } from './geometry';
import { Cord, DesignContext, Folds, Mirror, Piece } from './paint';

/** Artwork units per centimetre when a garment is shown on the mannequin. */
export const WORN = 3.5;
export type View = 'front' | 'back';
/** `worn` swaps catalogue framing for true lengths measured from the shoulder. */
type Drawn = Design & { view: View; worn: boolean };

const NECK: Record<string, { left: number; top: number; d: string }> = {
  back: { left: 170, top: 84, d: 'Q200,98 230,84' },
  round: { left: 170, top: 84, d: 'Q200,130 230,84' },
  v: { left: 172, top: 84, d: 'L200,148 L228,84' },
  square: { left: 164, top: 84, d: 'L166,128 L234,128 L236,84' },
  sweetheart: { left: 151, top: 136, d: 'Q172,104 200,134 Q228,104 249,136' },
};

const SLEEVE: Record<string, string> = {
  short: 'M144,94 C122,102 106,132 98,162 Q116,178 138,176 L154,152 Z',
  puff: 'M146,92 C104,80 80,126 92,164 C98,182 134,188 148,172 L154,150 Z',
  long: 'M144,94 C118,106 102,180 90,284 Q102,294 116,289 C126,230 142,186 154,152 Z',
  loose: 'M144,94 C118,106 98,170 56,276 Q88,306 126,288 C130,230 144,186 154,152 Z',
};
const SLEEVE_FOLDS: Record<string, string[]> = {
  short: ['M130,110 L116,170'], puff: ['M136,98 Q112,130 118,180', 'M144,98 Q132,130 134,180', 'M126,98 Q96,126 102,172'],
  long: ['M134,120 L104,290', 'M142,130 L112,286'], loose: ['M134,120 L78,290', 'M140,130 L96,296', 'M144,140 L112,290'],
};

function Sleeves({ kind }: { kind: string }) {
  if (!SLEEVE[kind]) return null;
  const one = <Piece part="sleeves" d={SLEEVE[kind]}><Folds lines={SLEEVE_FOLDS[kind]} width={7} /></Piece>;
  return <>{one}<Mirror>{one}</Mirror></>;
}

/** The inside of the back, visible through the neckline. */
function NeckBack({ neck }: { neck: string }) {
  if (neck === 'sweetheart' || neck === 'back') return null;
  const n = NECK[neck];
  return <g><Piece part="body" d={`M${n.left},84 Q200,98 ${400 - n.left},84 L232,152 L168,152 Z`} /><path d={`M${n.left},84 Q200,98 ${400 - n.left},84 L232,152 L168,152 Z`} fill="#120a30" opacity=".42" /></g>;
}

function bodice(neck: string, arm: number): { start: string; right: string; left: string } {
  const n = NECK[neck];
  const start = `M${n.left},${n.top} ${n.d}`;
  if (neck === 'sweetheart') return { start, right: `L250,152`, left: `L150,152` };
  return { start, right: `L262,96 C252,112 248,132 ${400 - arm},152`, left: `L${arm},152 C152,132 148,112 138,96` };
}

const neckFor = (neck: string, view: View) => (view === 'back' && neck !== 'sweetheart' ? 'back' : neck);

function Dress({ options: o, dims, view, worn }: Drawn) {
  const hem = worn ? 90 + dims.length * WORN : 300 + (dims.length - 80) * 2.45;
  const run = (hem - 214) * (worn ? 0.66 : 1);
  const neck = neckFor(o.neckline, view);
  const half = o.silhouette === 'column' ? 56 : o.silhouette === 'full' ? 66 + run * 0.4 : 58 + run * 0.24;
  const b = bodice(neck, 151);
  const hip = o.silhouette === 'column' ? 58 : 52;
  const d = `${b.start} ${b.right} Q247,186 239,214 C${200 + hip},244 ${200 + half * 0.86},${hem - (hem - 214) * 0.42} ${200 + half},${hem} Q200,${hem + half * 0.2} ${200 - half},${hem} C${200 - half * 0.86},${hem - (hem - 214) * 0.42} ${200 - hip},244 161,214 Q153,186 ${b.left.slice(1)} Z`;
  const n = o.silhouette === 'column' ? 3 : 7;
  const folds = Array.from({ length: n }, (_, i) => {
    const t = (i - (n - 1) / 2) / ((n - 1) / 2);
    return `M${200 + t * 26},226 Q${200 + t * half * 0.5},${(214 + hem) / 2} ${200 + t * half * 0.84},${hem + 16}`;
  });
  return (
    <>
      <NeckBack neck={neck} />
      <Sleeves kind={o.sleeves} />
      {o.neckline === 'sweetheart' && o.sleeves === 'none' && <><Cord part="body" width={4} d="M160,124 Q164,96 170,78" /><Cord part="body" width={4} d="M240,124 Q236,96 230,78" /></>}
      <Piece part="body" d={d}><Folds lines={folds} width={o.silhouette === 'full' ? 13 : 9} /><Folds lines={['M168,160 Q176,190 178,212', 'M232,160 Q224,190 222,212']} width={5} /></Piece>
      <Piece part="waist" d="M161,205 Q200,213 239,205 L240,222 Q200,230 160,222 Z" />
    </>
  );
}

function Top({ options: o, dims, view, worn }: Drawn) {
  const hem = worn ? 90 + dims.length * WORN : 236 + (dims.length - 42) * 3;
  const neck = neckFor(o.neckline, view);
  const [arm, half] = { slim: [152, 46], relaxed: [148, 58], boxy: [142, 68] }[o.fit] ?? [148, 58];
  const b = bodice(neck, arm);
  const waist = o.fit === 'slim' ? 42 : half - 3;
  const d = `${b.start} ${b.right} Q${200 + waist},200 ${200 + half},${hem} Q200,${hem + 12} ${200 - half},${hem} Q${200 - waist},200 ${b.left.slice(1)} Z`;
  return (
    <g transform={worn ? undefined : 'translate(200 250) scale(1.36) translate(-200 -196)'}>
      <NeckBack neck={neck} />
      <Sleeves kind={o.sleeves} />
      <Piece part="body" d={d}>
        <Folds width={8} lines={[`M160,160 Q178,220 172,${hem}`, `M186,190 Q190,240 188,${hem}`, `M240,160 Q222,220 228,${hem}`]} />
        <path d={`M${200 - half},${hem - 7} Q200,${hem + 5} ${200 + half},${hem - 7}`} fill="none" stroke="#120a30" strokeOpacity=".3" strokeDasharray="3 2.4" />
      </Piece>
      {neck === 'round' && <path d="M168,86 Q200,136 232,86" fill="none" stroke="#120a30" strokeOpacity=".28" strokeWidth="1.6" />}
    </g>
  );
}

function Jacket({ options: o, dims, view, worn }: Drawn) {
  const hem = worn ? 90 + dims.length * WORN - 14 : 236 + (dims.length - 48) * 2.7;
  const half = { slim: 56, relaxed: 66, boxy: 74 }[o.fit] ?? 66;
  const sleeve = <>
    <Piece part="sleeves" d="M146,92 C108,98 88,170 78,258 Q94,270 114,264 C124,218 140,186 156,156 Z"><Folds lines={['M126,120 Q104,180 98,262', 'M138,130 Q118,190 108,260', 'M96,200 L118,214']} width={8} /></Piece>
    <Piece part="trim" d="M77,256 Q94,268 115,262 L112,280 Q92,286 74,274 Z" />
  </>;
  return (
    <g transform={worn ? undefined : 'translate(200 250) scale(1.32) translate(-200 -188)'}>
      {sleeve}<Mirror>{sleeve}</Mirror>
      <Piece part="body" d={`M172,84 Q200,98 228,84 L258,94 C252,120 ${200 + half - 12},140 ${200 + half - 6},160 L${200 + half},${hem} Q200,${hem + 10} ${200 - half},${hem} L${200 - half + 6},160 C${200 - half + 12},140 148,120 142,94 Z`}>
        <Folds width={9} lines={[`M158,130 Q172,190 164,${hem}`, `M182,120 Q186,190 184,${hem}`, `M244,130 Q230,190 238,${hem}`]} />
        {view === 'front' && <path d={`M150,${hem - 42} l22,-8 M250,${hem - 42} l-22,-8`} stroke="#120a30" strokeOpacity=".5" strokeWidth="2.4" strokeLinecap="round" />}
      </Piece>
      <Piece part="trim" d={`M${200 - half - 1},${hem - 6} Q200,${hem + 4} ${200 + half + 1},${hem - 6} L${200 + half - 5},${hem + 14} Q200,${hem + 24} ${200 - half + 5},${hem + 14} Z`} />
      {view === 'front' && <><path d={`M200,102 L200,${hem + 18}`} stroke="#120a30" strokeOpacity=".55" strokeWidth="5" />
      <path d={`M200,102 L200,${hem + 18}`} stroke="#f2e6c8" strokeWidth="2.4" strokeDasharray="2.4 1.6" /></>}
      <Piece part="trim" d="M166,88 C168,70 180,64 200,68 C220,64 232,70 234,88 C226,104 212,112 200,116 C188,112 174,104 166,88 Z">{view === 'front' && <path d="M176,84 Q200,102 224,84 Q212,74 200,76 Q188,74 176,84 Z" fill="#120a30" opacity=".5" />}</Piece>
    </g>
  );
}

function Trousers({ options: o, dims, view, worn }: Drawn) {
  const top = (worn ? { high: 106, mid: 120, low: 134 }[o.rise] : { high: 62, mid: 80, low: 98 }[o.rise]) ?? 80;
  const hem = worn ? 206 + dims.inseam * WORN : 204 + dims.inseam * 3.1;
  const seat = Math.max(150, top + 34);
  const [w, c] = { slim: [17, 36], straight: [28, 44], wide: [50, 62] }[o.leg] ?? [28, 44];
  const wide = o.leg === 'wide' ? 8 : 0;
  const [R, L] = [(x: number) => 200 + x, (x: number) => 200 - x];
  const mid = (hem + 204) / 2;
  const d = `M${L(45)},${top} L${R(45)},${top} C${R(56)},${Math.min(top + 40, seat - 6)} ${R(63 + wide)},${seat} ${R(64 + wide)},184 C${R(64 + wide * 1.6)},${mid} ${R(c + w)},${hem - 40} ${R(c + w)},${hem} Q${R(c)},${hem + 9} ${R(c - w)},${hem} C${R(c - w)},${hem - 40} ${R(9)},${mid - 20} 200,206 C${L(9)},${mid - 20} ${L(c - w)},${hem - 40} ${L(c - w)},${hem} Q${L(c)},${hem + 9} ${L(c + w)},${hem} C${L(c + w)},${hem - 40} ${L(64 + wide * 1.6)},${mid} ${L(64 + wide)},184 C${L(63 + wide)},${seat} ${L(56)},${Math.min(top + 40, seat - 6)} ${L(45)},${top} Z`;
  return (
    <>
      <Piece part="legs" d={d}>
        <Folds width={8} lines={[`M${L(24)},${top + 14} Q${L(38)},220 ${L(c)},${hem}`, `M${L(34)},${top + 30} Q${L(50)},220 ${L(c + w * 0.55)},${hem}`, `M${R(24)},${top + 14} Q${R(38)},220 ${R(c)},${hem}`, `M${R(12)},${top + 40} Q${R(26)},240 ${R(c - w * 0.4)},${hem}`]} />
        <path d={view === 'back' ? `M200,${top} L200,206 M${L(44)},${top + 34} h30 v28 l-15,8 l-15,-8 Z M${R(14)},${top + 34} h30 v28 l-15,8 l-15,-8 Z` : `M200,${top} L200,206 M${L(48)},${top + 22} L${L(62)},${top + 74} M${R(48)},${top + 22} L${R(62)},${top + 74}`} stroke="#120a30" strokeOpacity=".4" strokeWidth="1.8" fill="none" />
      </Piece>
      <Piece part="waist" d={`M${L(45)},${top - 2} Q200,${top + 6} ${R(45)},${top - 2} L${R(48)},${top + 15} Q200,${top + 23} ${L(48)},${top + 15} Z`} />
      {view === 'front' && <circle cx="200" cy={top + 11} r="3.6" fill="#f2e6c8" stroke="#120a30" strokeOpacity=".5" />}
    </>
  );
}

const Ground = ({ y, w = 150 }: { y: number; w?: number }) => {
  return <><ellipse cx="205" cy={y} rx={w} ry="10" fill="#120a30" opacity=".12" /><ellipse cx="205" cy={y} rx={w * 0.8} ry="6" fill="#120a30" opacity=".16" /></>;
};

function Sneaker({ options: o, dims }: Design) {
  const k = o.cut === 'high' ? 58 : 0;
  const s = dims.sole * 1.05;
  const up = `M72,320 C60,280 66,${244 - k} 72,${212 - k} C88,${200 - k} 108,${206 - k} 122,${218 - k} C140,${230 - k} 152,${222 - k} 164,${196 - k} C172,${186 - k} 190,${190 - k} 196,${204 - k} C206,${232 - k * 0.5} 250,260 296,272 C334,281 352,298 350,320 Z`;
  const laces = Array.from({ length: k ? 7 : 5 }, (_, i) => {
    const t = i / 4;
    return k ? [190 + i * 11, 176 + i * 15] : [198 + t * 62, 214 + t * 42];
  });
  return (
    <g transform={`translate(200 250) scale(1.14) translate(-208 ${-276 + k * 0.35})`}>
      <Ground y={314 + s} />
      <Piece part="upper" d={up}>
        <Folds lines={['M244,262 Q256,290 250,318', 'M226,254 Q236,290 230,318']} width={7} />
        <path d="M284,268 C268,284 264,302 268,320" fill="none" stroke="#120a30" strokeOpacity=".4" strokeWidth="2" />
        <path d={`M72,${214 - k} C90,${204 - k} 108,${210 - k} 122,${222 - k} C140,${236 - k} 154,${226 - k} 166,${200 - k}`} fill="none" stroke="#120a30" strokeOpacity=".35" strokeWidth="11" />
      </Piece>
      <Piece part="panel" d="M112,320 C122,282 156,254 206,242 L238,264 C204,272 182,294 178,320 Z"><path d="M122,320 C132,288 162,264 206,252" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.6" strokeDasharray="4 3" /></Piece>
      <Piece part="panel" d={`M71,320 C62,284 66,${250 - k} 71,${222 - k} L92,${226 - k} C86,${262 - k * 0.5} 90,292 98,320 Z`} />
      {laces.map(([x, y], i) => <Cord key={i} part="laces" width={5.5} d={`M${x - 9},${y + 15} Q${x + 2},${y + 6} ${x + 9},${y - 3}`} />)}
      <Piece part="sole" d={`M66,312 C130,322 280,322 352,310 C362,318 362,${308 + s * 0.6} 340,${312 + s} L86,${312 + s} C62,${312 + s} 58,328 66,312 Z`}>
        <path d={`M60,${314 + s * 0.62} L360,${312 + s * 0.6}`} stroke="#120a30" strokeOpacity=".22" strokeWidth="2.4" />
      </Piece>
    </g>
  );
}

function Heel({ options: o, dims }: Design) {
  const s = 360 - dims.height * 1.3;
  const heel = o.heelShape === 'stiletto'
    ? `M102,${s - 6} L150,${s + 10} C136,${s + 40} 122,320 119,361 L109,361 C110,320 100,${s + 34} 102,${s - 6} Z`
    : `M101,${s - 6} L162,${s + 12} C158,${s + 34} 152,340 152,361 L106,361 C106,330 98,${s + 24} 101,${s - 6} Z`;
  return (
    <g transform="translate(200 250) scale(1.2) translate(-222 -276)">
      <Ground y={362} w={135} />
      <Piece part="heel" d={heel} />
      {o.strap === 'ankle' && <Cord part="strap" width={7} d={`M105,${s - 42} L101,${s - 88} C101,${s - 106} 179,${s - 106} 179,${s - 88} C179,${s - 70} 101,${s - 70} 101,${s - 88}`} />}
      <Piece part="upper" d={`M98,${s - 46} C92,${s - 18} 96,${s - 2} 106,${s + 4} C164,${s + 16} 196,348 254,360 L336,360 C356,358 352,342 334,336 C302,328 270,318 240,302 C204,${(s + 306) / 2 - 6} 152,${s - 12} 120,${s - 46} Q108,${s - 56} 98,${s - 46} Z`}>
        <Folds lines={['M250,308 Q256,336 250,358']} width={8} />
      </Piece>
      <path d={`M106,${s + 4} C164,${s + 16} 196,348 254,360 L338,360`} fill="none" stroke="#120a30" strokeOpacity=".55" strokeWidth="3.4" strokeLinecap="round" />
    </g>
  );
}

const Gem = ({ x, y, r, part = 'stone' }: { x: number; y: number; r: number; part?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <Piece part={part} d={`M${-r},0 A${r},${r} 0 1 1 ${r},0 A${r},${r} 0 1 1 ${-r},0 Z`} />
    <ellipse cx={-r * 0.32} cy={-r * 0.38} rx={r * 0.3} ry={r * 0.2} fill="#fff" opacity=".85" transform="rotate(-35)" />
  </g>
);

function Earrings({ options: o, dims }: Design) {
  const k = 0.85 + ((dims.size - 15) / 65) * 0.75;
  const one = (
    <>
      <Cord part="metal" width={4} d="M0,0 C-4,-34 26,-44 28,-14 C28,2 22,14 18,22" />
      <g transform={`scale(${k})`}>
        {o.shape === 'hoop' && <><Cord part="metal" width={11} d="M0,4 A54,54 0 1 1 -1,4" /><Gem x={0} y={112} r={13} /></>}
        {o.shape === 'drop' && <>
          <Piece part="stone" d="M0,12 C8,46 42,78 42,116 A42,42 0 0 1 -42,116 C-42,78 -8,46 0,12 Z"><path d="M-22,104 Q-24,84 -10,66" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="8" strokeLinecap="round" /></Piece>
          <Piece part="metal" d="M-10,0 L10,0 L15,34 Q0,42 -15,34 Z" />
        </>}
        {o.shape === 'fan' && <g transform="scale(.76)">
          <Piece part="metal" d="M-9,0 L9,0 L72,92 Q0,152 -72,92 Z"><Folds width={4} lines={[-54, -36, -18, 0, 18, 36, 54].map((x) => `M0,-6 L${x},130`)} /></Piece>
          {[-56, -29, 0, 29, 56].map((x) => <Gem key={x} x={x} y={122 - (x * x) / 170} r={11} />)}
        </g>}
      </g>
    </>
  );
  return <><g transform="translate(122 150)">{one}</g><g transform="translate(278 150)">{one}</g></>;
}

function Necklace({ options: o, dims }: Design) {
  const ry = 128 + (dims.length - 36) * 1.1;
  const cy = 90 + ry;
  const pts = (n: number) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + Math.PI / n).map((t) => ({ x: 200 + 122 * Math.sin(t), y: cy - ry * Math.cos(t), t }));
  return (
    <>
      <Cord part="metal" width={o.style === 'beaded' ? 2.4 : 5} dash={o.style === 'beaded' ? undefined : '7 6'} d={`M200,${cy - ry} A122,${ry} 0 1 1 199.9,${cy - ry}`} />
      {o.style === 'beaded'
        ? pts(35).map((p, i) => <Gem key={i} x={p.x} y={p.y} r={7 + ((1 - Math.cos(p.t)) / 2) * 7 + (i % 3) * 0.8} />)
        : <g transform={`translate(200 ${cy + ry})`}><Piece part="metal" d="M-7,-4 L7,-4 L9,16 L-9,16 Z" /><Gem x={0} y={38} r={27} /></g>}
      <Gem part="metal" x={200} y={cy - ry} r={8} />
    </>
  );
}

function Ring({ options: o, dims }: Design) {
  const w = 12 + dims.band * 3.2;
  const r = 118;
  const circle = (q: number) => `M${200 - q},285 A${q},${q} 0 1 1 ${200 + q},285 A${q},${q} 0 1 1 ${200 - q},285 Z`;
  return (
    <>
      <Ground y={404} w={92} />
      <Piece part="metal" evenOdd d={`${circle(r)} ${circle(r - w)}`} />
      <path d={circle(r - w)} fill="none" stroke="#120a30" strokeOpacity=".35" strokeWidth="4" />
      <Piece part="metal" d="M148,190 Q200,206 252,190 L240,150 L160,150 Z" />
      {o.cut === 'square'
        ? <Piece part="stone" d="M158,118 L242,118 L252,138 L236,168 L164,168 L148,138 Z"><path d="M170,128 L230,128 L236,140 L164,140 Z" fill="#fff" opacity=".4" /></Piece>
        : <Piece part="stone" d="M146,160 C146,108 254,108 254,160 Q200,178 146,160 Z"><path d="M164,142 Q172,128 194,125" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="7" strokeLinecap="round" /></Piece>}
    </>
  );
}

function Bag({ options: o, dims }: Design) {
  const h = 78 + ((dims.width - 18) / 28) * 72;
  if (o.shape === 'bucket') return (
    <>
      <Ground y={426} w={h * 1.1} />
      <Cord part="handle" width={12} d={`M${200 - h * 0.72},232 C${200 - h * 1.1},40 ${200 + h * 1.1},40 ${200 + h * 0.72},232`} />
      <Piece part="body" d={`M${200 - h * 0.82},206 Q170,220 200,212 Q230,220 ${200 + h * 0.82},206 C${200 + h * 1.02},290 ${200 + h * 1.04},370 ${200 + h * 0.9},414 Q200,440 ${200 - h * 0.9},414 C${200 - h * 1.04},370 ${200 - h * 1.02},290 ${200 - h * 0.82},206 Z`}>
        <Folds width={9} lines={[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((t) => `M${200 + t * h},206 Q${200 + t * h * 1.1},270 ${200 + t * h * 1.3},340`)} />
      </Piece>
      <Piece part="trim" d={`M${200 - h * 0.9},242 Q200,264 ${200 + h * 0.9},242 L${200 + h * 0.94},264 Q200,286 ${200 - h * 0.94},264 Z`} />
      <Cord part="handle" width={5} d="M190,264 Q176,300 184,330 M208,264 Q222,300 212,326" />
    </>
  );
  if (o.shape === 'baguette') {
    const b = h * 1.36;
    return (
      <>
        <Ground y={374} w={b * 0.95} />
        <Cord part="handle" width={11} d={`M${200 - b * 0.8},252 C${200 - b * 0.7},84 ${200 + b * 0.7},84 ${200 + b * 0.8},252`} />
        <Piece part="body" d={`M${200 - b + 14},238 L${200 + b - 14},238 Q${200 + b},238 ${200 + b},254 L${200 + b - 6},344 Q${200 + b - 10},368 ${200 + b - 34},368 L${200 - b + 34},368 Q${200 - b + 10},368 ${200 - b + 6},344 L${200 - b},254 Q${200 - b},238 ${200 - b + 14},238 Z`}>
          <path d={`M${200 - b},246 Q200,356 ${200 + b},246`} fill="none" stroke="#120a30" strokeOpacity=".3" strokeWidth="5" />
          <path d={`M${200 - b},238 L${200 + b},238 L${200 + b},244 Q200,352 ${200 - b},244 Z`} fill="#fff" opacity=".16" />
        </Piece>
        <Piece part="trim" d="M184,284 h32 a9,9 0 0 1 9,9 v18 a9,9 0 0 1 -9,9 h-32 a9,9 0 0 1 -9,-9 v-18 a9,9 0 0 1 9,-9 Z" />
      </>
    );
  }
  const handle = (dy: number) => `M${200 - h * 0.48},${236 + dy} C${200 - h * 0.44},${82 + dy} ${200 + h * 0.44},${82 + dy} ${200 + h * 0.48},${236 + dy}`;
  return (
    <>
      <Ground y={424} w={h} />
      <Cord part="handle" width={10} d={handle(-14)} />
      <Piece part="body" d={`M${200 - h},206 Q200,216 ${200 + h},206 L${200 + h - 18},406 Q${200 + h - 20},422 ${200 + h - 36},422 L${200 - h + 36},422 Q${200 - h + 20},422 ${200 - h + 18},406 Z`}>
        <Folds width={12} lines={[`M${200 - h * 0.6},250 Q${200 - h * 0.5},340 ${200 - h * 0.66},420`, `M${200 - h * 0.2},260 L${200 - h * 0.2},420`, `M${200 + h * 0.6},250 Q${200 + h * 0.5},340 ${200 + h * 0.6},420`]} />
      </Piece>
      <Piece part="trim" d={`M${200 - h + 2.6},236 Q200,246 ${200 + h - 2.6},236 L${200 + h - 5.6},268 Q200,278 ${200 - h + 5.6},268 Z`} />
      <Cord part="handle" width={12} d={handle(4)} />
    </>
  );
}

function Hat({ dims }: Design) {
  const b = dims.brim * 0.95;
  return (
    <g transform="translate(200 250) scale(1.12) translate(-200 -258)">
      <Ground y={350} w={118} />
      <Piece part="crown" d="M118,254 C118,190 142,162 200,160 C258,162 282,190 282,254 Q200,284 118,254 Z">
        <Folds lines={['M200,160 L200,270', 'M170,164 Q152,210 154,266', 'M230,164 Q248,210 246,266']} width={5} />
      </Piece>
      <Piece part="brim" d={`M118,246 Q200,278 282,246 C${282 + b * 0.4},270 ${282 + b * 0.9},300 ${282 + b},322 Q200,384 ${118 - b},322 C${118 - b * 0.9},300 ${118 - b * 0.4},270 118,246 Z`}>
        {[0.3, 0.55, 0.8].map((t) => <path key={t} d={`M${118 - b * t},${250 + 70 * t} Q200,${284 + 78 * t} ${282 + b * t},${250 + 70 * t}`} fill="none" stroke="#120a30" strokeOpacity=".32" strokeDasharray="4 3" strokeWidth="1.5" />)}
      </Piece>
    </g>
  );
}

function Scarf({ dims }: Design) {
  const end = 350 + ((dims.length - 90) / 110) * 80;
  const fringe = (x0: number, x1: number, y0: number, y1: number) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8; const x = x0 + (x1 - x0) * t; const y = y0 + (y1 - y0) * t;
    return <Cord key={i} part="edge" width={3.4} d={`M${x},${y - 4} q${i % 2 ? 2 : -2},14 0,26`} />;
  });
  return (
    <>
      {fringe(218, 290, end - 28, end - 44)}
      <Piece part="body" d={`M196,176 C222,240 214,310 214,${end - 26} L294,${end - 44} C280,300 262,230 232,168 Z`}><Folds width={9} lines={[`M214,190 Q244,290 240,${end}`, `M224,190 Q262,290 264,${end}`]} /></Piece>
      <Piece part="body" evenOdd d="M104,128 C104,66 296,66 296,128 C296,178 240,206 202,208 C162,206 104,178 104,128 Z M146,120 C150,148 184,160 202,160 C220,160 250,148 254,120 C246,96 154,96 146,120 Z">
        <Folds width={8} lines={['M118,120 Q130,170 200,188', 'M124,108 Q150,166 206,176', 'M282,120 Q270,170 204,188', 'M130,104 Q200,68 270,104']} />
      </Piece>
      {fringe(118, 206, end, end + 8)}
      <Piece part="body" d={`M176,176 C156,240 132,320 114,${end} L210,${end + 8} C214,330 222,250 228,180 Z`}><Folds width={10} lines={[`M188,196 Q160,300 144,${end}`, `M200,196 Q180,300 164,${end + 8}`, `M212,196 Q196,300 188,${end + 8}`]} /></Piece>
      <Piece part="body" d="M170,164 Q202,148 234,164 Q242,184 230,204 Q202,216 174,204 Q162,184 170,164 Z"><Folds width={6} lines={['M178,170 Q204,186 226,200']} /></Piece>
    </>
  );
}

function PhoneCase() {
  return (
    <>
      <Ground y={452} w={96} />
      <Piece part="shell" d="M138,58 L262,58 Q296,58 296,92 L296,412 Q296,446 262,446 L138,446 Q104,446 104,412 L104,92 Q104,58 138,58 Z">
        <rect x="111" y="65" width="178" height="374" rx="28" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="3" />
      </Piece>
      <Piece part="ring" evenOdd d="M140,78 L214,78 Q234,78 234,98 L234,172 Q234,192 214,192 L140,192 Q120,192 120,172 L120,98 Q120,78 140,78 Z M144,90 Q132,90 132,102 L132,168 Q132,180 144,180 L210,180 Q222,180 222,168 L222,102 Q222,90 210,90 Z" />
      <rect x="132" y="90" width="90" height="90" rx="12" fill="#120a30" opacity=".82" />
      <path d="M142,112 Q144,100 160,100" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

function Stool(d: Design) {
  const { u, top } = stoolBox(d);
  const { width, height } = d.dims;
  const [l, r, floor] = [200 - (width * u) / 2, 200 + (width * u) / 2, top + height * u];
  const seat = 5 * u; const leg = 3.4 * u;
  const rail = (y: number) => `M${l + leg},${y} L${r - leg},${y} L${r - leg},${y + leg * 0.7} L${l + leg},${y + leg * 0.7} Z`;
  const post = (x: number) => `M${x},${top + seat * 0.5} L${x + leg},${top + seat * 0.5} L${x + leg},${floor} L${x},${floor} Z`;
  return (
    <>
      <Ground y={floor} w={(width * u) / 2 + 6} />
      <Piece part="frame" d={rail(top + height * u * 0.66)} />
      {width > 80 && <Piece part="frame" d={post(200 - leg / 2)} />}
      <Piece part="frame" d={post(l + 1)} /><Piece part="frame" d={post(r - leg - 1)} />
      <Piece part="seat" d={`M${l + 8},${top} L${r - 8},${top} Q${r},${top} ${r},${top + 8} L${r},${top + seat - 6} Q${r},${top + seat} ${r - 8},${top + seat} L${l + 8},${top + seat} Q${l},${top + seat} ${l},${top + seat - 6} L${l},${top + 8} Q${l},${top} ${l + 8},${top} Z`} />
    </>
  );
}

const DRAW: Record<TemplateId, (d: Drawn) => React.JSX.Element> = {
  phonecase: PhoneCase, stool: Stool,
  dress: Dress, top: Top, trousers: Trousers, jacket: Jacket, sneaker: Sneaker, heel: Heel,
  earrings: Earrings, necklace: Necklace, ring: Ring, bag: Bag, hat: Hat, scarf: Scarf,
};

/** Bare artwork for composing inside another SVG. */
export function DesignShape({ design, view = 'front', worn = false }: { design: Design; view?: View; worn?: boolean }) {
  const Draw = DRAW[design.templateId];
  return <DesignContext.Provider value={design}><Draw {...design} view={view} worn={worn} /></DesignContext.Provider>;
}

/** 2D illustration drawn from a Design. Pass `label` when it carries meaning on its own. */
export const ProductArt = memo(function ProductArt({ design, label, className }: { design: Design; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 400 500" className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <DesignShape design={design} />
    </svg>
  );
});
