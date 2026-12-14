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

A one-page portfolio with a full-screen night campsite drawn live in coloured block characters: a tent, a crackling bonfire, mountains, pines and a night sky. The scene is fixed behind the page. It opens on the visitor's current season (by their own date), holds each season for about a minute, then blends slowly into the next, looping through four night seasons (spring, summer, autumn, winter). My resume sections scroll over it in dark, readable panels; scrolling does not change the season.

- **Look:** chunky block characters (`█ ▓ ▒ ▀ ▄ ▌ ▐`) on a grid designed at 120 by 44 cells that grows to fill the screen, with a small colour ramp for each part of the scene. Dark and realistic for night time, not bright or saturated. No neon green anywhere.
- **Scene:** an original night campsite. A tent on the right, a bonfire in the middle that lights up the grass and tent, mountains and a pine treeline behind, and a starry sky. Not a copy of any existing artwork.
- **Wind:** one shared wind value that gusts slowly. It bends the flames, carries embers, smoke and particles, sways the grass and pines, and flutters the tent flap. Its overall speed is one constant, `WIND_SPEED`, in `src/scene/seasons.ts`. Next to it are speed limits for flying things (petals, leaves, snow, embers), so they stay calm and easy to follow in every season: at most about 2.5 cells per second sideways and 2.5 rows per second falling, and the windiest season's at most 1.5 times any other's.
- **Content:** intro with About Me, projects, my SIGCITE '26 publication, experience, skills, education and certifications, and contact.

| Season | Sky | Ground and trees | Moving details |
| --- | --- | --- | --- |
| Spring | Pink and violet aurora, crescent moon | Green meadow, blossom tree left of the fire | Petals on the wind, a few fireflies |
| Summer | Milky Way as the centrepiece: bright core, dense cluster of small stars, dark dust lane, soft glowing edges; a shooting star every few seconds; no aurora | Tall dark green grass, full pines | Many gold fireflies, a gentle fire |
| Autumn | Small pale gold moon with surface detail and a soft glow, thin wispy clouds with silver moonlit edges drifting slowly across the moon, no aurora | Dark rust trees lit on the side facing the fire, dry brown ground, thin low fog | A few small dark leaves that glow only near the fire, the fire leaning furthest of all seasons in the wind |
| Winter | Strongest teal aurora, dense stars | Dark blue-grey snow with drifts, a thin snow line on the mountain ridges, subtle snow on the pines and tent edges | Snowfall with depth: far flakes dim and slow, near flakes bigger and faster |

The tent, the fire and the layout are identical in every season, so the change from one season to the next is smooth.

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
| Poisoned or vulnerable npm package | Few dependencies (no runtime packages; Vite, TypeScript, ESLint, Prettier for building, Playwright for browser checks only), exact versions, committed lockfile, npm ci, npm audit every phase, Dependabot | Phase 0 onward |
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
- **Rendering:** a plain 2D canvas drawing a character grid. No Three.js or any 3D library. The Three.js engine from the first Phase 1 is removed.
- **Fonts:** JetBrains Mono for the nav, labels and headings, IBM Plex Sans for body text, both self-hosted as woff2 in `public/fonts/` with their OFL licences. Plex uses IBM's own Latin-1 files; JetBrains Mono is trimmed to Latin characters (about 30 KB per weight). Weights: Plex 400 and 600, JetBrains Mono 400 and 700.
- **Content:** one file, `src/content.ts`, holding every section's text, so I can edit my resume without touching layout code. A small Vite plugin (`build/render-content.ts`) turns it into static HTML at build time, escaping all text and allowing only `https:`, `mailto:` and in-page links. In bullets and the publication's venue and role lines, `**text**` marks a highlight (at most two per line, used sparingly) and `` `text` `` marks inline code; markers anywhere else, or unmatched, empty or nested ones, stop the build.
- **Hosting:** Cloudflare Pages, deployed from the GitHub repo.
- **Dev environment:** GitHub Codespaces with a `.devcontainer` (Node LTS).
- **Browser checks:** Playwright (`@playwright/test`, dev only, Chromium only) in `e2e/`, run with `npm run test:e2e`. The browser is a manual one-time download (`npm run test:e2e:install`), never part of install or the devcontainer setup.

## Colors

The interface (text, panels, links) stays grey and cyan, with one accent per season. The scene has its own colour ramps, kept in `src/scene/seasons.ts`, with the approved values taken from the reference files.

| Name | Value | Use |
| --- | --- | --- |
| Page background | #0b0c0e | page behind the panels |
| Night sky | #03050b | canvas background |
| Grey low | rgb(60, 64, 70) | borders and dividers (too dark for text) |
| Grey mid | rgb(160, 166, 172) | dates and secondary text |
| Grey high | rgb(222, 226, 230) | body text |
| Cyan | rgb(120, 210, 230) | links |
| Highlight pink | rgb(255, 130, 180) | highlighted phrases in the content, the same in every season (never the accent) |
| Spring accent | rgb(236, 170, 192) | panel labels in spring |
| Summer accent | rgb(255, 226, 122) | panel labels in summer |
| Autumn accent | rgb(229, 140, 88) | panel labels in autumn |
| Winter accent | rgb(236, 242, 248) | panel labels in winter |

The current season's accent tints the panel path labels and the contact icons on hover and focus. The scene always shows at full brightness (no dimming), so every text colour, including every step of every accent blend, must reach WCAG AA (4.5:1), and icons 3:1, on an 82% panel over the brightest colour the scene can show. This includes highlight pink. Highlight pink must also stay clearly different from the spring accent, so highlights never look like section labels. The autumn accent was lightened from rgb(214, 120, 70) in Phase 4 to pass this.

## How the scene engine works

Think of it as a mosaic: the screen is a grid of tiles, and every frame the code decides each tile's character and colour.

1. The scene is designed on 120 columns by 44 rows (the reference files). Each cell holds a character, a foreground colour and a background colour. Layers draw in these scene coordinates, and the grid's origin maps them to screen cells.
2. Each frame, the scene layers paint into the grid from back to front: sky, aurora or moon, mountains, trees, ground, tent, firelight, fire, embers, smoke, then weather particles.
3. Each layer picks colours from small colour ramps (3 to 6 hex colours blended by a 0 to 1 value) and uses value noise for natural texture and movement.
4. Light is added by blending. Firelight, moon glow and aurora mix cells toward their colour based on distance; they never paint over shapes.
5. The painter draws the grid on a canvas. Full and half blocks become filled rectangles, shade blocks become see-through rectangles, and other characters are drawn as text. A character placed on top of a block keeps that block's colour as its background. Only cells that changed since the last frame are repainted; each cell is painted from scratch and text is clipped to its cell, so the picture is the same as a full repaint.
6. Framing, worked out again on every resize (`src/engine/layout.ts`):
   - Pick a fit region: the full 120 by 44 scene on screens wider than tall, and columns 20 to 100, rows 14 to 44 on screens taller than wide.
   - Pick the biggest cell size that fits that region entirely on screen. Cells are whole device pixels, with height about 1.7 times width. The canvas is sized for high-DPI screens.
   - Grow the grid to fill the whole screen with no bars: extra columns are split evenly left and right, extra rows are added at the top as more sky.
   - Sky, stars, mountains, pines, ground, fog and particles carry on across the extra area. The fire, tent, trees, moon, aurora and Milky Way keep their reference positions. The aurora, moon glow and Milky Way fade out over the 4 rows above the scene's top row, so the extra sky above holds only stars and the sky gradient.
   - Anything random in the extra area comes from fixed seeds or from hashing the scene cell, so the scene is the same on every load, at every screen size and in every season.

Performance rules:

- Cap the frame rate at 20 fps on desktop and 12 fps on phones.
- Pause everything when the tab is hidden.
- No new arrays or objects inside the frame loop; reuse them.
- Everything comes from a fixed seed, so the scene looks the same on every load.

## Phases

### Phase 0: project setup

- Create the Vite + TypeScript project with TypeScript strict mode on.
- Add the `.devcontainer` (Node LTS, with Claude Code installed in `postCreateCommand` so it survives rebuilds).
- Add Prettier and ESLint. Include rules that ban `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, implied eval and `new Function`.
- Add `.gitignore` covering `node_modules`, `dist` and `.env*`.
- Add `.npmrc` with `save-exact=true` and commit `package-lock.json`.
- Add a README with how to run it locally, a `SECURITY.md` stub, and an all-rights-reserved LICENSE (to confirm, see open questions).

Done when: `npm run dev` shows a blank dark page in the Codespace preview; `npm run lint`, `npm run build` and `npm audit` all pass with zero issues; the code is pushed and CodeQL is turned on.

### Phase 1: grid engine (replaces the Three.js engine)

- Remove `three` and `@types/three`, and delete `src/ascii/` and any scene files from the old 3D approach.
- Build `src/engine/`:
  - `color.ts`: hex to RGB, colour ramps, colour mixing
  - `noise.ts`: hash, value noise, fbm and a seeded random function
  - `grid.ts`: the cell arrays and a `set` function that keeps a block's colour as the background when a character lands on it
  - `painter.ts`: draws the grid on a canvas, with block characters as rectangles, high-DPI sizing and fitting the screen
  - `loop.ts`: frame rate cap, pause when hidden, elapsed time
- Test it with a simple pattern: a gradient, a moving block and a few characters on top of blocks.

Done when: the test pattern looks crisp on a laptop and a phone, the built bundle contains no Three.js, and lint, build and audit all pass.

### Phase 2: campsite scene

- Port the scene from the reference files (`docs/reference/campsite_*.html`) into `src/scene/campsite.ts`, as clean typed code with one function per layer.
- Put every season's settings in `src/scene/seasons.ts`: palettes, moon, aurora strength, Milky Way, clouds, fog, blossom tree, autumn trees, snow, particle type, firefly count, fire strength and wind strength.
- Add a dev-only switch that shows one season at a time, and make each one match its reference file closely. Below 700px wide the switch is hidden so phone previews look like production; the D key shows or hides it.
- The reference files are approved designs, not code to copy as is. They use inline scripts, which the CSP forbids.

Done when: each season, shown alone, matches its reference file on a laptop and a phone, with the fire, wind, particles and aurora all moving.

### Phase 3: seasons on a timer

- Start on the visitor's current season from their local date: March to May spring, June to August summer, September to November autumn, December to February winter.
- Hold each season for `SEASON_HOLD_SECONDS` (60) and blend into the next over `SEASON_BLEND_SECONDS` (6), looping spring, summer, autumn, winter, spring. Winter blends into spring exactly like the other pairs.
- The timer pauses while the tab is hidden and carries on where it left off.
- Scrolling does not change the season.
- Blend neighbouring seasons: work out both and mix each cell's colours by the blend amount. Particles fade out and in.
- Keep blends calm: the shown season eases toward the timer and never moves faster than `SEASON_BLEND_MAX_RATE`, and the wind and fire strength change more slowly still (`WIND_CHANGE_MAX_RATE`), so the speed limits for flying things hold during blends too. These constants live in `src/scene/seasons.ts`.
- The accent colour follows the current season. The accent is set with `document.documentElement.style.setProperty('--accent', ...)`, never by writing a style attribute, so it works under the strict CSP.

Done when: the scene starts on the right season for the date, moves through all four seasons and back to the start (including winter into spring) with smooth blends and no jumps, and pauses while the tab is hidden.

### Phase 4: content layout

- All text lives in `src/content.ts` and is turned into static HTML at build time, so it works with JavaScript off.
- Sections, each at least one screen tall, in this order. They are not tied to seasons; the season follows its own timer whatever the visitor is reading:
  1. **Intro:** my name, title, city and About Me (two paragraphs), over the bright, full scene.
  2. **Projects:** BinExplain first, with one line, "Published at ACM SIGCITE '26", linking to the Publication section, then BinExplain CLI, RAGnark and PhishGame. A project can show a small "Source" link with the white GitHub mark; only `https://github.com/Vaibhavi28/...` repo URLs are accepted.
  3. **Publication** (`~/publication`): the paper title, venue (ACM SIGCITE '26, Wilmington, NC, November 2026), first-author status, the full citation, and the ACM DOI link once available.
  4. **Experience:** newest first: CCSO red team, Maharashtra Cyber Police, Deepcytes Cyber Labs, V4WEB Cybersecurity.
  5. **Skills:** grouped (offensive security, AI security, reverse engineering, build, tools).
  6. **Education and certifications:** Penn State MS, University of Mumbai B.Tech, then certifications.
  7. **Contact:** clickable icons with a small label under each: an envelope (Email), the official GitHub and LinkedIn marks, and a globe (binexplain.com). The email address is also shown as selectable text, then the city. No phone number or street address.
- Contact icons are SVG files in `src/icons/`, inlined at build time through the content plugin. Only plain shape elements and geometry attributes are allowed: no script, style, event handler, link or external reference, or the build stops. CSS colours them: our envelope and globe are grey, accent on hover and focus; the GitHub and LinkedIn marks stay white, as their brand guidelines require, while their label and border turn accent. Each link has an aria-label that starts with its visible label, and a visible focus ring.
- Each section sits in a dark panel (about 82% opacity) with a terminal-style label like `~/projects` in the season's accent. Panels alternate left and right on desktop.
- The scene stays at full brightness behind every panel; the 82% panels alone keep the text readable (see the contrast rule under Colors).
- Top navigation with links to each section, matching the section order.
- Self-host the fonts (see Tech stack).

Done when: every panel passes a WCAG AA contrast check over every season and blend at full brightness, and the content reads fine with the canvas removed.

### Phase 5: phones, accessibility, fallbacks

- Phones: portrait screens already use the smaller fit region (columns 20 to 100, rows 14 to 44, see How the scene engine works), so the fire, tent and left trees stay large enough to read while the grid still fills the screen. Phones (coarse pointer) also run at 12 fps and draw only `PHONE_PARTICLE_SHARE` (60%) of the weather particles and embers, always the same subset.
- `prefers-reduced-motion`: show one still frame of the visitor's current season (from their date) and do not cycle seasons at all: no animation, no timer, no season changes. If the setting is turned off while the page is open, the normal timer starts from that season; if it is turned on, the scene stops on the season showing.
- No 2D canvas or no JavaScript: show the plain dark page background and all content as normal (the content is static HTML).
- Phone nav (below 900px): the sideways-scrolling links are replaced by a dropdown built with `<details>` and `<summary>`, so it opens, closes and navigates with no JavaScript. The bar shows `~/vaibhavi` and a "menu" label; the open menu is a vertical list of the six section links on a dark panel that hangs below the bar (the bar height never changes, so links land below it). Enter or Space opens it and every link has a visible focus ring. A small optional script (`src/nav-menu.ts`) closes it when a link is picked, on Escape (focus goes back to the toggle) and on a tap or click outside (without moving focus or blocking that tap). Without JavaScript the menu stays open after a pick until the toggle is tapped. From 900px up the nav is the row of links as before.
- Playwright checks cover the phone menu with JavaScript on and off, the desktop nav, and the dev switch hiding on narrow screens.
- Keyboard: a "Skip to content" link is the first Tab stop (hidden until focused). Every link is reachable with Tab and shows a visible focus ring that is never clipped.
- Mid-size screens: the intro panel sits beside the campfire, as wide as the room left of the fire allows (from the real scene layout, via a `--fire-left` CSS variable), between 24rem and 42rem. From about 1200px wide the fire and tent stay fully visible; below that the 24rem minimum partly covers the fire, which is accepted.

Done when: the site works on a mid-range Android phone without heating up or stuttering, and works with reduced motion turned on.

### Phase 6: polish and SEO

- Page title ("Vaibhavi Kathepuri | Cybersecurity, Red Team, AI Security", `pageTitle` in `src/content.ts`), description and Open Graph image (a still frame of the winter campsite).
- The site's public address is one constant, `SITE_URL` in `build/site.ts`, used for the canonical link, the Open Graph and Twitter tags, `robots.txt` and `sitemap.xml` (both written by the content plugin at build time). Until the domain is chosen it holds the placeholder `https://site-url-not-set.invalid`, and `npm run build` (production mode) stops with an error. `npm run build:local` (Vite mode `check`) allows the placeholder for local checks.
- Head tags are built by the content plugin with the same escaping as the content: title, description, canonical, `theme-color`, icons, `og:` tags (absolute image URL, 1200 by 630, alt text) and `twitter:card` `summary_large_image`. No JSON-LD: it would need an inline script.
- Favicon in ASCII style: `public/favicon.svg`, an original campfire drawn by hand on a 16 by 16 block grid in the scene's fire colours, with PNG fallbacks `favicon-32.png` and `apple-touch-icon.png` (180 by 180).
- `public/og-image.png` (1200 by 630) is drawn by our own engine: `tools/images/og.html` shows winter's still frame (`STILL_TIME`) with the name and title from `content.ts`, and `npm run images` (Playwright, dev server only) screenshots it and renders the favicon PNGs. Nothing under `tools/` is part of the site build. The PNGs are committed; run it again when the scene, content or favicon changes.
- `vite preview` sends the live CSP (`build/headers.ts`), so local checks run under the same `'self'`-only policy as production. Playwright checks the head tags, images, `robots.txt`, `sitemap.xml`, and that the page runs with no CSP violations or console errors.
- The scene's first frame and animation start after the page's `load` event, at the browser's next idle moment (at most 2 seconds later), so drawing never competes with the content showing up. The layout and `--fire-left` are still set straight away, so nothing shifts.
- Lighthouse scores of 90 or more for performance, accessibility, best practices and SEO. Lighthouse is run one-off from a scratch folder, never added as a dependency. Phase 6 result on the `build:local` preview at default mobile settings, three runs: performance 92, 92, 93; accessibility, best practices and SEO 100 in every run. Total blocking time stays around 350 ms, all from the canvas frames on a slowed CPU with no GPU (see Phase 7).

Done when: the Lighthouse targets are met on mobile.

### Phase 7: deploy and security

- Connect the repo to Cloudflare Pages through its Git integration, so no API tokens are stored in the repo or in GitHub Actions.
- Add `public/_headers` with the header set from the Security section.
- Add `public/.well-known/security.txt` and fill in `SECURITY.md`.
- Connect the custom domain once chosen. Turn on the registrar lock and DNSSEC, and confirm no DNS record points at anything that no longer exists.
- Make github.com/Vaibhavi28/binexplain-cli public before going live, and confirm every repo link returns 200.
- Verify smoothness on a real mid-range Android phone before launch. In Phase 5 the headless check (CPU slowed 4x) held 12 fps but logged long tasks over 50 ms, mostly from canvas drawing without a GPU.
- Run a final review of the whole codebase for bugs and security issues.

Done when: the live site loads over HTTPS on the custom domain, securityheaders.com and Mozilla Observatory both give it an A+, and the browser console shows no CSP errors.

## Open questions

- **Domain:** the other portfolio uses vaibhavikathepuri.tech. Which domain does this one get? Set it as `SITE_URL` in `build/site.ts`; the production build fails until then.
- **Resume text:** paste the latest resume into `src/content.ts` before Phase 4, so the content is current.
- **License:** same all-rights-reserved setup as the other portfolio?
- **Repo name:** for example `ascii-portfolio` under github.com/Vaibhavi28.

## Reference

The approved designs are the four files in `docs/reference/`: `campsite_spring.html`, `campsite_summer.html`, `campsite_autumn.html` and `campsite_winter.html`. Open them in a browser to see the target look and motion. They are standalone prototypes with inline scripts; the real build ports them into the engine and scene modules.
