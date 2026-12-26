/** A 240 degree gauge for a 0..10 grade point average. */
const CX = 170;
const CY = 160;
const RADIUS = 130;
const START = 210;
const SWEEP = 240;

function point(value: number, radius: number): string {
  const angle = ((START - (value / 10) * SWEEP) * Math.PI) / 180;
  return `${(CX + radius * Math.cos(angle)).toFixed(1)} ${(CY - radius * Math.sin(angle)).toFixed(1)}`;
}

function arc(value: number): string {
  const large = (value / 10) * SWEEP > 180 ? 1 : 0;
  return `M${point(0, RADIUS)}A${RADIUS} ${RADIUS} 0 ${large} 1 ${point(value, RADIUS)}`;
}

function path(className: string, d: string): SVGPathElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('class', className);
  el.setAttribute('d', d);
  return el;
}

export function dial(value: number | null, target: number, label: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 340 250');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  svg.append(path('dial-track', arc(10)));
  if (value) svg.append(path('dial-value', arc(value)));
  svg.append(path('dial-target', `M${point(target, 112)}L${point(target, 150)}`));
  return svg;
}
