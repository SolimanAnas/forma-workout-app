/**
 * Inline SVG icon set (24×24, stroke = currentColor). Replaces emoji in app chrome so icons render
 * identically on every platform and follow the theme. Built with createElementNS — no innerHTML.
 * Icons are decorative by default (aria-hidden); pair them with visible text or an aria-label.
 */

type Shape =
  | ['path', string]
  | ['circle', number, number, number]
  | ['rect', number, number, number, number, number];

const ICONS = {
  home: [
    ['path', 'M3.5 10.5 12 3.5l8.5 7'],
    ['path', 'M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9'],
  ],
  activity: [['path', 'M3 12h4l2.5-7 5 14 2.5-7h4']],
  dumbbell: [
    ['path', 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11'],
  ],
  calendar: [
    ['rect', 3.5, 5, 17, 15.5, 2.5],
    ['path', 'M3.5 10h17M8 3v4M16 3v4'],
  ],
  calendarPlus: [
    ['rect', 3.5, 5, 17, 15.5, 2.5],
    ['path', 'M3.5 10h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5'],
  ],
  sliders: [
    ['path', 'M4 7h9M17 7h3M4 17h3M11 17h9'],
    ['circle', 15, 7, 2],
    ['circle', 9, 17, 2],
  ],
  sun: [
    ['circle', 12, 12, 4],
    ['path', 'M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'],
  ],
  moon: [['path', 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z']],
  chevronLeft: [['path', 'M15 18l-6-6 6-6']],
  chevronRight: [['path', 'M9 18l6-6-6-6']],
  arrowLeft: [['path', 'M19 12H5M11 18l-6-6 6-6']],
  search: [
    ['circle', 11, 11, 6.5],
    ['path', 'M20 20l-4.2-4.2'],
  ],
  plus: [['path', 'M12 5v14M5 12h14']],
  minus: [['path', 'M5 12h14']],
  x: [['path', 'M6 6l12 12M18 6 6 18']],
  trash: [['path', 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5']],
  check: [['path', 'M5 12.5l4.5 4.5L19 7.5']],
  flame: [
    [
      'path',
      'M12 21.5c3.9 0 6.5-2.7 6.5-6.4 0-3.3-2-5.6-4.2-7.9-.4 2-1.4 3.3-2.7 3.9C11.6 8 10.6 5 8.3 3c0 4.2-2.8 6.6-2.8 11.6 0 4 2.6 6.9 6.5 6.9z',
    ],
  ],
  trophy: [
    [
      'path',
      'M7 4h10v4.5a5 5 0 0 1-10 0V4zM17 5.5h2.5c0 2.5-1.3 3.8-2.9 4M7 5.5H4.5c0 2.5 1.3 3.8 2.9 4M12 13.5V17M8.5 20.5h7M9.5 17h5',
    ],
  ],
  clock: [
    ['circle', 12, 12, 8.5],
    ['path', 'M12 7.5V12l3 2'],
  ],
  play: [['path', 'M7.5 5v14l11.5-7z']],
  download: [['path', 'M12 4v11M7 10l5 5 5-5M5 20h14']],
  external: [['path', 'M14 4h6v6M20 4l-8.5 8.5M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5']],
  rotate: [['path', 'M4 4.5V9h4.5M5 15a7.5 7.5 0 1 0 1.5-8L4 9']],
  phone: [
    ['rect', 6.5, 2.5, 11, 19, 2.5],
    ['path', 'M11 18h2'],
  ],
  target: [
    ['circle', 12, 12, 8.5],
    ['circle', 12, 12, 4.5],
    ['circle', 12, 12, 0.8],
  ],
  star: [['path', 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z']],
  list: [['path', 'M9.5 6.5h10M9.5 12h10M9.5 17.5h10M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01']],
  info: [
    ['circle', 12, 12, 8.5],
    ['path', 'M12 11v5M12 8h.01'],
  ],
  flag: [['path', 'M5.5 21V4M5.5 4.5h11l-2.2 4 2.2 4h-11']],
  tool: [['path', 'M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2zM6 4l2.5 2.5M4 6l2.5 2.5']],
  volume: [['path', 'M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11']],
  palette: [
    [
      'path',
      'M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.6-1.6h2.1a3.5 3.5 0 0 0 3.5-3.5C20 6.8 16.4 3.5 12 3.5z',
    ],
    ['circle', 7.8, 11, 1],
    ['circle', 10.5, 7.5, 1],
    ['circle', 15, 7.8, 1],
  ],
  hand: [
    [
      'path',
      'M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 10.5V4.5a1.5 1.5 0 0 1 3 0v6M14 10.5V6a1.5 1.5 0 0 1 3 0v7.5a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3.2 15a1.6 1.6 0 0 1 2.5-2l2.3 2.2',
    ],
  ],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

const NS = 'http://www.w3.org/2000/svg';

/** Returns a decorative SVG icon element. */
export function icon(name: IconName, size = 20, className = 'icon'): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);

  for (const shape of ICONS[name] as Shape[]) {
    let node: SVGElement;
    if (shape[0] === 'path') {
      node = document.createElementNS(NS, 'path');
      node.setAttribute('d', shape[1]);
    } else if (shape[0] === 'circle') {
      node = document.createElementNS(NS, 'circle');
      node.setAttribute('cx', String(shape[1]));
      node.setAttribute('cy', String(shape[2]));
      node.setAttribute('r', String(shape[3]));
    } else {
      node = document.createElementNS(NS, 'rect');
      node.setAttribute('x', String(shape[1]));
      node.setAttribute('y', String(shape[2]));
      node.setAttribute('width', String(shape[3]));
      node.setAttribute('height', String(shape[4]));
      node.setAttribute('rx', String(shape[5]));
    }
    svg.append(node);
  }
  return svg;
}
