# iwasim.com

Static site plus a small PHP backend for Dr. Wasim Ahmad Khan's site.

| Folder | What it is |
|---|---|
| `build/` | `build.py` assembles the site, `simplify.py` trims the home page and sets SEO, `optimize.py` minifies and bundles. Sources are in `build/src` and `build/static`. |
| `preview/` | Home page markup and images used by the build. |
| `backend/`, `hardened/` | PHP API (talent hub, lectures, admin) and the contact form handler. |
| `site_src/ai/` | Hand-written pages served as-is (`/ai/ml`, `/ai/r`, `/ai/ethics_ai`, notebook). Do not edit by script. |
| `dist/` | The built site, the same files as the cPanel zip. |

## Build
`build.py` uses absolute paths under `/home/claude/` (`preview`, `site_src`, `backend`, `hardened`, `build`). Either keep that layout or change the paths at the top of `build/build.py`. Needs Python 3, Pillow and esbuild; the output goes to `site_out/`.

## Deploy (cPanel)
Upload the contents of `dist/` to `public_html`. On the server, create `api/config.php` with 32+ character secrets. Never commit it.

## Not in this repo (on purpose)
`config.php`, `.env*`, `mail-config.php`, `gas-mail.php`, `.hc_secret`, the SQLite data, `talent-data/`, and the private `/Attention` files. Rotate any secret that has ever been in an old backup.
