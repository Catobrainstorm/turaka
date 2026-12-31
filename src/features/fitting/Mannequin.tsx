import type { Design, Mannequin as Settings } from '../../domain/schema';
import { DesignShape, WORN, type View } from '../../art/ProductArt';
import { bodyOf, sizeChart } from '../../lib/fit';

/** A neutral figure with the garment over it. Lengths share one scale, so the hem lands where the numbers say. */
export function Mannequin({ design, size, settings, view, label }: { design: Design; size: string; settings: Settings; view: View; label: string }) {
  const b = bodyOf(settings);
  const M = sizeChart.M;
  const floor = 90 + b.shoulderHeight * WORN;
  const y = (share: number) => floor - share * b.height * WORN;
  const [bust, waist, hip] = [(47 * b.bust) / M.bust, (37 * b.waist) / M.waist, (56 * b.hips) / M.hips];
  const sh = 30 + bust * 0.6;
  const crotch = floor - b.inseam * WORN;
  const [thigh, knee, calf] = [hip * 0.98, 24 + hip * 0.3, 22 + hip * 0.28];
  const half = (s: 1 | -1) => {
    const X = (v: number) => 200 + s * v;
    return { X, shoulder: `C${X(16)},92 ${X(sh * 0.7)},92 ${X(sh)},102` };
  };
  const [R, L] = [half(1).X, half(-1).X];
  const body = `M${L(13)},78 C${L(16)},92 ${L(sh * 0.7)},92 ${L(sh)},102 C${L(sh + 4)},120 ${L(bust)},138 ${L(bust)},158 C${L(bust)},180 ${L(waist)},${y(0.64)} ${L(waist)},${y(0.61)} C${L(waist)},${y(0.57)} ${L(hip)},${y(0.55)} ${L(hip)},${y(0.5)} C${L(thigh)},${y(0.42)} ${L(knee + 4)},${y(0.33)} ${L(knee)},${y(0.28)} C${L(calf + 5)},${y(0.22)} ${L(26)},${y(0.1)} ${L(24)},${y(0.04)} L${L(31)},${floor} L${L(8)},${floor} L${L(12)},${y(0.05)} C${L(9)},${y(0.14)} ${L(6)},${y(0.24)} ${L(6)},${y(0.3)} C${L(4)},${y(0.36)} 200,${crotch + 24} 200,${crotch} C200,${crotch + 24} ${R(4)},${y(0.36)} ${R(6)},${y(0.3)} C${R(6)},${y(0.24)} ${R(9)},${y(0.14)} ${R(12)},${y(0.05)} L${R(8)},${floor} L${R(31)},${floor} L${R(24)},${y(0.04)} C${R(26)},${y(0.1)} ${R(calf + 5)},${y(0.22)} ${R(knee)},${y(0.28)} C${R(knee + 4)},${y(0.33)} ${R(thigh)},${y(0.42)} ${R(hip)},${y(0.5)} C${R(hip)},${y(0.55)} ${R(waist)},${y(0.57)} ${R(waist)},${y(0.61)} C${R(waist)},${y(0.64)} ${R(bust)},180 ${R(bust)},158 C${R(bust)},138 ${R(sh + 4)},120 ${R(sh)},102 C${R(sh * 0.7)},92 ${R(16)},92 ${R(13)},78 Z`;
  const arm = (s: 1 | -1) => `M${200 + s * (sh - 9)},112 Q${200 + s * (sh + 20)},190 ${200 + s * (sh + 38)},${y(0.45)}`;

  const c = sizeChart[size] ?? M;
  // Cloth never draws narrower than the body beneath it. The notes say when a size runs small.
  const trousers = design.templateId === 'trousers';
  const cut = trousers ? c.hips / M.hips : c.bust / M.bust;
  const need = trousers ? Math.max(b.hips / M.hips, b.waist / M.waist) : Math.max(b.bust / M.bust, design.templateId === 'dress' ? Math.max(b.waist / M.waist, design.options.silhouette === 'column' ? b.hips / M.hips : 0) : 0);
  const sx = Math.max(cut, need * 0.99);
  const headY = y(0.935);
  return (
    <svg viewBox="-40 -44 480 720" role="img" aria-label={label} className="mannequin">
      <ellipse cx="200" cy={floor + 3} rx="120" ry="9" fill="#120a30" opacity=".16" />
      <g fill={settings.tone} stroke={settings.tone}>
        <path d={arm(-1)} fill="none" strokeWidth="19" strokeLinecap="round" /><path d={arm(1)} fill="none" strokeWidth="19" strokeLinecap="round" />
        <rect x="187" y={headY + 16} width="26" height={90 - headY - 8} rx="10" stroke="none" />
        <path d={body} strokeWidth="1" strokeLinejoin="round" /><ellipse cx="200" cy={headY} rx={b.height * 0.16} ry={b.height * 0.222} stroke="none" />
      </g>
      <clipPath id="base-layer"><path d={body} /></clipPath>
      <rect clipPath="url(#base-layer)" x="0" y="122" width="400" height={y(0.4) - 122} fill="#fff" opacity=".5" />
      <g transform={`translate(200 ${trousers ? crotch - 206 : 0}) scale(${sx} 1) translate(-200 0)`}><DesignShape design={design} view={view} worn /></g>
    </svg>
  );
}
