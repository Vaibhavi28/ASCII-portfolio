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
