// Reads an icon from src/icons at build time and rebuilds it through el(),
// keeping only plain shapes. The file is never pasted into the page as is.
//
// Allowed: an <svg> root with a viewBox, and inside it g, path, circle,
// rect, ellipse, line, polyline and polygon, with geometry and stroke
// attributes only. fill and stroke may only be none or currentColor, so CSS
// sets the colour. Anything else stops the build: script, style,
// foreignObject, image, use, text, href and xlink:href, event handlers,
// style/class/id attributes, url(...), entities, CDATA and doctypes.

import { readFileSync } from 'node:fs';
import { el, type Html } from './html';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SHAPES = new Set(['g', 'path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon']);

// Numbers, commas, spaces and path commands only.
const GEOMETRY = /^[0-9eE.,\s+-]*$/;
const PATH_DATA = /^[0-9eE.,\s+\-MmLlHhVvCcSsQqTtAaZz]*$/;
const ATTRS: Readonly<Record<string, RegExp>> = {
  d: PATH_DATA,
  points: GEOMETRY,
  cx: GEOMETRY,
  cy: GEOMETRY,
  r: GEOMETRY,
  rx: GEOMETRY,
  ry: GEOMETRY,
  x: GEOMETRY,
  y: GEOMETRY,
  x1: GEOMETRY,
  y1: GEOMETRY,
  x2: GEOMETRY,
  y2: GEOMETRY,
  width: GEOMETRY,
  height: GEOMETRY,
  'stroke-width': GEOMETRY,
  fill: /^(none|currentColor)$/,
  stroke: /^(none|currentColor)$/,
  'fill-rule': /^(nonzero|evenodd)$/,
  'clip-rule': /^(nonzero|evenodd)$/,
  'stroke-linecap': /^(butt|round|square)$/,
  'stroke-linejoin': /^(miter|round|bevel)$/,
};

interface Node {
  tag: string;
  attrs: Record<string, string>;
  children: Node[];
}

function fail(name: string, why: string): never {
  throw new Error(`Icon ${name}: ${why}`);
}

// Parses the small, strict subset of SVG allowed above.
export function parseIcon(source: string, name: string): Node {
  const text = source
    .replace(/^\uFEFF?\s*<\?xml[^>]*\?>/, '')
    .replace(/<!--(?:(?!--)[\s\S])*-->/g, '');
  if (/<!|&|<\?/.test(text))
    fail(name, 'doctypes, CDATA, entities and processing instructions are not allowed');

  const tag = /<(\/?)([A-Za-z][\w:-]*)((?:\s+[^\s=>/]+="[^"<>]*")*)\s*(\/?)>/y;
  const attr = /\s+([^\s=>/]+)="([^"<>]*)"/g;
  const stack: Node[] = [];
  let root: Node | null = null;
  let at = 0;
  while (at < text.length) {
    const gap = /\s*/y;
    gap.lastIndex = at;
    gap.exec(text);
    at = gap.lastIndex;
    if (at >= text.length) break;
    tag.lastIndex = at;
    const m = tag.exec(text);
    if (!m) fail(name, `unexpected content near ${JSON.stringify(text.slice(at, at + 30))}`);
    at = tag.lastIndex;
    const [, closing, tagName = '', attrText = '', selfClosing] = m;

    if (closing) {
      const open = stack.pop();
      if (!open || open.tag !== tagName || attrText) fail(name, `mismatched </${tagName}>`);
      continue;
    }
    const isRoot = stack.length === 0;
    if (isRoot ? tagName !== 'svg' || root : !SHAPES.has(tagName)) {
      fail(name, `element <${tagName}> is not allowed here`);
    }
    const node: Node = { tag: tagName, attrs: {}, children: [] };
    for (const [, key = '', value = ''] of attrText.matchAll(attr)) {
      if (isRoot) {
        if (key === 'xmlns' && value === SVG_NS) continue;
        if (key === 'viewBox' && GEOMETRY.test(value)) {
          node.attrs.viewBox = value;
          continue;
        }
        fail(name, `attribute ${key} is not allowed on <svg>`);
      }
      const rule = ATTRS[key];
      if (!rule || !rule.test(value)) fail(name, `attribute ${key}="${value}" is not allowed`);
      node.attrs[key] = value;
    }
    if (isRoot) {
      if (!node.attrs.viewBox) fail(name, '<svg> needs a viewBox');
      root = node;
    } else {
      stack[stack.length - 1]?.children.push(node);
    }
    if (!selfClosing) stack.push(node);
    else if (isRoot) fail(name, 'empty <svg>');
  }
  if (!root || stack.length > 0) fail(name, 'not a complete <svg> element');
  return root;
}

function build(node: Node): Html {
  return el(node.tag, node.attrs, ...node.children.map(build));
}

// The icon as inline SVG, hidden from screen readers (the link carries the
// name). The size attributes keep it small even if the CSS fails to load.
export function iconSvg(name: string, size = 28): Html {
  if (!/^[a-z]+$/.test(name)) fail(name, 'bad icon name');
  const source = readFileSync(new URL(`../src/icons/${name}.svg`, import.meta.url), 'utf8');
  const root = parseIcon(source, name);
  return el(
    'svg',
    {
      xmlns: SVG_NS,
      viewBox: root.attrs.viewBox,
      width: String(size),
      height: String(size),
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...root.children.map(build),
  );
}
