import type { Design } from '../domain/schema';

export interface Box { x: number; y: number; w: number; h: number }

/** Scale (artwork units per cm) and seat position for stools, so width and height stay in true proportion. */
export function stoolBox(d: Design) {
  const u = Math.min(330 / d.dims.width, 330 / d.dims.height);
  return { u, top: 250 - (d.dims.height * u) / 2 };
}

/**
 * The part of the artwork that the listed width × height describes: the body of a bag
 * without its handles, a whole stool. Null when the drawing has no measurable outline.
 */
export function outlineBox(d: Design): Box | null {
  if (d.templateId === 'bag') {
    const h = 78 + ((d.dims.width - 18) / 28) * 72;
    if (d.options.shape === 'tote') return { x: 200 - h, y: 206, w: h * 2, h: 216 };
    if (d.options.shape === 'baguette') return { x: 200 - h * 1.36, y: 238, w: h * 2.72, h: 130 };
    return null;
  }
  if (d.templateId === 'stool') {
    const { u, top } = stoolBox(d);
    return { x: 200 - (d.dims.width * u) / 2, y: top, w: d.dims.width * u, h: d.dims.height * u };
  }
  return null;
}
