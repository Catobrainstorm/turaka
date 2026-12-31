import type { Design, Fill, PatternId, TemplateId } from '../domain/schema';
import { materialById } from '../domain/materials';
import { designProblems, grad, solid, templateById, templates } from '../domain/templates';
import { allowedPatterns, allowsGradient, withMaterial } from './rules';

const COLORS: Record<string, string> = {
  emerald: '#0b7a55', 'forest green': '#1f4d2e', olive: '#6f7440', mint: '#8fdcc0', sage: '#9db08c', lime: '#b5e04a', green: '#1f8f5a', teal: '#12777f', turquoise: '#2bb8b0',
  navy: '#1c2550', 'royal blue': '#2b4bd0', 'sky blue': '#8cc7f0', indigo: '#2f3a96', blue: '#2f66c4', lilac: '#c3a9ea', lavender: '#c9b8ee', violet: '#6b3fd4', purple: '#6f2f9e', plum: '#5a2149',
  burgundy: '#6b1236', maroon: '#6a1b24', crimson: '#b3132f', scarlet: '#d8281f', red: '#c9232c', hibiscus: '#d0175b', fuchsia: '#d4249a', 'hot pink': '#ff3f92', blush: '#f3c4c4', pink: '#f284ad', coral: '#ff7a5c', peach: '#ffc09b',
  terracotta: '#c3603a', rust: '#a8461f', orange: '#f07a22', marigold: '#ffb92e', mustard: '#d59a1e', gold: '#d9ab3f', golden: '#d9ab3f', yellow: '#f7d037', champagne: '#ead9b5',
  chocolate: '#4b2a1a', brown: '#7a4a28', tan: '#c49a6c', camel: '#c0935a', beige: '#dccbad', cream: '#f7eeda', ivory: '#fbf5e6', white: '#ffffff', silver: '#c4c8d0', grey: '#8b8b95', gray: '#8b8b95', charcoal: '#3a3a42', black: '#17161c',
};
const COLOR = `(${Object.keys(COLORS).sort((a, b) => b.length - a.length).join('|')})`;

const MATERIAL_WORDS: [RegExp, string][] = [
  [/\b(vegan leather|plant[- ]based leather|cactus)\b/, 'cactus-leather'], [/\bleather\b/, 'full-grain'], [/\bsuede\b/, 'suede'], [/\bsilk\b/, 'silk-crepe'], [/\bsatin\b/, 'satin'], [/\blinen\b/, 'linen'],
  [/\bvelvet\b/, 'velvet'], [/\bdenim\b/, 'denim'], [/\bwool\b/, 'wool-suiting'], [/\badire\b/, 'adire-cotton'], [/\bcotton\b/, 'cotton-poplin'], [/\bcanvas\b/, 'canvas'], [/\b(rib(bed)?|knit(ted)?)\b/, 'rib-knit'],
  [/\bfleece\b/, 'fleece'], [/\b(raffia|straw)\b/, 'raffia'], [/\bpearls?\b/, 'pearl'], [/\bcarnelian\b/, 'carnelian'], [/\bglass\b/, 'glass'],
];
const METAL_WORDS: [RegExp, string][] = [[/\btitanium\b/, 'titanium'], [/\bbrass\b/, 'brass'], [/\bgold(en)?\b/, 'gold-vermeil'], [/\bsilver\b/, 'sterling']];

const NECK: [RegExp, string][] = [[/\bsquare[- ]?(neck|neckline)\b/, 'square'], [/\bv[- ]?neck(line)?\b/, 'v'], [/\b(sweetheart|strapless)\b/, 'sweetheart'], [/\b(round|crew)[- ]?neck(line)?\b/, 'round']];
const SLEEVES: [RegExp, string][] = [
  [/\b(sleeveless|strapless|(no|without) sleeves)\b/, 'none'], [/\b(loose|bell|wide|flared|flowing|floaty)\b[\w\s-]{0,12}sleeves?\b/, 'loose'], [/\bpuff(y|ed)?\b[\w\s-]{0,8}sleeves?\b/, 'puff'],
  [/\blong[- ]sleeves?d?\b/, 'long'], [/\bshort[- ]sleeves?d?\b/, 'short'],
];
const FIT: [RegExp, string][] = [[/\b(boxy|oversized|cropped)\b/, 'boxy'], [/\b(slim|fitted)\b/, 'slim'], [/\brelaxed\b/, 'relaxed']];
const OPTIONS: Partial<Record<TemplateId, Record<string, [RegExp, string][]>>> = {
  dress: { neckline: NECK, sleeves: SLEEVES, silhouette: [[/\b(full skirt|ball ?gown|princess|voluminous|big skirt)\b/, 'full'], [/\b(column|slip|slinky|fitted|slim)\b/, 'column'], [/\ba[- ]line\b/, 'aline']] },
  top: { neckline: NECK, sleeves: SLEEVES, fit: FIT }, jacket: { fit: FIT },
  trousers: { rise: [[/\bhigh[- ](rise|waist(ed)?)\b/, 'high'], [/\blow[- ](rise|waist(ed)?)\b/, 'low'], [/\bmid[- ]rise\b/, 'mid']], leg: [[/\b(wide|flared|baggy)\b/, 'wide'], [/\b(slim|skinny|tapered)\b/, 'slim'], [/\bstraight\b/, 'straight']] },
  sneaker: { cut: [[/\bhigh[- ]?tops?\b|\bhigh[- ]cut\b/, 'high'], [/\blow[- ]?(tops?|cut)\b/, 'low']] },
  heel: { heelShape: [[/\bstilettos?\b/, 'stiletto'], [/\bblock\b/, 'block']], strap: [[/\b(ankle )?straps?\b/, 'ankle']] },
  earrings: { shape: [[/\bhoops?\b/, 'hoop'], [/\bfans?\b/, 'fan'], [/\b(drops?|teardrops?|dangly|dangling)\b/, 'drop']] },
  necklace: { style: [[/\b(beaded|beads|strand|pearls)\b/, 'beaded'], [/\bpendant\b/, 'pendant']] },
  ring: { cut: [[/\bsquare\b/, 'square'], [/\b(domed?|cabochon|round)\b/, 'cabochon']] },
  bag: { shape: [[/\bbucket\b/, 'bucket'], [/\b(baguette|shoulder bag|small)\b/, 'baguette'], [/\btote\b/, 'tote']] },
};
/** Lengths are chosen to land there on the default demo mannequin. */
const LENGTHS: Partial<Record<TemplateId, [string, [RegExp, number][]]>> = {
  dress: ['length', [[/\b(floor[- ]length|full[- ]length|maxi|gown)\b/, 140], [/\bankle([- ]length)?\b/, 130], [/\b(midi|mid[- ]calf)\b/, 112], [/\bknee([- ]length)?\b/, 90], [/\b(mini|short dress)\b/, 82]]],
  top: ['length', [[/\bcropped\b/, 48], [/\b(longline|tunic)\b/, 76]]], jacket: ['length', [[/\bcropped\b/, 52], [/\b(longline|long coat|coat)\b/, 96]]],
  trousers: ['inseam', [[/\bshorts\b/, 24], [/\bcropped\b/, 62], [/\b(full[- ]length|floor[- ]length)\b/, 82]]],
  heel: ['height', [[/\b(low|kitten)\b/, 45], [/\b(high|tall)\b/, 90]]],
};
const PATTERNS: [RegExp, PatternId][] = [[/\bstrip(e|es|ed|y)\b/, 'stripe'], [/\b(check(s|ed)?|plaid|gingham|tartan)\b/, 'check'], [/\b(polka|dots?|dotted|spotted)\b/, 'dot'], [/\b(adire|tie[- ]dye|resist)\b/, 'adire'], [/\bwoven|weave\b/, 'weave']];
const PART_WORDS: Record<string, string> = {
  sleeves: 'sleeves?', waist: 'waist(?:band)?|belt|sash', laces: 'laces', sole: 'soles?', panel: 'panels?|stripe', strap: 'straps?', handle: 'handles?', trim: 'trim|collar|cuffs|band', ring: 'camera ring|camera surround',
  frame: 'legs|frame', stone: 'stones?|pendant|beads?|gems?', brim: 'brim', edge: 'fringe',
};
/** Words that name a product only when nothing clearer does. */
const WEAK = new Set(['top', 'band', 'chain', 'beads', 'cover', 'seat', 'case', 'bucket', 'pendant', 'corset']);
const UNSUPPORTED = ['pockets', 'buttons', 'embroidery', 'lace', 'hood', 'ruffles', 'sequins', 'logo', 'zip', 'slit', 'feathers', 'train', 'bow'];

export interface Understood { label: string; value: string }
export interface Question { id: string; text: string; choices: { label: string; add: string }[] }
export interface Concept {
  source: 'simulated' | 'live';
  design: Design | null;
  name: string;
  understood: Understood[];
  questions: Question[];
  /** Things the shopper asked for that no template can do. */
  notUsed: string[];
}

const find = <T,>(list: [RegExp, T][], text: string) => list.find(([r]) => r.test(text))?.[1];

function findTemplate(text: string): TemplateId | null {
  if (/\bbucket hat\b/.test(text)) return 'hat';
  const hits = templates.flatMap((t) => t.keywords.filter((k) => !['shoe', 'shoes'].includes(k)).flatMap((k) => {
    const at = text.search(new RegExp(`\\b${k}s?\\b`));
    return at < 0 ? [] : [{ id: t.id, at, weak: WEAK.has(k) }];
  }));
  hits.sort((a, b) => Number(a.weak) - Number(b.weak) || a.at - b.at);
  return hits[0]?.id ?? null;
}

/** Reads a description with word rules. No model is involved, which the page states. */
export function readDescription(raw: string, chosen?: TemplateId, imageColors: string[] = []): Concept {
  let text = ` ${raw.toLowerCase().replace(/[’']/g, "'")} `;
  const understood: Understood[] = [];
  const questions: Question[] = [];
  const notUsed = UNSUPPORTED.filter((w) => new RegExp(`\\b${w}\\b`).test(text) && !new RegExp(`\\b(no|without) ${w}\\b`).test(text));
  const id = chosen ?? findTemplate(text);
  if (!id) {
    const shoes = /\bshoes?\b/.test(text);
    questions.push({ id: 'template', text: shoes ? 'What kind of shoes?' : 'What should we make?', choices: (shoes ? ['sneaker', 'heel'] : ['dress', 'top', 'trousers', 'bag', 'earrings', 'sneaker']).map((x) => ({ label: templateById[x as TemplateId].name, add: templateById[x as TemplateId].keywords[0] })) });
    return { source: 'simulated', design: null, name: '', understood, questions, notUsed };
  }
  const t = templateById[id];
  understood.push({ label: 'Starting point', value: t.name });
  let d: Design = structuredClone(t.starter);
  const main = t.parts[0].id;

  for (const o of t.options) {
    const v = find(OPTIONS[id]?.[o.id] ?? [], text);
    if (v) { d.options[o.id] = v; understood.push({ label: o.label, value: o.choices.find((c) => c.id === v)!.label }); }
  }

  const dim = t.dims[0];
  const typed = /(\d+(?:\.\d+)?)\s?(cm|mm)\b/.exec(text);
  const word = LENGTHS[id];
  const spoken = word && find(word[1], text);
  if (dim && typed) {
    const v = Number(typed[1]) * (typed[2] === dim.unit ? 1 : dim.unit === 'mm' ? 10 : 0.1);
    const kept = Math.min(dim.max, Math.max(dim.min, Math.round(v / dim.step) * dim.step));
    d.dims[dim.id] = kept;
    understood.push({ label: dim.label, value: `${kept} ${dim.unit}${Math.abs(kept - v) > dim.step ? ' (the closest we can make)' : ''}` });
  } else if (word && spoken) { d.dims[word[0]] = spoken; understood.push({ label: t.dims.find((x) => x.id === word[0])!.label, value: `About ${spoken} ${t.dims[0].unit}` }); }
  else if (id === 'dress') questions.push({ id: 'length', text: 'How long should it be?', choices: [{ label: 'Knee', add: 'knee-length' }, { label: 'Mid-calf', add: 'midi' }, { label: 'Floor', add: 'floor-length' }] });

  const materialsIn = [...(t.category === 'jewelry' ? METAL_WORDS : []), ...MATERIAL_WORDS];
  for (const [r, m] of materialsIn) {
    if (!r.test(text)) continue;
    const material = materialById.get(m)!;
    const parts = t.parts.filter((p) => p.families.includes(material.family));
    const targets = parts.filter((p) => !understood.some((u) => u.label === `${p.label} material`)).filter((p, _i, all) => p.id === main || !all.some((x) => x.id === main) || p.families.join() === t.parts[0].families.join());
    for (const p of targets) { d = withMaterial(d, p.id, m); understood.push({ label: `${p.label} material`, value: material.name }); }
  }
  // Metal words name the metal on jewelry, so they mustn't also be read as a colour.
  if (t.category === 'jewelry') text = text.replace(/\b(gold|golden|silver)\b/g, ' ');

  const paint = (part: string, fill: Fill) => {
    const m = materialById.get(d.parts[part].materialId)!;
    if (m.family === 'metal' || m.id === 'pearl' || m.id === 'carnelian') return false;
    d.parts[part] = { ...d.parts[part], fill: fill.kind === 'gradient' && !allowsGradient(m) ? solid(fill.stops[0]) : fill };
    return true;
  };
  const partColors = new Set<string>();
  for (const p of t.parts) {
    const words = PART_WORDS[p.id];
    const hit = words && new RegExp(`\\b${COLOR}(?: \\w+)? (?:${words})\\b`).exec(text);
    if (hit && paint(p.id, solid(COLORS[hit[1]]))) { partColors.add(p.id); understood.push({ label: `${p.label} colour`, value: hit[1] }); text = text.replace(hit[0], ' '); }
  }

  const fade = new RegExp(`\\b(?:from )?${COLOR}(?:[- ](?:in)?to[- ]|\\s?(?:→|->)\\s?)${COLOR}\\b`).exec(text);
  const wantsFade = !!fade || /\b(gradient|ombr[eé]|fade)\b/.test(text);
  const named = [...text.replace(fade?.[0] ?? '\0', ' ').matchAll(new RegExp(`\\b${COLOR}\\b`, 'g'))].map((m) => m[1]);
  const stops = [...new Set([...(fade ? [fade[1], fade[2]] : []), ...named])].slice(0, 4);
  let fill: Fill | null = null;
  if (wantsFade && stops.length > 1) { fill = grad(180, ...stops.map((c) => COLORS[c])); understood.push({ label: 'Colour', value: `${stops.join(' to ')} gradient` }); }
  else if (stops.length) {
    fill = solid(COLORS[stops[0]]); understood.push({ label: 'Colour', value: stops[0] });
    if (wantsFade) questions.push({ id: 'fade', text: `What should ${stops[0]} fade into?`, choices: ['gold', 'cream', 'black', 'pink'].filter((c) => c !== stops[0]).map((c) => ({ label: c[0].toUpperCase() + c.slice(1), add: `${stops[0]} to ${c} gradient` })) });
  } else if (imageColors.length) { fill = wantsFade && imageColors.length > 1 ? grad(180, ...imageColors) : solid(imageColors[0]); understood.push({ label: 'Colour', value: 'Taken from your picture' }); }
  const paintable = t.parts.some((p) => { const m = materialById.get(d.parts[p.id].materialId)!; return m.family !== 'metal' && m.id !== 'pearl' && m.id !== 'carnelian'; });
  if (fill) {
    const same = t.parts.filter((p) => !partColors.has(p.id) && p.families[0] === (t.category === 'jewelry' ? 'stone' : t.parts[0].families[0]));
    for (const p of same) paint(p.id, p.id === 'waist' && fill.kind === 'gradient' ? solid(fill.stops.at(-1)!) : fill);
  } else if (!partColors.size && paintable) questions.push({ id: 'colour', text: 'Which colour?', choices: ['Emerald', 'Hibiscus', 'Indigo', 'Marigold', 'Black'].map((c) => ({ label: c, add: c.toLowerCase() })) });

  const pattern = find(PATTERNS, text);
  if (pattern) {
    const takes = t.parts.filter((p) => allowedPatterns(materialById.get(d.parts[p.id].materialId)!).includes(pattern));
    if (takes.length) { for (const p of takes) d.parts[p.id] = { ...d.parts[p.id], pattern }; understood.push({ label: 'Pattern', value: pattern }); }
    else notUsed.push(`${pattern} pattern`);
  }
  const words = /engraved?(?: with)? ["“']([^"”']{1,24})["”']/i.exec(raw);
  if (words && t.engravable) { d.engraving = words[1]; understood.push({ label: 'Engraving', value: words[1] }); }

  const lead = stops[0] && !wantsFade ? stops[0] : fade ? stops.at(-1)! : '';
  const name = `${lead ? `${lead} ` : 'my '}${t.name.toLowerCase()}`;
  return { source: 'simulated', design: d, name: name[0].toUpperCase() + name.slice(1), understood, questions: questions.slice(0, 2), notUsed };
}

/** Accepts a design from outside only if every part, option and dimension is one the studio knows. */
export function acceptDesign(x: unknown): Design | null {
  const d = x as Design;
  const t = d && typeof d === 'object' ? templateById[d.templateId] : undefined;
  if (!t || !d.parts || !d.options || !d.dims) return null;
  const hex = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  for (const p of t.parts) {
    const f = d.parts[p.id]?.fill;
    const good = f?.kind === 'solid' ? hex(f.color) : f?.kind === 'gradient' && Array.isArray(f.stops) && f.stops.length >= 2 && f.stops.length <= 4 && f.stops.every(hex) && Number.isFinite(f.angle);
    if (!good) return null;
  }
  if (designProblems(d, materialById).length) return null;
  // Rebuilt key by key so nothing unexpected is stored.
  let clean: Design = { templateId: t.id, parts: {}, options: Object.fromEntries(t.options.map((o) => [o.id, d.options[o.id]])), dims: Object.fromEntries(t.dims.map((k) => [k.id, d.dims[k.id]])) };
  for (const p of t.parts) { const s = d.parts[p.id]; clean.parts[p.id] = { materialId: s.materialId, fill: s.fill, ...(s.pattern ? { pattern: s.pattern } : {}) }; }
  for (const p of t.parts) clean = withMaterialKept(clean, p.id);
  if (t.engravable && typeof d.engraving === 'string' && d.engraving) clean.engraving = d.engraving.slice(0, 24);
  return clean;
}
/** Re-applies a part's own material, which strips colouring that material can't carry. */
function withMaterialKept(d: Design, part: string): Design {
  const m = materialById.get(d.parts[part].materialId)!;
  const { fill, pattern } = d.parts[part];
  const f = fill.kind === 'gradient' && !allowsGradient(m) ? solid(fill.stops[0]) : fill;
  return { ...d, parts: { ...d.parts, [part]: { materialId: m.id, fill: f, ...(pattern && allowedPatterns(m).includes(pattern) ? { pattern } : {}) } } };
}

/** Set VITE_CONCEPT_API_URL to your own server route to use a real model. Keys belong there, never here. */
export const conceptEndpoint: string | undefined = import.meta.env?.VITE_CONCEPT_API_URL || undefined;

/** Tries the live service when one is set up, and falls back to the word rules if it fails in any way. */
export async function createConcept(text: string, chosen?: TemplateId, imageColors: string[] = [], endpoint = conceptEndpoint, send: typeof fetch = fetch): Promise<Concept & { fellBack?: boolean }> {
  const local = () => readDescription(text, chosen, imageColors);
  if (!endpoint) return local();
  try {
    const res = await send(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description: text, templateId: chosen ?? null, colors: imageColors }), signal: AbortSignal.timeout(12000) });
    const design = res.ok ? acceptDesign(((await res.json()) as { design?: unknown }).design) : null;
    if (!design) return { ...local(), fellBack: true };
    const t = templateById[design.templateId];
    return { source: 'live', design, name: `My ${t.name.toLowerCase()}`, understood: [{ label: 'Starting point', value: t.name }], questions: [], notUsed: [] };
  } catch { return { ...local(), fellBack: true }; }
}
