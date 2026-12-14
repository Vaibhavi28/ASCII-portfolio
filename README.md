# ASCII seasons portfolio

A one-page portfolio with a night campsite drawn live in block characters behind the page. It opens on the visitor's real season, then changes to the next season on its own every minute or so, while the resume sections scroll over the scene.

It is a static site built with Vite and plain TypeScript. No backend, no trackers, no third-party scripts.

## Run it locally

You need Node 22.12 or newer (the Codespace devcontainer uses Node 24).

```sh
npm ci          # install the exact versions in package-lock.json
npm run dev     # start the dev server on port 5173
```

Other commands:

```sh
npm run lint          # ESLint, including rules that ban HTML-string APIs
npm run build         # type check, then build to dist/ (needs SITE_URL set)
npm run build:local   # the same build, allowing the placeholder SITE_URL
npm run preview       # serve the built site, with the live CSP
npm run images        # remake public/og-image.png and the favicon PNGs
npm run format        # format with Prettier
npm run format:check  # check formatting without changing files
```

In a Codespace, keep the forwarded port set to Private.

## Browser checks

Playwright checks the phone nav menu (with and without JavaScript), the
desktop nav and the dev season switch, in Chromium only. The browser is a
separate download and is never fetched automatically on install:

```sh
npm run test:e2e:install  # once: download Playwright's Chromium
npm run test:e2e          # build, serve, and run the checks in e2e/
```

On a fresh Linux machine or Codespace, Chromium may also need system
libraries (libatk, libgbm and others). Install them once with
`sudo npx playwright install-deps chromium`.

`test:e2e` starts its own servers on ports 4173 (the `build:local`
preview, with the live CSP) and 5174 (dev server), so those ports must be
free. `npm run images` uses port 5175.

## Dev season switch

`npm run dev` shows a season switch in the top right (keys 0 to 4 and N).
Below 700px wide it is hidden so phone previews look like production; press
D to show or hide it. It is never part of the production build.

## Site address

The public address lives in one place, `SITE_URL` in `build/site.ts`. It is
used for the canonical link, the link preview tags, `robots.txt` and
`sitemap.xml`. Until the domain is chosen it is a placeholder, and
`npm run build` stops with an error; use `npm run build:local` for local
checks.

## Images

`public/og-image.png` (the link preview) is a still frame of the winter
scene drawn by the site's own engine, with the name and title from
`src/content.ts`. `public/favicon.svg` is drawn by hand; its PNG fallbacks
are rendered from it. All of them come from `npm run images` (see
`tools/images/`), which uses Playwright and the dev server. Run it after
changing the scene, the content or the favicon, and commit the PNGs.

## Editing the resume text

All page text is in `src/content.ts`. It is turned into plain HTML at build
time by `build/render-content.ts`, which escapes the text and stops the build
on any link that is not `https:`, `mailto:` or a link to a section.

## Fonts

Self-hosted in `public/fonts/`, under the SIL Open Font License 1.1 (licence
files next to the fonts).

| File                              | Source                                                                                                                                   | SHA-256                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| IBMPlexSans-Regular-Latin1.woff2  | IBM Plex Sans 1.3.6, `fonts/split/woff2/`, unchanged ([release](https://github.com/IBM/plex/releases/tag/%40ibm%2Fplex-sans%401.3.6))    | `bdb53f2af84b15e0a742428f5e199dacc3e6fd60776f0aebd9f700e2c97c960f` |
| IBMPlexSans-SemiBold-Latin1.woff2 | as above                                                                                                                                 | `8251b7fc61b580c2f52550fa69b3c49fb94fc333815ad301ca6b1f6d15420f85` |
| JetBrainsMono-Regular-Latin.woff2 | JetBrains Mono 2.304 ([release](https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304)), trimmed to Latin with fonttools 4.61.1 | `0f41b4e2be6e3acd344e1ce55a88510b6de462c0ad4394dde6a4a0ab4b499f61` |
| JetBrainsMono-Bold-Latin.woff2    | as above                                                                                                                                 | `c16bd6daf2bc511547d3e8c814509e4f867a4025512faf8ba99565610e4d6d9e` |

JetBrains Mono was trimmed with:

```sh
pyftsubset JetBrainsMono-Regular.woff2 --flavor=woff2 \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
```

## Contact icons

SVG files in `src/icons/`, inlined at build time by `build/svg.ts`, which
keeps only plain shapes and stops the build on anything else.

| File               | Source                                                                                                                                                                                                                          | Changes                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| github.svg         | GitHub Invertocat, white, from the official logo pack (https://github.com/logos, `GitHub_Logos.zip`, `SVG/GitHub_Invertocat_White.svg`, SHA-256 `ccd84c89b1056345608fc3489357f8acc7397e49a3cdc2d418b6c8016911d47b`)             | Removed a clip path that clipped to the full viewBox (no visual change). Fill set to `currentColor`; CSS shows it white, as the guidelines require. |
| linkedin.svg       | LinkedIn "in" mark, `app-linkedin-bug-black-icon` from LinkedIn's official icon sprite linked on https://brand.linkedin.com/downloads (`icons.svg`, SHA-256 `8b5a1c8889d8e0d7458ea72824ce8a0a22ac0183e716915d2ccdf2f465edc7c0`) | Path copied unchanged into its own file. Fill set to `currentColor`; CSS shows it white.                                                            |
| email.svg, web.svg | Drawn for this site                                                                                                                                                                                                             |                                                                                                                                                     |

Both brand marks were downloaded on 2026-12-13. Their brand guidelines allow
the marks in white on a dark background, unaltered; do not recolour them.

## More

- Build plan: [docs/SPEC.md](docs/SPEC.md)
- Security policy: [SECURITY.md](SECURITY.md)
- License: all rights reserved, see [LICENSE](LICENSE)
