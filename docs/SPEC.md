# ASCII seasons portfolio build plan

This is the build spec for my second portfolio site. Give it to Claude Code in a GitHub Codespace and build it one phase at a time. Finish each phase, check it against its "done when" list, and commit before starting the next one. Start with Getting started below; the Security section applies to every phase.

## Getting started

Do these once, in order, before Phase 0.

1. **Lock down your accounts.** Turn on 2FA with a passkey or hardware key (not SMS) for GitHub, Cloudflare and your domain registrar. Keep the recovery codes offline.
2. **Create the repo.** At github.com/new, name it `ascii-portfolio`, make it Public, and leave the README, .gitignore and license boxes empty. Phase 0 creates those.
3. **Protect main.** In the repo's Settings → Rules → Rulesets, add a ruleset for `main` that blocks force pushes and deletion.
4. **Turn on free security scanning.** In Settings → Code security, turn on Dependabot alerts, Dependabot security updates, secret scanning and push protection. Turn on CodeQL after the Phase 0 push, once there is code to scan.
5. **Open a Codespace.** Go to Code → Codespaces → Create codespace on main. Keep forwarded ports Private.
6. **Install Claude Code.** In the Codespace terminal, run `npm install -g @anthropic-ai/claude-code`, then `claude`, and sign in.
7. **Add the spec.** Export this doc as Markdown and save it in the repo as `docs/SPEC.md`.
8. **Add CLAUDE.md.** Create `CLAUDE.md` in the repo root with the text below. Claude Code reads it automatically every session.
9. **Start Phase 0.** Run `claude`, press Shift+Tab until it says plan mode, and send: "Read CLAUDE.md and docs/SPEC.md. Plan Phase 0 only."

### CLAUDE.md

```markdown
# ASCII portfolio

Full spec: docs/SPEC.md. Read it, including the Security section, before any work.

## How we work
- One phase at a time. Never start the next phase without my go-ahead.
- Before writing code, show me the plan and wait for approval.
- At the end of a phase: check every "done when" item, run npm run lint,
  npm run build and npm audit, review the diff for bugs and security issues,
  then stop so I can commit.
- Plain-language commit messages and code comments. No em dashes.

## Security rules (never break these)
- Never use innerHTML, outerHTML, insertAdjacentHTML, document.write, eval,
  new Function, or string arguments to setTimeout or setInterval.
  Use textContent and createElement.
- No inline scripts, inline event handlers, inline <style> blocks or style=
  attributes in HTML. Everything loads from our own files so the CSP can be
  'self' only. Setting element.style from TypeScript is fine.
- No third-party scripts, fonts, CDNs, analytics or trackers.
- Treat localStorage, URL params and location.hash as untrusted.
  Check every value against a fixed allowlist before using it.
- Do not add a dependency without asking me first. Pin exact versions.
  Install with npm ci.
- Never commit secrets, tokens, .env files, or personal details that are not
  already on the live site.
- Outside links get rel="noopener noreferrer".
```

### Working loop for each phase

1. Start a fresh session (`claude`, or `/clear`), switch to plan mode, and ask it to plan Phase N.
2. Read the plan, push back on anything off, then approve.
3. Let it build. Approve each command yourself and never use `--dangerously-skip-permissions`.
4. Check the phase's "done when" list yourself in the Codespace preview.
5. Ask for a security review: "Review this phase's changes against the Security section of the spec and list any issues."
6. Commit and push: `git add -A && git commit -m "Phase N: <what it did>" && git push`.
7. Check the repo's Security tab for new Dependabot or CodeQL alerts and fix them before the next phase.

## What we are building

A one-page portfolio with a full-screen lakeside scene drawn live in ASCII characters. The scene is fixed behind the page. As the visitor scrolls, the season changes from spring to summer to autumn to winter, and my resume sections slide over the scene in dark, readable panels.

- **Look:** grey and cyan characters on near-black. No neon green anywhere.
- **Scene:** an original lakeside with a tree, a rope swing, a lake with moving ripples and hills on the far shore. Not a copy of any existing artwork.
- **Seasons:** spring (pink petals), summer (cyan sparkles, full teal leaves), autumn (rust leaves falling), winter (bare tree, white ground, frozen lake, snow).
- **Content:** intro, experience, projects, education and contact.
- **Vibe extras:** a small status line in the bottom corner, like `lakeside.ascii  season autumn  leaves 132  swing +3.5°`.

## Rules for the build

- Build from scratch. Do not copy code from other portfolio repos.
- Keep it a static site. No backend, no database, no login.
- No third-party scripts or trackers. Self-host the fonts.
- No loading screen. The text content must show right away; the scene fades in when ready.
- All resume text is real HTML, so it works for screen readers, search engines and people with JavaScript off. The ASCII canvas is decoration only.
- Review each phase for bugs and security issues before committing.
- Write commit messages and code comments in plain language.

## Security

The site is static, so there is no server code, form or database to attack. The realistic threats are account takeover, a poisoned npm package, XSS from our own code and DNS mistakes. Each one has a control below.

| Threat | Control | When |
| --- | --- | --- |
| Account takeover (GitHub, Cloudflare, registrar) | Passkey or hardware-key 2FA, recovery codes offline, registrar lock, DNSSEC | Before Phase 0; domain parts in Phase 7 |
| Force push or deleted main branch | Ruleset on main blocking force pushes and deletion | Before Phase 0 |
| Poisoned or vulnerable npm package | Few dependencies (Three.js at runtime; Vite, TypeScript, ESLint, Prettier for building), exact versions, committed lockfile, npm ci, npm audit every phase, Dependabot | Phase 0 onward |
| Leaked secret | The site needs no secrets: Cloudflare Pages builds it through its Git integration, so no API tokens live in the repo; secret scanning with push protection; .gitignore covers .env files | Phase 0 onward |
| XSS from our own code | No HTML-string APIs, ESLint rules that ban them, textContent only, allowlist checks on localStorage values | Every phase |
| Injected or third-party script | CSP allows only our own files, no inline scripts, every asset self-hosted | Phase 7 |
| Clickjacking | frame-ancestors 'none' and X-Frame-Options DENY | Phase 7 |
| Subdomain takeover | Delete a DNS record the same day its Pages project is removed; check for dangling CNAMEs | Phase 7 and after |
| Exposed Codespace preview | Keep forwarded ports Private | Always |

### Headers

These go in `public/_headers`, which Cloudflare Pages applies to every response.

```
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
```

Targets: A+ on securityheaders.com and Mozilla Observatory, and zero CSP errors in the browser console.

### Extras

- `SECURITY.md` in the repo: how to report a problem and the list of controls above. It doubles as proof of the work for anyone reviewing the portfolio.
- `public/.well-known/security.txt` with a contact address and an expiry date.
- No contact form. Email and GitHub links only.

## Tech stack

- **Build tool:** Vite with plain TypeScript. No React; the page is simple and speed matters more.
- **3D:** Three.js from npm, version pinned exactly.
- **Fonts:** JetBrains Mono for the ASCII and headings, IBM Plex Sans for body text, both self-hosted as woff2.
- **Content:** one file, `src/content.ts`, holding every section's text, so I can edit my resume without touching layout code.
- **Hosting:** Cloudflare Pages, deployed from the GitHub repo.
- **Dev environment:** GitHub Codespaces with a `.devcontainer` (Node LTS).

## Colors

| Name | Value | Use |
| --- | --- | --- |
| Background | #0b0c0e | page and canvas |
| Grey low | rgb(60, 64, 70) | dim characters |
| Grey high | rgb(222, 226, 230) | bright characters, body text |
| Cyan | rgb(120, 210, 230) | water, links, summer leaves |
| Spring accent | rgb(236, 170, 192) | petals and blossoms |
| Autumn accent | rgb(214, 120, 70) | falling leaves |
| Winter accent | rgb(236, 242, 248) | snow |

Each season adds only its one accent on top of grey and cyan. The current season's accent also tints the panel path labels and the status line.

## How the ASCII effect works

Think of it like looking at the 3D scene through a screen door made of letters.

1. Render the Three.js scene to a small hidden image, about 2 pixels per character cell.
2. Read those pixels back.
3. For each character cell, average its pixels to get brightness and color.
4. Pick a character by brightness from the ramp `  .:-=+*#%@ ` (darker means a lighter character).
5. Pick the color: low-saturation pixels map to the grey ramp, cool pixels map to cyan, warm pixels map to the current season accent.
6. Draw the characters onto a full-screen 2D canvas.

Performance rules:

- Group characters by color (round colors into about 16 buckets) and draw each bucket in one pass, so the canvas changes color 16 times a frame instead of thousands.
- Cap the frame rate at 25 fps on desktop and 12 fps on phones.
- Pause everything when the tab is hidden.
- Use bigger characters on phones (about 9px) so there are fewer cells to draw.

## Phases

### Phase 0: project setup

- Create the Vite + TypeScript project with TypeScript strict mode on.
- Add the `.devcontainer` (Node LTS, with Claude Code installed in `postCreateCommand` so it survives rebuilds).
- Add Prettier and ESLint. Include rules that ban `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, implied eval and `new Function`.
- Add `.gitignore` covering `node_modules`, `dist` and `.env*`.
- Add `.npmrc` with `save-exact=true` and commit `package-lock.json`.
- Add a README with how to run it locally, a `SECURITY.md` stub, and an all-rights-reserved LICENSE (to confirm, see open questions).

Done when: `npm run dev` shows a blank dark page in the Codespace preview; `npm run lint`, `npm run build` and `npm audit` all pass with zero issues; the code is pushed and CodeQL is turned on.

### Phase 1: ASCII engine

- Build `src/ascii/renderer.ts` that takes any Three.js scene and camera and draws it as ASCII onto a canvas.
- Settings: character size, sample size, character ramp, palette, frame rate cap.
- Handle window resize and high-DPI screens.
- Test with a spinning cube.

Done when: a spinning cube shows as grey and cyan ASCII at a smooth frame rate, and resizing the window does not stretch or blur it.

### Phase 2: lakeside scene

- Build `src/scene/lakeside.ts` with simple low-poly shapes: far hills, lake, near ground, tree trunk and branches, a leafy canopy made of a few rough spheres, and a rope swing hanging from a branch.
- The swing rocks gently back and forth.
- Lake ripples drift and flicker.
- The camera sways slightly so the scene feels alive.

Done when: the scene is clearly a tree, a swing and a lake when drawn in ASCII, on both a laptop and a phone screen.

### Phase 3: seasons

- Put every season's settings in one table in `src/scene/seasons.ts`: canopy color and size, ground color, lake color, particle type, particle color and accent color.
- Turn scroll position into a season value from 0 (spring) to 3 (winter), and blend smoothly between neighbors.
- Particles: spring petals drift down slowly, summer sparkles float and twinkle, autumn leaves fall faster and swirl, winter snow falls straight and slow.
- Winter: the canopy shrinks away to bare branches, the ground turns white and the lake turns pale.

Done when: scrolling slowly from top to bottom shows all four seasons with no sudden jumps, and scrolling back up reverses it.

### Phase 3.5: animal mode and click ripple

Two extras that make the backdrop feel alive. Both work on the character grid itself (columns and rows), drawn on top of the scene's characters, so they never touch the 3D scene.

**Mode switch**

- A small switch in the status line: `Seasons` / `Animals`. Seasons is the default.
- Remember the visitor's choice in localStorage (wrapped in try/catch). Only accept the exact values seasons or animals; anything else falls back to seasons.
- In animal mode the seasonal particles turn off and the animals wander over the scene. (Assumption to confirm: the lakeside scene stays visible behind them.)

**Animal mode**

- No picker. Exactly three animals take turns in a fixed order: butterfly, then crab, then frog, then back to butterfly. Each turn lasts one minute.
- When the turn changes, the current animals leave the screen and the next ones wander in, so it never just pops.
- Each animal is a small group of tiny multi-character ASCII sprites with two animation frames, in the grey and cyan palette.
  - Butterflies flutter and drift anywhere on screen.
  - Crabs scuttle sideways along the lower part of the screen.
  - Frogs sit, then hop in short arcs.
- Clicking on or near an animal makes it dodge away from the click, then drift back to wandering after a couple of seconds.
- Up to about 10 animals on desktop, capped at 4 on phones.
- Code lives in `src/fx/animals.ts`, with each animal's sprite frames and movement style in one small config table.

**Click ripple (seasons mode)**

- Clicking the backdrop sends a ring out from the click point, like a drop in a pond.
- Characters the ring passes over brighten and step up the character ramp, then fade back over about a second.
- The ring takes the current season's accent color.
- At most 3 ripples at once on desktop, 2 on phones.
- Code lives in `src/fx/ripple.ts`.

**Both**

- Ignore clicks on links, buttons and content panels, so reading and navigating never triggers effects.
- With reduced motion on: animals stay still and ripples are off.

Done when: the animals rotate every minute in the right order, dodge clicks and come back; ripples spread smoothly from the click point; and a mid-range phone stays smooth in both modes.

### Phase 4: content layout

- Sections, each at least one screen tall:
  1. **Intro (spring):** my name and one line about me over the bright, full scene.
  2. **Experience (summer):** CCSO red team, IA role, IST 564 course reviewer.
  3. **Projects (autumn):** BinExplain first, then SpecterGrid and RAGnark.
  4. **Education and contact (winter):** Penn State MS, University of Mumbai B.Tech, GitHub link.
- Each section sits in a dark panel (about 82% opacity) with a terminal-style label like `~/projects`. Panels alternate left and right on desktop.
- The scene dims to about 45% brightness once the visitor scrolls past the intro, so text stays easy to read.
- Add the status line in the bottom-left corner.
- Top navigation with links to each section.

Done when: every panel passes a WCAG AA contrast check and the content reads fine with the canvas removed.

### Phase 5: phones, accessibility, fallbacks

- Phones: bigger characters, 12 fps, fewer particles.
- `prefers-reduced-motion`: draw one still frame per season and change it on scroll, with no animation.
- No WebGL or JavaScript: show a plain dark background and all content as normal.
- Keyboard: every link reachable with Tab, with a visible focus ring.

Done when: the site works on a mid-range Android phone without heating up or stuttering, and works with reduced motion turned on.

### Phase 6: polish and SEO

- Page title, description and Open Graph image (a still frame of the autumn scene).
- Favicon in ASCII style.
- Lighthouse scores of 90 or more for performance, accessibility, best practices and SEO.

Done when: the Lighthouse targets are met on mobile.

### Phase 7: deploy and security

- Connect the repo to Cloudflare Pages through its Git integration, so no API tokens are stored in the repo or in GitHub Actions.
- Add `public/_headers` with the header set from the Security section.
- Add `public/.well-known/security.txt` and fill in `SECURITY.md`.
- Connect the custom domain once chosen. Turn on the registrar lock and DNSSEC, and confirm no DNS record points at anything that no longer exists.
- Run a final review of the whole codebase for bugs and security issues.

Done when: the live site loads over HTTPS on the custom domain, securityheaders.com and Mozilla Observatory both give it an A+, and the browser console shows no CSP errors.

## Open questions

- **Domain:** the other portfolio uses vaibhavikathepuri.tech. Which domain does this one get?
- **Resume text:** paste the latest resume into `src/content.ts` before Phase 4, so the content is current.
- **License:** same all-rights-reserved setup as the other portfolio?
- **Repo name:** for example `ascii-portfolio` under github.com/Vaibhavi28.

## Reference

The live prototype of this look is the "ASCII seasons portfolio sample" page I made with Claude. Its approach (render to a small target, read pixels, map to characters and palette) is the starting point for Phase 1, but the build should be clean, modular code, not a copy of that single file.
