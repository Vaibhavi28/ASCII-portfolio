# ASCII seasons portfolio

A one-page portfolio with a lakeside scene drawn live in ASCII characters behind the page. As you scroll, the season changes from spring to winter while the resume sections slide over the scene.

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
npm run build         # type check, then build to dist/
npm run preview       # serve the built site
npm run format        # format with Prettier
npm run format:check  # check formatting without changing files
```

In a Codespace, keep the forwarded port set to Private.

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

## More

- Build plan: [docs/SPEC.md](docs/SPEC.md)
- Security policy: [SECURITY.md](SECURITY.md)
- License: all rights reserved, see [LICENSE](LICENSE)
