// Vite plugin that turns src/content.ts into the page's HTML at build time
// (and in the dev server). index.html holds three markers that are
// replaced here:
//   <!-- content:description -->  the meta description
//   <!-- content:nav -->          the top navigation
//   <!-- content:main -->         every section
// The result is plain static HTML: it works with JavaScript off, and no
// script ever builds HTML in the browser.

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
import { iconSvg } from './svg';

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

// A word between backticks, like `solve`, becomes inline code. Every part
// is still plain text, so it is escaped like everything else.
function richText(text: string): Child[] {
  const parts = text.split('`');
  if (parts.length % 2 === 0) throw new Error(`Unmatched backtick in: ${text}`);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.trim() === '') throw new Error(`Empty inline code in: ${text}`);
    return el('code', {}, part);
  });
}

function list(items: readonly string[], className: string): Html {
  return el('ul', { class: className }, ...items.map((item) => el('li', {}, ...richText(item))));
}

function renderNav(c: Content): Html {
  return el(
    'nav',
    { class: 'site-nav', 'aria-label': 'Sections' },
    el(
      'a',
      { class: 'site-nav__home', href: '#intro' },
      '~/',
      (c.name.split(' ')[0] ?? '').toLowerCase(),
    ),
    el(
      'ul',
      { class: 'site-nav__links' },
      ...SECTIONS.map((s) => el('li', {}, el('a', { href: `#${s.id}` }, s.label))),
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

function renderPublication(pub: Publication): Html[] {
  return [
    el('h3', { class: 'entry__title' }, pub.title),
    el('p', { class: 'meta' }, `${pub.venue} · ${pub.place} · ${pub.date}`),
    el('p', { class: 'entry__org' }, pub.role),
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

export function renderPage(html: string, c: Content = content): string {
  let out = fill(
    html,
    'description',
    el('meta', { name: 'description', content: c.summary }).value,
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
  return {
    name: 'render-content',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => renderPage(html),
    },
  };
}
