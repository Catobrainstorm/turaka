import { useEffect, useRef, useState } from 'react';
import { TOURS, type TourId } from '../../lib/guide';
import { useGuide } from '../../store/guide';

/** A small card that points at real controls one at a time. It never blocks the page behind it. */
export function Tour({ id }: { id: TourId }) {
  const { tour, goTo, endTour } = useGuide();
  const step = tour?.id === id ? tour.step : 0;
  const steps = TOURS[id].steps;
  const s = steps[step];
  const card = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(false);

  useEffect(() => {
    if (!s.target) return;
    let el: Element | null = null;
    let tries = 0;
    // The page being pointed at may still be loading.
    const find = () => {
      el = document.querySelector(s.target!);
      if (!el) { if (tries++ < 40) timer = window.setTimeout(find, 100); return; }
      el.setAttribute('data-pointed', '');
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      setTop(r.top + Math.min(r.height, window.innerHeight) / 2 > window.innerHeight * 0.52);
    };
    let timer = window.setTimeout(find, 0);
    return () => { window.clearTimeout(timer); el?.removeAttribute('data-pointed'); };
  }, [s]);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, [step]);

  return (
    <div ref={card} tabIndex={-1} className="tour" data-top={top} role="dialog" aria-label={TOURS[id].name} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour(); } }}>
      <div aria-live="polite"><small>Turaka Guide, step {step + 1} of {steps.length}</small><h2>{s.title}</h2><p>{s.text}</p></div>
      <div className="tour-actions">
        <button type="button" className="link" onClick={endTour}>{step === steps.length - 1 ? 'Close' : 'Stop'}</button>
        {step > 0 && <button type="button" className="btn btn-quiet" onClick={() => goTo(step - 1)}>Back</button>}
        {step < steps.length - 1 ? <button type="button" className="btn btn-light" onClick={() => goTo(step + 1)}>Next</button> : <button type="button" className="btn btn-light" onClick={endTour}>Done</button>}
      </div>
    </div>
  );
}
