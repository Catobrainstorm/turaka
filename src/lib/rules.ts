import type { Design, Fill, Material, PatternId } from '../domain/schema';
import { materialById, materials } from '../domain/materials';
import { productById } from '../domain/catalog';
import { deviceName } from '../domain/devices';
import { solid, templateById } from '../domain/templates';
import { checkCompatibility } from './compat';
import { naturalColour } from './pricing';

/** `block` can't be made as drawn. `review` might be fine, but a maker has to say so. */
export interface Issue {
  id: string;
  level: 'block' | 'review' | 'note';
  part?: string;
  text: string;
  fix?: { label: string; design: Design };
}

export const allowsGradient = (m: Material) => ['fabric', 'knit'].includes(m.family) || m.id === 'glass';
export function allowedPatterns(m: Material): PatternId[] {
  if (m.id === 'tpu' || m.family === 'fibre') return ['plain', 'weave'];
  if (m.family === 'knit') return ['plain', 'stripe'];
  if (m.family !== 'fabric') return ['plain'];
  const resist = ['cotton-poplin', 'linen', 'adire-cotton', 'canvas'].includes(m.id);
  return ['plain', 'stripe', 'check', 'dot', ...(resist ? (['adire'] as const) : [])];
}

/** Changes a part's material and drops any colouring the new one can't carry. */
export function withMaterial(d: Design, part: string, materialId: string): Design {
  const m = materialById.get(materialId)!;
  const old = d.parts[part];
  const wasNatural = naturalColour(materialById.get(old.materialId)!);
  let fill: Fill = old.fill;
  if (naturalColour(m) || wasNatural) fill = solid(m.swatch);
  else if (fill.kind === 'gradient' && !allowsGradient(m)) fill = solid(fill.stops[0]);
  const pattern = old.pattern && allowedPatterns(m).includes(old.pattern) ? old.pattern : undefined;
  return { ...d, parts: { ...d.parts, [part]: { materialId, fill, ...(pattern && pattern !== 'plain' ? { pattern } : {}) } } };
}
const withOption = (d: Design, id: string, v: string): Design => ({ ...d, options: { ...d.options, [id]: v } });
const withDim = (d: Design, id: string, v: number): Design => ({ ...d, dims: { ...d.dims, [id]: v } });

const nameOf = (id: string) => materialById.get(id)!.name;
const swap = (d: Design, part: string, id: string) => ({ label: `Use ${nameOf(id).toLowerCase()}`, design: withMaterial(d, part, id) });

export function designIssues(d: Design): Issue[] {
  const t = templateById[d.templateId];
  const { options: o, dims } = d;
  const out: Issue[] = [];
  const mat = (part: string) => materialById.get(d.parts[part].materialId)!;

  for (const p of t.parts) {
    const m = mat(p.id);
    if (m.stock === 'unavailable') {
      const other = materials.find((x) => x.stock === 'available' && x.family === m.family) ?? materials.find((x) => x.stock === 'available' && p.families.includes(x.family))!;
      out.push({ id: `stock:${p.id}`, level: 'block', part: p.id, text: `${m.name} is out of stock in the demo catalog.`, fix: swap(d, p.id, other.id) });
    } else if (m.stock === 'limited' && !out.some((i) => i.id === `limited:${m.id}`)) out.push({ id: `limited:${m.id}`, level: 'note', part: p.id, text: `${m.name} is in limited supply, so it adds ${m.leadDays} days.` });
  }
  if (t.id === 'dress') {
    if (mat('body').family === 'knit' && (o.silhouette === 'full' || o.neckline === 'sweetheart')) out.push({ id: 'knit', level: 'block', part: 'body', text: `${mat('body').name} stretches too much to hold ${o.silhouette === 'full' ? 'a full skirt' : 'a strapless neckline'}.`, fix: swap(d, 'body', 'cotton-poplin') });
    if (o.neckline === 'sweetheart' && o.sleeves !== 'none') out.push({ id: 'strapless', level: 'review', text: 'A strapless neckline gives sleeves nothing to hang from. A maker may need to add hidden straps.', fix: { label: 'Use a square neckline', design: withOption(d, 'neckline', 'square') } });
    if (d.parts.body.fill.kind === 'gradient' && dims.length >= 135) out.push({ id: 'long-fade', level: 'review', part: 'body', text: 'A gradient this long is blended by hand, so a maker checks it before cutting.' });
  }
  if (t.id === 'top' && mat('body').family === 'knit' && o.neckline === 'sweetheart') out.push({ id: 'knit', level: 'block', part: 'body', text: `${mat('body').name} stretches too much to hold a strapless neckline.`, fix: swap(d, 'body', 'cotton-poplin') });
  if (t.id === 'sneaker' && dims.sole > 45) out.push({ id: 'sole', level: 'review', text: 'Above 45 mm, a sole needs a stability check.', fix: { label: 'Set the sole to 42 mm', design: withDim(d, 'sole', 42) } });
  if (t.id === 'heel') {
    const m = mat('heel');
    const soft = ['natural-rubber', 'eva-foam', 'tpu'].includes(m.id);
    if (soft && dims.height > 40) out.push({ id: 'soft-heel', level: 'block', part: 'heel', text: `${m.name} would bend under weight at ${dims.height} mm.`, fix: swap(d, 'heel', 'stacked-wood') });
    else if (o.heelShape === 'stiletto' && m.id === 'stacked-wood' && dims.height > 60) out.push({ id: 'wood-stiletto', level: 'block', part: 'heel', text: `A wooden stiletto could snap at ${dims.height} mm.`, fix: swap(d, 'heel', 'brass') });
    if (dims.height > 95 && o.strap === 'none') out.push({ id: 'high-heel', level: 'review', text: 'Above 95 mm without a strap, the foot can slide forward.', fix: { label: 'Add an ankle strap', design: withOption(d, 'strap', 'ankle') } });
  }
  if (t.id === 'earrings' && dims.size > 65 && mat('metal').id !== 'titanium') out.push({ id: 'heavy', level: 'review', text: 'Earrings this long may be heavy to wear.', fix: { label: 'Shorten to 60 mm', design: withDim(d, 'size', 60) } });
  if (t.id === 'ring' && d.engraving && dims.band < 3) out.push({ id: 'narrow', level: 'block', text: 'A band under 3 mm is too narrow to engrave.', fix: { label: 'Widen to 3 mm', design: withDim(d, 'band', 3) } });
  if (t.id === 'necklace' && d.engraving && mat('stone').family === 'stone') out.push({ id: 'engrave-stone', level: 'review', text: 'Stones can crack when engraved, so the maker would mark the clasp instead.' });
  if (t.id === 'bag') {
    if (mat('handle').family === 'cord' && dims.width > 30) out.push({ id: 'cord', level: 'block', part: 'handle', text: 'Cord handles aren’t strong enough for a bag wider than 30 cm.', fix: swap(d, 'handle', 'full-grain') });
    if (mat('body').family === 'fibre' && dims.width > 42) out.push({ id: 'raffia-wide', level: 'review', part: 'body', text: 'Raffia can sag when it’s wider than 42 cm.', fix: { label: 'Set the width to 42 cm', design: withDim(d, 'width', 42) } });
  }
  if (t.id === 'stool') {
    if (dims.height > 60 && dims.width < 38) out.push({ id: 'tip', level: 'block', text: `At ${dims.height} cm tall and ${dims.width} cm wide it could tip over.`, fix: { label: 'Widen to 42 cm', design: withDim(d, 'width', 42) } });
    if (dims.width > 110) out.push({ id: 'span', level: 'review', text: 'Beyond 110 cm the seat needs a load check.', fix: { label: 'Set the width to 110 cm', design: withDim(d, 'width', 110) } });
  }
  return out;
}

/** Adds the one check that needs more than the design: does this case fit that phone? */
export function draftIssues(d: { design: Design; baseProductId?: string; size: string }): Issue[] {
  const out = designIssues(d.design);
  if (d.design.templateId !== 'phonecase' || !d.size) return out;
  const p = d.baseProductId ? productById.get(d.baseProductId) : undefined;
  const fit = p ? checkCompatibility(p, d.size) : null;
  if (fit?.status === 'incompatible') out.push({ id: 'phone', level: 'block', text: `${deviceName(d.size)}: ${fit.reason} Start from the blank phone case instead.` });
  else if (fit?.status !== 'confirmed') out.push({ id: 'phone', level: 'review', text: `No maker has confirmed a case for the ${deviceName(d.size) ?? 'chosen phone'} yet.` });
  return out;
}
