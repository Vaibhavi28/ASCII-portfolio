# Security policy

This is a static site: no server code, no forms, no database and no logins. This file is a stub and gets filled in during Phase 7.

## Reporting a problem

Please report security issues privately through GitHub's "Report a vulnerability" button on this repo's Security tab. Do not open a public issue.

## Controls

| Threat                                           | Control                                                                                                                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account takeover (GitHub, Cloudflare, registrar) | Passkey or hardware-key 2FA, recovery codes offline, registrar lock, DNSSEC                                                                        |
| Force push or deleted main branch                | Ruleset on main blocking force pushes and deletion                                                                                                 |
| Poisoned or vulnerable npm package               | Few dependencies, exact versions, committed lockfile, npm ci, npm audit every phase, Dependabot                                                    |
| Leaked secret                                    | The site needs no secrets; Cloudflare Pages builds through its Git integration; secret scanning with push protection; .gitignore covers .env files |
| XSS from our own code                            | No HTML-string APIs, ESLint rules that ban them, textContent only, allowlist checks on localStorage values                                         |
| Injected or third-party script                   | CSP allows only our own files, no inline scripts, every asset self-hosted                                                                          |
| Clickjacking                                     | frame-ancestors 'none' and X-Frame-Options DENY                                                                                                    |
| Subdomain takeover                               | DNS records removed the same day a Pages project is removed; regular checks for dangling CNAMEs                                                    |
| Exposed Codespace preview                        | Forwarded ports kept Private                                                                                                                       |
