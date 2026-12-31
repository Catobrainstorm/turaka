import { GuideIcon } from '../../shell/Icons';
import { useGuide } from '../../store/guide';

/** `float` hangs in the corner of every page. In the studio a second one sits on the preview, clear of the controls. */
export function GuideButton({ float }: { float?: boolean }) {
  const open = useGuide((s) => s.open);
  const touring = useGuide((s) => !!s.tour);
  const setOpen = useGuide((s) => s.setOpen);
  if (float && (open || touring)) return null;
  return <button type="button" className={`guide-btn ${float ? 'hang' : 'in-place'}`} aria-label="Ask Turaka Guide" aria-expanded={open} title="Turaka Guide" onClick={() => setOpen(!open)}><GuideIcon size={float ? 26 : 23} />{float && <span>Guide</span>}</button>;
}
