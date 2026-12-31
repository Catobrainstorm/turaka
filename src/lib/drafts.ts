import type { Design, Draft, TemplateId } from '../domain/schema';
import { APPAREL, SHOES, productById, variantDesign } from '../domain/catalog';
import { devices } from '../domain/devices';
import { templateById } from '../domain/templates';

// randomUUID is missing on plain-http pages, such as a phone opening the dev server.
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function sizesFor(d: Pick<Draft, 'design' | 'baseProductId'>): string[] {
  const t = templateById[d.design.templateId];
  if (t.id === 'phonecase') return devices.flatMap((b) => b.models.flatMap((m) => m.variants.map(([v]) => `${b.id}:${m.id}:${v}`)));
  const p = d.baseProductId ? productById.get(d.baseProductId) : undefined;
  if (p) return p.sizes;
  if (t.category === 'clothing') return APPAREL;
  if (t.category === 'footwear') return SHOES;
  return t.id === 'ring' ? ['5', '6', '7', '8', '9', '10', '11'] : ['One size'];
}

const make = (name: string, design: Design, original: Design, extra: Partial<Draft>): Draft => {
  const d: Draft = { id: newId(), name, design, original, size: '', updatedAt: Date.now(), ...extra };
  const sizes = sizesFor(d);
  return { ...d, size: sizes.includes(d.size) ? d.size : sizes.length === 1 ? sizes[0] : '' };
};

export function draftFromProduct(productId: string, variantId?: string, size = ''): Draft | null {
  const p = productById.get(productId);
  if (!p) return null;
  const design = variantDesign(p, variantId);
  return make(`My ${p.name}`, design, design, { baseProductId: p.id, size });
}
export function draftFromTemplate(id: string, size = ''): Draft | null {
  const t = Object.hasOwn(templateById, id) ? templateById[id as TemplateId] : undefined;
  return t ? make(`My ${t.name.toLowerCase()}`, t.starter, t.starter, { size }) : null;
}
export const draftFromConcept = (name: string, design: Design, brief: string): Draft => make(name, design, templateById[design.templateId].starter, { brief });
