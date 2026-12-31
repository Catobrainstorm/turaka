import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ProductArt } from '../../art/ProductArt';
import { productById, sizeLabel, variantDesign } from '../../domain/catalog';
import { templateById, templates } from '../../domain/templates';
import type { TemplateId } from '../../domain/schema';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';

/** Slice 1 placeholder: the template library. The studio itself arrives in Slice 3. */
export function CreatePage() {
  usePageTitle('Create');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const base = productById.get(params.get('from') ?? '');
  const tpl = templateById[params.get('template') as TemplateId];
  const chosen = base ? { name: base.name, design: variantDesign(base, params.get('variant') ?? undefined) } : tpl ? { name: tpl.name, design: tpl.starter } : null;
  const device = params.get('device');
  const words = q.toLowerCase().trim();
  const shown = templates.filter((t) => [t.name, ...t.keywords].some((k) => k.toLowerCase().startsWith(words)));
  return (
    <div className="page">
      <h1>Create</h1>
      <p className="notice">The studio isn’t built yet. You can choose a starting point here, but not edit it.</p>
      {chosen && <div className="chosen"><ProductArt design={chosen.design} label={`Illustration of ${chosen.name}`} /><div><h2>{chosen.name}</h2><p>Changeable parts: {templateById[chosen.design.templateId].parts.map((p) => p.label.toLowerCase()).join(', ')}.</p>{device && <p>For: {sizeLabel(device)}. A maker would need to confirm this fit.</p>}</div></div>}
      <label className="search"><span className="sr">Search templates</span><input type="search" placeholder="Search templates, such as “gown” or “hoops”" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {shown.length ? <div className="blanks wrap">{shown.map((t) => <button key={t.id} type="button" onClick={() => setParams({ template: t.id })}><ProductArt design={t.starter} /><span>{t.name}</span></button>)}</div>
        : <Empty title="No template for that yet">Try “dress”, “bag” or “earrings”.</Empty>}
    </div>
  );
}
