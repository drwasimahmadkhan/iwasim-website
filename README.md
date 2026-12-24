# iwasim.com

Static site plus a small PHP backend for Dr. Wasim Ahmad Khan's site.

| Folder | What it is |
|---|---|
| `build/` | `build.py` assembles the site, `simplify.py` trims the home page and sets SEO, `optimize.py` minifies and bundles. Sources are in `build/src` and `build/static`. |
| `preview/` | Home page markup and images used by the build. |
| `backend/`, `hardened/` | PHP API (talent hub, lectures, admin) and the contact form handler. |
| `site_src/ai/` | Hand-written pages served as-is (`/ai/ml`, `/ai/r`, `/ai/ethics_ai`, notebook). Do not edit by script. |
| `site_src/Attention/` | The Attention-is-all-you-need hub. CI copies it to `/Attention` on the server (set `INCLUDE_ATTENTION=1` to include it in a local build). |
| `/ai/` (built) | Unlisted learning page: lecture slides, decks and notebooks. Nothing on the site links to it; `check_site.py` enforces that. `/lectures` redirects there. |
| `docs/` | Changelog, deploy steps and security report (kept in the repo, not deployed). |
| `dist/` | The built site, the same files as the cPanel zip. |

## Email
Connect a Gmail account (app password) in the admin panel under Email settings. It is stored encrypted in the database and used for recruiter messages, approval mails and the contact form. `backend/api/phpmailer/` is PHPMailer 6.12.0 (LGPL 2.1).

## Build
`build.py` uses absolute paths under `/home/claude/` (`preview`, `site_src`, `backend`, `hardened`, `build`). Either keep that layout or change the paths at the top of `build/build.py`. Needs Python 3, Pillow and esbuild; the output goes to `site_out/`.

## Deploy (cPanel)
Upload the contents of `dist/` to `public_html`. On the server, create `api/config.php` with 32+ character secrets. Never commit it.

## Not in this repo (on purpose)
`config.php`, `.env*`, `mail-config.php`, `gas-mail.php`, `.hc_secret`, the SQLite data, `talent-data/`, Rotate any secret that has ever been in an old backup.

## CI/CD (GitHub Actions, `.github/workflows/ci-cd.yml`)
Every push and pull request runs: PHP lint, a check that no secret or backup file is tracked, a full build, then `scripts/check_site.py` (broken links and anchors, title, description, canonical, one h1 per page, forbidden files, robots/sitemap present). The built site is saved as an artifact (`site`, plus `iwasim-site-zip`).

A push to `main` that passes then deploys `site` to cPanel over FTPS, in the `production` environment.

One-time setup in GitHub: Settings > Secrets and variables > Actions, add `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` and `FTP_DIR` (for example `/public_html/`). Use a dedicated cPanel FTP account limited to the web root. For a manual approval before each deploy, add required reviewers to the `production` environment (Settings > Environments).

The deploy skips server-only files (`api/config.php`, `api/storage`, `data`, `talent-data`, `.well-known`, mail and secret files), so they are never overwritten. `dist/` is a snapshot; the pipeline builds fresh.

## Credits
Design pass guided by [unslop](https://github.com/heydamir/unslop) by @heydamir (CC BY 4.0).
