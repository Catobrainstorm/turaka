import { useEffect, useState } from 'react';
import type { Fill } from '../../domain/schema';
import { grad } from '../../domain/templates';
import { fillCss, inkFor } from '../../lib/color';
import { isReadable, makeReadable } from '../../lib/theme';
import { FillEditor } from '../../shell/FillEditor';
import { defaultTheme, useApp } from '../../store/app';

const START: [string, Fill][] = [
  ['Turaka', defaultTheme.background], ['First light', grad(160, '#ffe3cf', '#ffc9d9')], ['Shallow sea', grad(135, '#d6f2e3', '#c7e0ff')], ['Market sun', grad(180, '#ffe9a8', '#ffb98a')], ['Indigo night', grad(160, '#1b1747', '#3a2a7a')], ['Deep palm', grad(200, '#063b2a', '#0a5140')],
];
const same = (a: Fill, b: Fill) => JSON.stringify(a) === JSON.stringify(b);

/** Edits show across the whole app straight away, and are only kept once saved. */
export function Appearance() {
  const { theme, preview, previewTheme, saveTheme } = useApp();
  const [note, setNote] = useState('');
  useEffect(() => () => useApp.getState().previewTheme(null), []);
  const fill = preview ?? theme.background;
  const dirty = !same(fill, theme.background);
  const change = (f: Fill) => { previewTheme(f); setNote(''); };
  return (
    <section className="panel appearance" id="appearance" tabIndex={-1}>
      <h2>Appearance</h2>
      <p className="muted">Pick a background for Turaka. The whole app previews it as you go.</p>
      <div className="look">
        <div className="look-preview" style={{ background: fillCss(fill), color: inkFor(fill).ink }} role="img" aria-label={`Preview with ${inkFor(fill).ink === '#ffffff' ? 'light' : 'dark'} text`}>
          <b>Wear what you meant.</b><span>Text, cards and buttons on your background.</span><i>Card</i></div>
        <div className="controls">
          <fieldset><legend>Start from</legend><div className="chips">{START.map(([name, f]) => <button key={name} type="button" className="chip" aria-pressed={same(f, fill)} onClick={() => change(f)}><i style={{ background: fillCss(f) }} />{name}</button>)}</div></fieldset>
          <fieldset><legend>Your own</legend><FillEditor fill={fill} onChange={change} arrows /></fieldset>
        </div>
      </div>
      {!isReadable(fill) && <div className="verdict unconfirmed" role="status"><span aria-hidden>?</span><div><h3>Hard to read</h3><p>Text won’t stand out enough on every part of this background.</p><button type="button" className="btn" onClick={() => change(makeReadable(fill))}>Adjust for readable text</button></div></div>}
      <div className="look-bar"><button type="button" className="btn" aria-disabled={!dirty} onClick={() => { if (dirty) { saveTheme(fill); setNote('Saved on this device.'); } }}>Save</button>
        {dirty && <button type="button" className="btn btn-quiet" onClick={() => { previewTheme(null); setNote('Changes discarded.'); }}>Discard</button>}
        {!same(theme.background, defaultTheme.background) && !dirty && <button type="button" className="btn btn-quiet" onClick={() => { saveTheme(defaultTheme.background); setNote('Back to Turaka’s own colours.'); }}>Reset to default</button>}
        <p role="status">{dirty ? 'Preview only. Not saved yet.' : note}</p></div>
    </section>
  );
}
