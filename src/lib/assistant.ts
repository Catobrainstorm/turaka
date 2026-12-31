import type { Draft } from '../domain/schema';
import { materialById, materials } from '../domain/materials';
import { templateById } from '../domain/templates';
import { estimate } from './pricing';
import { draftIssues, withMaterial } from './rules';

export type Goal = 'cheaper' | 'faster';
export interface Alternative { id: string; label: string; why: string; design: Draft['design']; price: number; days: number }

/** Swaps that save money or time without causing a new problem. Deltas are against the current design. */
export function alternatives(d: Draft, goal: Goal): Alternative[] {
  const t = templateById[d.design.templateId];
  const now = estimate(d);
  const problems = (x: Draft) => draftIssues(x).filter((i) => i.level !== 'note').length;
  const before = problems(d);
  const out: Alternative[] = [];
  const consider = (id: string, label: string, why: string, design: Draft['design']) => {
    const next = { ...d, design };
    if (problems(next) > before) return;
    const e = estimate(next);
    out.push({ id, label, why, design, price: e.total - now.total, days: e.days[0] - now.days[0] });
  };
  for (const p of t.parts) for (const m of materials) {
    if (m.id === d.design.parts[p.id].materialId || m.stock !== 'available' || !p.families.includes(m.family)) continue;
    consider(`${p.id}:${m.id}`, `${m.name} for the ${p.label.toLowerCase()}`, m.note, withMaterial(d.design, p.id, m.id));
  }
  // Parts sharing a slow material only finish sooner if they all change together.
  const used = Map.groupBy(t.parts, (p) => d.design.parts[p.id].materialId);
  for (const [id, parts] of used) {
    if (parts.length < 2) continue;
    for (const m of materials) {
      if (m.id === id || m.stock !== 'available' || !parts.every((p) => p.families.includes(m.family))) continue;
      consider(`all:${m.id}`, `${m.name} for the ${parts.map((p) => p.label.toLowerCase()).join(' and ')}`, m.note, parts.reduce((x, p) => withMaterial(x, p.id, m.id), d.design));
    }
  }
  for (const o of t.options) for (const c of o.choices) {
    if (c.id === d.design.options[o.id]) continue;
    consider(`${o.id}:${c.id}`, `${o.label}: ${c.label.toLowerCase()}`, 'A simpler shape takes less work.', { ...d.design, options: { ...d.design.options, [o.id]: c.id } });
  }
  const ok = out.filter((a) => (goal === 'cheaper' ? a.price < 0 : a.days < 0));
  ok.sort((a, b) => (goal === 'cheaper' ? a.price - b.price || a.days - b.days : a.days - b.days || a.price - b.price));
  // One idea per part or option, so the list isn't three versions of the same swap.
  const seen = new Set<string>();
  return ok.filter((a) => { const k = a.id.split(':')[0]; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
}

export const materialNotes = (d: Draft) => templateById[d.design.templateId].parts.map((p) => {
  const m = materialById.get(d.design.parts[p.id].materialId)!;
  return { part: p.label, name: m.name, note: m.note, care: m.care, leadDays: m.leadDays };
});
