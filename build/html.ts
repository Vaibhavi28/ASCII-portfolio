// A tiny HTML builder used only at build time, by render-content.ts.
//
// Plain strings are always escaped. Only values made by el() are
// trusted as HTML, so text from content.ts can never become markup.
// It also enforces the CLAUDE.md rules for the generated page: no style
// attributes, no event handlers, safe links only, and outside links get
// rel="noopener noreferrer". Any break stops the build with an error.

export class Html {
  constructor(readonly value: string) {}
}

export type Child = string | Html | null | undefined | false | readonly Child[];
type Attrs = Readonly<Record<string, string | undefined>>;

const NAME = /^[a-z][a-z0-9-]*$/;
// Attribute names may use capitals for SVG (viewBox).
const ATTR_NAME = /^[a-zA-Z][a-zA-Z0-9-]*$/;
const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

// Links allowed in the page: https, mailto, anchors to our own sections,
// and our own image files at the site root (the icons in the head).
const SAFE_HREF = [
  /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[A-Za-z0-9._~%/-]*)?$/,
  /^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
  /^#[a-z][a-z0-9-]*$/,
  /^\/[a-z0-9-]+\.(svg|png)$/,
];

export function checkHref(href: string): string {
  if (!SAFE_HREF.some((pattern) => pattern.test(href))) {
    throw new Error(`Unsafe or unexpected link in content: ${JSON.stringify(href)}`);
  }
  return href;
}

// Tags with no closing tag.
const VOID = new Set(['br', 'hr', 'img', 'meta', 'link']);

function renderChildren(children: readonly Child[]): string {
  let out = '';
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Html) out += child.value;
    else if (typeof child === 'string') out += escapeHtml(child);
    else out += renderChildren(child);
  }
  return out;
}

export function el(tag: string, attrs: Attrs, ...children: Child[]): Html {
  if (!NAME.test(tag) || tag === 'script' || tag === 'style') {
    throw new Error(`Tag not allowed: ${tag}`);
  }
  const all: Record<string, string | undefined> = { ...attrs };
  if (tag === 'a') {
    const href = checkHref(all.href ?? '');
    if (href.startsWith('https://')) all.rel = 'noopener noreferrer';
  }
  let open = `<${tag}`;
  for (const [name, value] of Object.entries(all)) {
    if (value === undefined) continue;
    const lower = name.toLowerCase();
    if (!ATTR_NAME.test(name) || lower === 'style' || lower.startsWith('on')) {
      throw new Error(`Attribute not allowed: ${name}`);
    }
    if (lower === 'href' || lower === 'src') checkHref(value);
    open += value === '' ? ` ${name}` : ` ${name}="${escapeHtml(value)}"`;
  }
  open += '>';
  if (VOID.has(tag)) {
    if (children.length > 0) throw new Error(`<${tag}> cannot have children`);
    return new Html(open);
  }
  return new Html(`${open}${renderChildren(children)}</${tag}>`);
}
