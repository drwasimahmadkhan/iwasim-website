<?php
// Copy to config.php (NOT committed, NOT in the zip) and fill in.
// Put this file's secrets here, never in JS or HTML.
return [
  // SQLite works on almost every cPanel host. This path is ABOVE the website folder, so it can never be downloaded.
  'db_dsn'  => 'sqlite:' . dirname(__DIR__, 2) . '/talent-data/talent.sqlite',
  // For MySQL instead:  'db_dsn' => 'mysql:host=localhost;dbname=CPANELUSER_talent;charset=utf8mb4',
  'db_user' => '',
  'db_pass' => '',

  'site_name'        => 'Dr. Wasim Ahmad Khan',
  // Mail settings are read from ../mail-config.php automatically if it exists (same as inquire.php).
  'mail_from'        => 'noreply@iwasim.com',
  'admin_email'      => 'drwasimahmadkhan@gmail.com',   // gets "new profile to approve" mails
  'require_approval' => true,                     // new profiles stay hidden until you approve
  'admin_token'      => 'CHANGE-ME',
  'hmac_secret'      => 'CHANGE-ME',
  'allowed_origins'  => ['https://iwasim.com', 'https://www.iwasim.com'],

  // Behind Cloudflare or another proxy? Name the header that carries the visitor's real IP, e.g. 'HTTP_CF_CONNECTING_IP'
  // (Cloudflare) or 'HTTP_X_FORWARDED_FOR'. Leave '' if your site is NOT behind a proxy. Optionally list proxy IPs.
  'trusted_ip_header' => '',
  'trusted_proxies'   => [],
  'max_upload_mb'     => 60,

  'rate_contact_per_hour' => 5,   // per IP
  'rate_create_per_day'   => 3,   // per IP
];
