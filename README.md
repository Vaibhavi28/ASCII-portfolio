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

## More

- Build plan: [docs/SPEC.md](docs/SPEC.md)
- Security policy: [SECURITY.md](SECURITY.md)
- License: all rights reserved, see [LICENSE](LICENSE)
