TALENT HUB BACKEND (PHP 8+, PDO)

SETUP (cPanel)
1. Upload the api/ folder to public_html/api/
2. Copy api/config.sample.php to api/config.php and fill it in:
   - admin_token and hmac_secret: two long random strings (64+ chars each)
   - mail_from: a real mailbox on your domain; admin_email: where you get "approve this profile" mails
   - allowed_origins: your https domain(s)
   - Storage: SQLite works by default (storage/talent.sqlite, blocked by .htaccess).
     Better: set db_dsn to a path ABOVE public_html. Or use MySQL (see comment in config).
3. Never put config.php in git or in a zip you share.

ENDPOINTS (JSON)
GET  talent.php?action=list        approved profiles, never includes email
GET  talent.php?action=challenge   human-check question + signed token
POST talent.php?action=create      new profile (needs human check) -> returns id + secret key, shown once
POST talent.php?action=mine        id + key -> own profile and received messages
POST talent.php?action=update      id + key + fields (profile goes back to review)
POST talent.php?action=delete      id + key
POST talent.php?action=contact     recruiter -> emails the job seeker (Reply-To = recruiter), stored too
Admin (header X-Admin-Token):
GET  admin.php?action=pending
POST admin.php?action=approve|reject|delete   {"id": "..."}

SECURITY NOTES
- Seeker email is never returned by public endpoints; recruiters write through the relay.
- Prepared statements everywhere; header injection stripped; honeypot + signed human check + per-IP rate limits.
- Seeker keeps a secret key (saved in their browser) to edit or delete; only its hash is stored.
- Run over HTTPS only.
