import type { Design, Draft, Material, Template, TemplateId } from '../domain/schema';
import { materialById } from '../domain/materials';
import { productById } from '../domain/catalog';
import { templateById } from '../domain/templates';

/** Demo rates for work on top of materials. Nothing here is a quote. */
export const RATES = { setup: 10, dye: 6, gradient: 14, pattern: 10, engraving: 12 };

/** The part whose material use grows with one dimension. */
const GROWS: Partial<Record<TemplateId, [part: string, dim: string]>> = {
  dress: ['body', 'length'], top: ['body', 'length'], jacket: ['body', 'length'], trousers: ['legs', 'inseam'],
  sneaker: ['sole', 'sole'], heel: ['heel', 'height'], earrings: ['metal', 'size'], necklace: ['metal', 'length'],
  ring: ['metal', 'band'], bag: ['body', 'width'], hat: ['brim', 'brim'], scarf: ['body', 'length'], stool: ['seat', 'width'],
};

export function usageOf(d: Design, partId: string): number {
  const t = templateById[d.templateId];
  const base = t.parts.find((p) => p.id === partId)!.usage;
  const g = GROWS[d.templateId];
  if (!g || g[0] !== partId) return base;
  return base * (0.5 + (0.5 * d.dims[g[1]]) / t.dims.find((x) => x.id === g[1])!.default);
}

const materialOf = (d: Design, part: string) => materialById.get(d.parts[part].materialId)!;
const costOf = (d: Design, part: string) => Math.round(materialOf(d, part).rate * usageOf(d, part));
const optionCost = (t: Template, d: Design) => t.options.reduce((s, o) => s + o.choices.find((c) => c.id === d.options[o.id])!.cost, 0);

export interface Row { id: string; label: string; detail: string; amount: number }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const sameDesign = (a: Design, b: Design) => diffDesign(a, b).length === 0;

/** Colour comes with these materials, so choosing one never adds a dye charge. */
export const naturalColour = (m: Material) => m.family === 'metal' || m.id === 'carnelian' || m.id === 'pearl';

/** Every difference between two versions, each with its own cost. */
export function diffDesign(from: Design, to: Design, blank = false): Row[] {
  const t = templateById[to.templateId];
  const rows: Row[] = [];
  const resized: Design = { ...from, dims: to.dims };
  for (const p of t.parts) {
    const [a, b] = [from.parts[p.id], to.parts[p.id]];
    const m = materialOf(to, p.id);
    if (a.materialId !== b.materialId) {
      rows.push({ id: `material:${p.id}`, label: `${p.label}: ${m.name}`, detail: `instead of ${materialOf(from, p.id).name}`, amount: costOf(to, p.id) - costOf(resized, p.id) });
    }
    if (!same(a.fill, b.fill) && !naturalColour(m)) {
      const fade = b.fill.kind === 'gradient';
      rows.push({ id: `fill:${p.id}`, label: `${p.label}: ${fade ? 'gradient' : 'new colour'}`, detail: fade ? 'Blended by hand' : blank ? 'Included with a blank' : 'Dyed to order', amount: fade ? RATES.gradient : blank ? 0 : RATES.dye });
    }
    if ((a.pattern ?? 'plain') !== (b.pattern ?? 'plain')) {
      const on = (b.pattern ?? 'plain') !== 'plain';
      rows.push({ id: `pattern:${p.id}`, label: `${p.label}: ${on ? `${b.pattern} pattern` : 'no pattern'}`, detail: '', amount: on ? RATES.pattern : 0 });
    }
  }
  for (const o of t.options) {
    if (from.options[o.id] === to.options[o.id]) continue;
    const pick = (d: Design) => o.choices.find((c) => c.id === d.options[o.id])!;
    rows.push({ id: `option:${o.id}`, label: `${o.label}: ${pick(to).label}`, detail: `instead of ${pick(from).label}`, amount: pick(to).cost - pick(from).cost });
  }
  for (const x of t.dims) {
    if (from.dims[x.id] === to.dims[x.id]) continue;
    const g = GROWS[to.templateId];
    const amount = g?.[1] === x.id ? costOf(resized, g[0]) - costOf(from, g[0]) : 0;
    rows.push({ id: `dim:${x.id}`, label: `${x.label}: ${to.dims[x.id]} ${x.unit}`, detail: `instead of ${from.dims[x.id]} ${x.unit}`, amount });
  }
  if ((from.engraving ?? '') !== (to.engraving ?? '')) {
    rows.push(to.engraving ? { id: 'engraving', label: `Engraving: “${to.engraving}”`, detail: '', amount: from.engraving ? 0 : RATES.engraving } : { id: 'engraving', label: 'No engraving', detail: '', amount: 0 });
  }
  return rows;
}

export interface Estimate {
  /** What the starting point costs, itemised. */
  base: Row[];
  original: number;
  changes: Row[];
  customization: number;
  total: number;
  days: [number, number];
}

type Priced = Pick<Draft, 'design' | 'original' | 'baseProductId'>;

export function estimate({ design, original, baseProductId }: Priced): Estimate {
  const t = templateById[design.templateId];
  const product = baseProductId ? productById.get(baseProductId) : undefined;
  const base: Row[] = product
    ? [{ id: 'product', label: product.name, detail: 'Price as sold', amount: product.price }]
    : [
      { id: 'labour', label: 'Making', detail: `One ${t.name.toLowerCase()}, by hand`, amount: t.labour + optionCost(t, original) },
      ...t.parts.map((p) => ({ id: p.id, label: `${p.label}: ${materialOf(original, p.id).name}`, detail: `${Math.round(usageOf(original, p.id) * 10) / 10} ${materialOf(original, p.id).unit} at $${materialOf(original, p.id).rate}`, amount: costOf(original, p.id) })),
    ];
  const changes = diffDesign(original, design, !product);
  if (product && changes.length) changes.unshift({ id: 'setup', label: 'Made-to-order setup', detail: 'One-off, however much you change', amount: RATES.setup });
  const sum = (r: Row[]) => r.reduce((s, x) => s + x.amount, 0);
  const lead = t.makeDays + Math.max(...t.parts.map((p) => materialOf(design, p.id).leadDays));
  return {
    base, original: sum(base), changes, customization: sum(changes), total: sum(base) + sum(changes),
    days: product && !changes.length ? product.deliveryDays : [lead, lead + 4],
  };
}

/** Backdrop for a draft: its product's stage, or one tinted from the design. */
export function stageOf(d: Priced): [string, string] {
  const p = d.baseProductId ? productById.get(d.baseProductId) : undefined;
  return p?.stage ?? ['#fbf3df', '#cdbdf2'];
}
