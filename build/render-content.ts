// Vite plugin that turns src/content.ts into the page's HTML at build time
// (and in the dev server). index.html holds three markers that are
// replaced here:
//   <!-- content:head -->         title, description, canonical link, Open
//                                 Graph and Twitter tags, icons
//   <!-- content:nav -->          the top navigation
//   <!-- content:main -->         every section
// The result is plain static HTML: it works with JavaScript off, and no
// script ever builds HTML in the browser. The build also writes robots.txt
// and sitemap.xml. Every absolute URL comes from SITE_URL (build/site.ts).

import type { Plugin } from 'vite';
import {
  content,
  type Content,
  type ContactLink,
  type Job,
  type Project,
  type Publication,
} from '../src/content';
import { el, type Child, type Html } from './html';
import { siteUrl } from './site';
import { iconSvg } from './svg';

// The link preview image, made by npm run images (tools/images/).
export const OG_IMAGE = { path: '/og-image.png', width: 1200, height: 630 } as const;

// Section order, ids and terminal-style labels. The nav is built from this
// same list, so the two always match.
const SECTIONS = [
  { id: 'projects', label: 'projects', title: 'Projects' },
  { id: 'publication', label: 'publication', title: 'Publication' },
  { id: 'experience', label: 'experience', title: 'Experience' },
  { id: 'skills', label: 'skills', title: 'Skills' },
  { id: 'education', label: 'education', title: 'Education and certifications' },
  { id: 'contact', label: 'contact', title: 'Contact' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

// "~/projects" as the visible label; screen readers hear the plain title.
function sectionHeading(id: SectionId): Html {
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) throw new Error(`Unknown section ${id}`);
  return el(
    'h2',
    { class: 'panel__label', id: `${id}-title` },
    el('span', { 'aria-hidden': 'true' }, `~/${section.label}`),
    el('span', { class: 'visually-hidden' }, section.title),
  );
}

function section(id: SectionId, ...children: Child[]): Html {
  return el(
    'section',
    { id, class: 'section', 'aria-labelledby': `${id}-title` },
    el('div', { class: 'panel' }, sectionHeading(id), ...children),
  );
}

// Two markers are allowed in bullets and in the publication's venue and
// role lines, and nowhere else:
//   **text**  a highlight, shown as <strong> (at most two per line)
//   `text`    inline code, like `solve`
// The inside of a marker is plain text, escaped like everything else. No
// nesting: an unmatched, empty or nested marker stops the build.
const MAX_HIGHLIGHTS = 2;
const MARKERS = /\*\*([^*`]*)\*\*|`([^`*]*)`/g;
const LEFTOVER_MARKER = /\*\*|`/;

function richText(text: string): Child[] {
  const out: Child[] = [];
  let last = 0;
  let highlights = 0;
  for (const m of text.matchAll(MARKERS)) {
    out.push(text.slice(last, m.index));
    const [whole, strong, code] = m;
    const inner = strong ?? code ?? '';
    if (inner.trim() === '') throw new Error(`Empty marker in: ${text}`);
    if (strong !== undefined) {
      highlights++;
      out.push(el('strong', {}, inner));
    } else {
      out.push(el('code', {}, inner));
    }
    last = m.index + whole.length;
  }
  out.push(text.slice(last));
  if (out.some((part) => typeof part === 'string' && LEFTOVER_MARKER.test(part))) {
    throw new Error(`Unmatched or nested marker in: ${text}`);
  }
  if (highlights > MAX_HIGHLIGHTS) {
    throw new Error(`More than ${MAX_HIGHLIGHTS} highlights in: ${text}`);
  }
  return out;
}

// Fields that may use markers. Any other text containing ** or a backtick
// stops the build, so a marker can never show up on the page as is.
const RICH_FIELDS = [
  /^projects\.\d+\.points\.\d+$/,
  /^experience\.\d+\.points\.\d+$/,
  /^publication\.(venue|role)$/,
];

function checkMarkers(value: unknown, path: string): void {
  if (typeof value === 'string') {
    if (LEFTOVER_MARKER.test(value) && !RICH_FIELDS.some((field) => field.test(path))) {
      throw new Error(`Markers are not allowed in ${path}: ${value}`);
    }
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => checkMarkers(item, `${path}.${i}`));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      checkMarkers(item, path ? `${path}.${key}` : key);
    }
  }
}

function list(items: readonly string[], className: string): Html {
  return el('ul', { class: className }, ...items.map((item) => el('li', {}, ...richText(item))));
}

function sectionLinks(className: string): Html {
  return el(
    'ul',
    { class: className },
    ...SECTIONS.map((s) => el('li', {}, el('a', { href: `#${s.id}` }, s.label))),
  );
}

// Desktop: the home link and a row of section links. Phones (below 900px,
// see style.css) get a <details> dropdown instead, which opens and closes
// with no JavaScript. src/nav-menu.ts only adds extras: Escape, closing
// after a pick, and closing on a tap outside.
function renderNav(c: Content): Html {
  const home = `~/${(c.name.split(' ')[0] ?? '').toLowerCase()}`;
  return el(
    'nav',
    { class: 'site-nav', 'aria-label': 'Sections' },
    el('a', { class: 'site-nav__home', href: '#intro' }, home),
    sectionLinks('site-nav__links'),
    el(
      'details',
      { class: 'site-menu' },
      el(
        'summary',
        { class: 'site-menu__toggle' },
        el('span', { class: 'site-menu__home', 'aria-hidden': 'true' }, home),
        el('span', { class: 'site-menu__label' }, 'menu'),
      ),
      sectionLinks('site-menu__links'),
    ),
  );
}

function renderIntro(c: Content): Html {
  return el(
    'section',
    { id: 'intro', class: 'section section--intro', 'aria-labelledby': 'intro-title' },
    el(
      'div',
      { class: 'panel panel--intro' },
      el('p', { class: 'panel__label', 'aria-hidden': 'true' }, '~/whoami'),
      el('h1', { id: 'intro-title', class: 'intro__name' }, c.name),
      el('p', { class: 'intro__title' }, c.title),
      el('p', { class: 'meta' }, c.location),
      el('h2', { class: 'subheading' }, 'About me'),
      ...c.about.map((paragraph) => el('p', {}, paragraph)),
    ),
  );
}

function renderProject(p: Project): Html {
  // The published line may only point at a section on this page.
  if (p.published && !p.published.href.startsWith('#')) {
    throw new Error(`${p.name}: the published line must link to a section, like #publication`);
  }
  return el(
    'article',
    { class: 'entry' },
    el(
      'h3',
      { class: 'entry__title' },
      p.name,
      p.note ? el('span', { class: 'entry__note' }, ` (${p.note})`) : null,
    ),
    el(
      'p',
      { class: 'meta' },
      p.link ? [el('a', { href: p.link.href }, p.link.label), ', '] : null,
      p.dates,
    ),
    el('p', { class: 'stack' }, p.stack.join(' · ')),
    p.repo ? el('p', { class: 'entry__links' }, renderRepoLink(p.repo)) : null,
    list(p.points, 'points'),
    p.published
      ? el(
          'p',
          { class: 'entry__published' },
          el('a', { href: p.published.href }, p.published.label),
        )
      : null,
  );
}

// Repo links may only point at my own GitHub repositories.
const REPO = /^https:\/\/github\.com\/Vaibhavi28\/([A-Za-z0-9._-]+)$/;

function renderRepoLink(repo: string): Html {
  const name = REPO.exec(repo)?.[1];
  if (!name || name === '.' || name === '..') {
    throw new Error(`Repo links must be https://github.com/Vaibhavi28/<name>: ${repo}`);
  }
  return el(
    'a',
    {
      class: 'repo-link',
      href: repo,
      'aria-label': `Source code on GitHub: github.com/Vaibhavi28/${name}`,
    },
    iconSvg('github', 16),
    el('span', {}, 'Source'),
  );
}

function renderPublication(pub: Publication): Html[] {
  return [
    el('h3', { class: 'entry__title' }, pub.title),
    el('p', { class: 'meta' }, ...richText(pub.venue), ` · ${pub.place} · ${pub.date}`),
    el('p', { class: 'entry__org' }, ...richText(pub.role)),
    el('p', { class: 'publication__citation' }, pub.citation),
    pub.note ? el('p', { class: 'meta publication__note' }, pub.note) : null,
    pub.link ? el('p', {}, el('a', { href: pub.link.href }, pub.link.label)) : null,
  ].filter((part): part is Html => part !== null);
}

// GitHub and LinkedIn keep their official white marks (their brand rules
// allow no other colours here); our own envelope and globe follow the theme.
const BRAND_ICONS = new Set(['github', 'linkedin']);

function renderContactLink(link: ContactLink): Html {
  if (!link.name.startsWith(link.label)) {
    throw new Error(`Contact link ${link.label}: its name must start with its visible label`);
  }
  const brand = BRAND_ICONS.has(link.icon);
  return el(
    'li',
    {},
    el(
      'a',
      {
        class: brand ? 'contact-icon contact-icon--brand' : 'contact-icon',
        href: link.href,
        'aria-label': link.name,
      },
      iconSvg(link.icon),
      el('span', { class: 'contact-icon__label' }, link.label),
    ),
  );
}

function renderJob(j: Job): Html {
  return el(
    'article',
    { class: 'entry' },
    el('h3', { class: 'entry__title' }, j.role),
    el('p', { class: 'entry__org' }, j.org),
    el('p', { class: 'meta' }, `${j.place} · ${j.dates}`),
    list(j.points, 'points'),
  );
}

function renderMain(c: Content): Html[] {
  return [
    renderIntro(c),
    section('projects', ...c.projects.map(renderProject)),
    section('publication', ...renderPublication(c.publication)),
    section('experience', ...c.experience.map(renderJob)),
    section(
      'skills',
      el(
        'dl',
        { class: 'skills' },
        ...c.skills.map((s) => [el('dt', {}, s.group), el('dd', {}, s.items)]),
      ),
    ),
    section(
      'education',
      ...c.education.map((s) =>
        el(
          'article',
          { class: 'entry' },
          el('h3', { class: 'entry__title' }, s.name),
          el('p', { class: 'entry__org' }, `${s.degree}, ${s.grade}`),
          el('p', { class: 'meta' }, `${s.place} · ${s.dates}`),
        ),
      ),
      el('h3', { class: 'subheading' }, 'Certifications'),
      el(
        'ul',
        { class: 'points' },
        ...c.certifications.map((cert) =>
          el('li', {}, cert.name, el('span', { class: 'meta-inline' }, `, ${cert.issuer}`)),
        ),
      ),
    ),
    section(
      'contact',
      el('ul', { class: 'contact-icons' }, ...c.contact.links.map(renderContactLink)),
      el('p', { class: 'contact__email' }, c.contact.email),
      el('p', { class: 'meta' }, c.location),
    ),
  ];
}

// Replaces one marker, and stops the build if it is missing or repeated.
function fill(html: string, marker: string, value: string): string {
  const tag = `<!-- content:${marker} -->`;
  const first = html.indexOf(tag);
  if (first < 0 || html.indexOf(tag, first + 1) >= 0) {
    throw new Error(`index.html must contain ${tag} exactly once`);
  }
  return html.slice(0, first) + value + html.slice(first + tag.length);
}

function ogImageAlt(c: Content): string {
  return `A night campsite in winter drawn in coloured block characters, with the name ${c.name} and the title ${c.title.split(' | ').join(', ')}.`;
}

function renderHead(c: Content, url: string): Html[] {
  const page = `${url}/`;
  const image = `${url}${OG_IMAGE.path}`;
  const alt = ogImageAlt(c);
  const meta = (key: 'name' | 'property', name: string, value: string): Html =>
    el('meta', { [key]: name, content: value });
  return [
    el('title', {}, c.pageTitle),
    meta('name', 'description', c.summary),
    el('link', { rel: 'canonical', href: page }),
    meta('name', 'theme-color', '#0b0c0e'),
    el('link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }),
    el('link', { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' }),
    el('link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', c.name),
    meta('property', 'og:url', page),
    meta('property', 'og:title', c.pageTitle),
    meta('property', 'og:description', c.summary),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', String(OG_IMAGE.width)),
    meta('property', 'og:image:height', String(OG_IMAGE.height)),
    meta('property', 'og:image:alt', alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', c.pageTitle),
    meta('name', 'twitter:description', c.summary),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', alt),
  ];
}

export function robotsTxt(url: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`;
}

// SITE_URL is checked against a strict pattern, so it needs no XML escaping.
export function sitemapXml(url: string): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${url}/</loc></url>`,
    '</urlset>',
    '',
  ].join('\n');
}

export function renderPage(html: string, c: Content = content, url = siteUrl(false)): string {
  checkMarkers(c, '');
  let out = fill(
    html,
    'head',
    renderHead(c, url)
      .map((part) => part.value)
      .join('\n    '),
  );
  out = fill(out, 'nav', renderNav(c).value);
  out = fill(
    out,
    'main',
    renderMain(c)
      .map((part) => part.value)
      .join('\n'),
  );
  return out;
}

export function renderContent(): Plugin {
  // A real domain is required only for the production build (vite build in
  // production mode). npm run build:local and the dev server allow the
  // placeholder.
  let url = siteUrl(false);
  let building = false;
  return {
    name: 'render-content',
    configResolved(config) {
      building = config.command === 'build';
      url = siteUrl(building && config.mode === 'production');
    },
    transformIndexHtml: {
      order: 'pre',
      // Only the site's page. Tool pages (tools/images/) are left alone.
      handler: (html, ctx) => (ctx.path === '/index.html' ? renderPage(html, content, url) : html),
    },
    generateBundle() {
      if (!building) return;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(url) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(url) });
    },
  };
}
