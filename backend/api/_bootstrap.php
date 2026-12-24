<?php
declare(strict_types=1);
ini_set('display_errors', '0'); ini_set('log_errors', '1'); error_reporting(E_ALL);
set_exception_handler(static function (Throwable $e): void {
  error_log('[talent] ' . get_class($e) . ': ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine());
  if (!headers_sent()) { http_response_code(500); header('Content-Type: application/json; charset=utf-8'); }
  echo '{"error":"Server error. Please try again later."}';
});
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) { http_response_code(500); echo '{"error":"Server not configured"}'; exit; }
$CFG = require $cfgFile;
foreach (['admin_token','hmac_secret'] as $k) {
  if (!isset($CFG[$k]) || strlen((string)$CFG[$k]) < 32 || stripos((string)$CFG[$k], 'CHANGE-ME') !== false) { http_response_code(500); echo '{"error":"Set long random secrets in api/config.php"}'; exit; }
}
// Reuse the site's existing mail settings (same SMTP/PHPMailer setup as inquire.php) when present.
$MAILCFG = [];
$mc = dirname(__DIR__) . '/mail-config.php';
if (is_readable($mc)) { $x = (static function ($f) { return require $f; })($mc); if (is_array($x)) $MAILCFG = $x; }
if (!empty($MAILCFG['admin_email'])) $CFG['admin_email'] = $MAILCFG['admin_email'];
if (!empty($MAILCFG['from_email']))  $CFG['mail_from']   = $MAILCFG['from_email'];
if (!empty($MAILCFG['from_name']))   $CFG['site_name']   = $MAILCFG['from_name'];

function fail(int $code, string $msg): never { http_response_code($code); echo json_encode(['error'=>$msg]); exit; }
function out($data, int $code = 200): never { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }

// Same-origin only for browsers (blocks cross-site form posts). Non-browser tools send no Origin.
function check_origin(bool $multipart = false): void {
  global $CFG;
  $ct = $_SERVER['CONTENT_TYPE'] ?? '';
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && stripos($ct, 'application/json') !== 0 && !($multipart && stripos($ct, 'multipart/form-data') === 0)) fail(415, 'Unsupported Content-Type');
  $o = $_SERVER['HTTP_ORIGIN'] ?? '';
  if ($o !== '' && !in_array($o, $CFG['allowed_origins'], true)) fail(403, 'Origin not allowed');
}

function db(): PDO {
  global $CFG; static $pdo = null;
  if ($pdo) return $pdo;
  $dsn = $CFG['db_dsn'];
  if (str_starts_with($dsn, 'sqlite:')) { $d = dirname(substr($dsn, 7)); if (!is_dir($d)) mkdir($d, 0750, true); }
  $pdo = new PDO($dsn, $CFG['db_user'] ?? null, $CFG['db_pass'] ?? null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
  if (str_starts_with($dsn, 'sqlite:')) {
    @chmod(substr($dsn, 7), 0600);
    $pdo->exec('PRAGMA busy_timeout=5000'); $pdo->exec('PRAGMA foreign_keys=ON');
    try { $pdo->exec('PRAGMA journal_mode=WAL'); } catch (Throwable $e) { /* some hosts refuse WAL; fine */ }
  }
  $pdo->exec('CREATE TABLE IF NOT EXISTS profiles (
    id VARCHAR(32) PRIMARY KEY, token_hash VARCHAR(64) NOT NULL, status VARCHAR(12) NOT NULL,
    name VARCHAR(80), email VARCHAR(120), headline VARCHAR(90), level VARCHAR(20), avail VARCHAR(20),
    location VARCHAR(60), mode VARCHAR(12), skills TEXT, education VARCHAR(120), about TEXT,
    linkedin VARCHAR(200), site VARCHAR(200), created INTEGER, updated INTEGER)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(32) PRIMARY KEY, profile_id VARCHAR(32) NOT NULL, from_name VARCHAR(80), company VARCHAR(80),
    from_email VARCHAR(120), role VARCHAR(80), body TEXT, created INTEGER,
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS hits (k VARCHAR(80), t INTEGER)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS lectures (
    id VARCHAR(32) PRIMARY KEY, title VARCHAR(160), event VARCHAR(160), venue VARCHAR(120), date VARCHAR(10),
    summary TEXT, tags TEXT, published INTEGER, cover_file VARCHAR(80), created INTEGER, updated INTEGER)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS resources (
    id VARCHAR(32) PRIMARY KEY, lecture_id VARCHAR(32) NOT NULL, label VARCHAR(120), kind VARCHAR(8), url VARCHAR(300),
    file VARCHAR(80), orig_name VARCHAR(160), ext VARCHAR(8), size INTEGER, created INTEGER,
    FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS meta (k VARCHAR(40) PRIMARY KEY, v VARCHAR(40))');
  $pdo->exec('CREATE TABLE IF NOT EXISTS settings (k VARCHAR(40) PRIMARY KEY, v TEXT)');
  try { $pdo->query('SELECT emailed, mail_error FROM messages LIMIT 1'); }
  catch (Throwable $e) { foreach (['emailed INTEGER', 'mail_error VARCHAR(200)'] as $col) { try { $pdo->exec('ALTER TABLE messages ADD COLUMN ' . $col); } catch (Throwable $e2) { /* another request added it */ } } }
  foreach ([
    'CREATE INDEX IF NOT EXISTS ix_profiles_status ON profiles(status, created)',
    'CREATE INDEX IF NOT EXISTS ix_messages_profile ON messages(profile_id, created)',
    'CREATE INDEX IF NOT EXISTS ix_resources_lecture ON resources(lecture_id)',
    'CREATE INDEX IF NOT EXISTS ix_lectures_pub ON lectures(published, date)',
    'CREATE INDEX IF NOT EXISTS ix_hits_kt ON hits(k, t)',
  ] as $ix) { $pdo->exec($ix); }
  seed_once($pdo);
  return $pdo;
}

function body(): array {
  $raw = file_get_contents('php://input');
  if (strlen($raw) > 20000) fail(413, 'Request too large');
  $j = json_decode($raw, true);
  if (!is_array($j)) fail(400, 'Invalid JSON');
  return $j;
}
function s($v, int $max): string { // clean string: trim, strip control chars, cap length
  $v = is_string($v) ? trim((string)preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v)) : '';
  if (!mb_check_encoding($v, 'UTF-8')) $v = '';
  return mb_substr($v, 0, $max);
}
function valid_email(string $e): bool { return strlen($e) <= 120 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false; }
function valid_https(string $u): bool { return $u === '' || (bool)preg_match('~^https://[^\s<>"]{3,190}$~i', $u); }
function sec_log(string $m): void { error_log('[talent-security] ' . $m . ' ip=' . substr(hash('sha256', client_ip()), 0, 10)); }
function client_ip(): string {
  global $CFG; $ra = $_SERVER['REMOTE_ADDR'] ?? '0';
  // Only trust a forwarded header when config names it AND the request really comes from your proxy.
  $h = (string)($CFG['trusted_ip_header'] ?? ''); $px = (array)($CFG['trusted_proxies'] ?? []);
  if ($h !== '' && isset($_SERVER[$h]) && ($px === [] || in_array($ra, $px, true))) {
    $v = trim(explode(',', (string)$_SERVER[$h])[0]);
    if (filter_var($v, FILTER_VALIDATE_IP)) return $v;
  }
  // Not configured: recognise Cloudflare by itself, so visitors do not share one limit.
  $lib = dirname(__DIR__) . '/hc-lib.php';
  if ($h === '' && is_readable($lib)) { require_once $lib; return hc_client_ip(); }
  return $ra;
}

function rate_limit(string $bucket, int $max, int $window): void {
  global $CFG; $k = $bucket . ':' . hash_hmac('sha256', client_ip(), $CFG['hmac_secret']); $now = time();
  $p = db(); if (random_int(1, 50) === 1) $p->prepare('DELETE FROM hits WHERE t < ?')->execute([$now - 86400]);
  $c = $p->prepare('SELECT COUNT(*) FROM hits WHERE k = ? AND t > ?'); $c->execute([$k, $now - $window]);
  if ((int)$c->fetchColumn() >= $max) fail(429, 'Too many requests. Please try again later.');
  $p->prepare('INSERT INTO hits (k,t) VALUES (?,?)')->execute([$k, $now]);
}

function in_tx(callable $fn) { $p = db(); $p->beginTransaction(); try { $r = $fn(); $p->commit(); return $r; } catch (Throwable $e) { if ($p->inTransaction()) $p->rollBack(); throw $e; } }
function header_safe(string $v): string { return trim(preg_replace('/[\r\n]+/', ' ', $v)); }
// ---- small settings store (admin panel). Secrets are encrypted with a key derived from hmac_secret.
function setting_get(string $k): ?array {
  global $CFG; $st = db()->prepare('SELECT v FROM settings WHERE k=?'); $st->execute([$k]); $v = $st->fetchColumn();
  if (!is_string($v)) return null;
  $raw = base64_decode($v, true); if ($raw === false || strlen($raw) < 29) return null;
  $p = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', hash_hmac('sha256', 'settings', $CFG['hmac_secret'], true), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
  $j = is_string($p) ? json_decode($p, true) : null; return is_array($j) ? $j : null;
}
function setting_set(string $k, ?array $val): void {
  global $CFG; db()->prepare('DELETE FROM settings WHERE k=?')->execute([$k]); if ($val === null) return;
  $iv = random_bytes(12); $tag = '';
  $c = openssl_encrypt(json_encode($val), 'aes-256-gcm', hash_hmac('sha256', 'settings', $CFG['hmac_secret'], true), OPENSSL_RAW_DATA, $iv, $tag);
  if ($c === false) throw new RuntimeException('encrypt failed');
  db()->prepare('INSERT INTO settings (k,v) VALUES (?,?)')->execute([$k, base64_encode($iv . $tag . $c)]);
}
function load_mailer(): void {
  if (class_exists('PHPMailer\\PHPMailer\\PHPMailer', false)) return;
  foreach (['Exception', 'PHPMailer', 'SMTP'] as $f) require_once __DIR__ . '/phpmailer/' . $f . '.php';
}
/** Sends through the account saved in the admin panel. Returns '' on success, else a readable reason. */
function smtp_send(array $c, string $to, string $subject, string $text, ?string $replyTo = null): string {
  global $CFG; load_mailer(); $err = '';
  $ports = $c['host'] === 'smtp.gmail.com' ? [465, 587] : [(int)$c['port']];
  foreach ($ports as $port) {
    $m = new PHPMailer\PHPMailer\PHPMailer(true);
    try {
      $m->CharSet = 'UTF-8'; $m->isSMTP(); $m->Timeout = 12; $m->Host = $c['host']; $m->Port = $port; $m->SMTPAuth = true;
      $m->Username = $c['user']; $m->Password = $c['pass'];
      $m->SMTPSecure = $port === 465 ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
      $m->setFrom($c['user'], header_safe($CFG['site_name'])); $m->addAddress($to);
      if ($replyTo && valid_email($replyTo)) $m->addReplyTo($replyTo);
      $m->Subject = header_safe($subject); $m->Body = $text; $m->isHTML(false); $m->send(); return '';
    } catch (Throwable $e) {
      $err = trim($m->ErrorInfo ?: $e->getMessage());
      if (stripos($err, 'connect') === false) break;   // only a blocked port is worth a second try
    }
  }
  error_log('[talent] smtp: ' . $err);
  if (stripos($err, 'authenticate') !== false) return 'The mail service refused the address or app password.';
  if (stripos($err, 'connect') !== false) return 'Could not connect to the mail service. The hosting company may be blocking outgoing SMTP (ports 465 and 587).';
  return mb_substr($err, 0, 180);
}
/** How the last send_mail() went: 1 = accepted by the connected account, 2 = handed to the hosting server (not confirmed), 0 = failed. */
$MAIL_STATE = 0; $MAIL_ERR = '';
function send_mail(string $to, string $subject, string $text, ?string $replyTo = null): bool {
  global $CFG, $MAILCFG, $MAIL_STATE, $MAIL_ERR; $MAIL_STATE = 0; $MAIL_ERR = '';
  // 1) account connected in the admin panel. If it fails we say so instead of falling back to unconfirmed mail.
  $c = null; try { $c = setting_get('mail'); } catch (Throwable $e) { error_log('[talent] mail settings: ' . $e->getMessage()); }
  if ($c) { $MAIL_ERR = smtp_send($c, $to, $subject, $text, $replyTo); $MAIL_STATE = $MAIL_ERR === '' ? 1 : 0; return $MAIL_STATE === 1; }
  $ok = send_mail_host($to, $subject, $text, $replyTo);
  $MAIL_STATE = $ok ? 2 : 0; if (!$ok) $MAIL_ERR = 'The hosting server could not send it.';
  return $ok;
}
// 2) otherwise the older ways: mail-config.php, then PHP mail()
function send_mail_host(string $to, string $subject, string $text, ?string $replyTo = null): bool {
  global $CFG, $MAILCFG;
  $from = header_safe($CFG['mail_from']); $name = header_safe($CFG['site_name']);
  $base = dirname(__DIR__) . '/lib/PHPMailer/';
  if (class_exists('PHPMailer\\PHPMailer\\PHPMailer', false) || is_readable($base.'PHPMailer.php') && is_readable($base.'SMTP.php') && is_readable($base.'Exception.php')) {
    if (!class_exists('PHPMailer\\PHPMailer\\PHPMailer', false)) { require_once $base.'Exception.php'; require_once $base.'PHPMailer.php'; require_once $base.'SMTP.php'; }
    $smtp = is_array($MAILCFG['smtp'] ?? null) ? $MAILCFG['smtp'] : [];
    foreach ([true, false] as $useSmtp) {
      if ($useSmtp && (empty($smtp['enabled']) || empty($smtp['host']) || empty($smtp['username']) || empty($smtp['password']))) continue;
      try {
        $m = new PHPMailer\PHPMailer\PHPMailer(true); $m->CharSet = 'UTF-8';
        if ($useSmtp) {
          $m->isSMTP(); $m->Host = (string)$smtp['host']; $m->Port = (int)($smtp['port'] ?? 465); $m->SMTPAuth = true;
          $m->Username = (string)$smtp['username']; $m->Password = (string)$smtp['password'];
          $m->SMTPSecure = strtolower((string)($smtp['secure'] ?? 'ssl')) === 'tls' ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
        } else { $m->isMail(); }
        $m->setFrom($from, $name); $m->addAddress($to);
        if ($replyTo && valid_email($replyTo)) $m->addReplyTo($replyTo);
        $m->Subject = header_safe($subject); $m->Body = $text; $m->isHTML(false);
        $m->send(); return true;
      } catch (Throwable $e) { /* try next transport */ }
    }
  }
  $h = ['From: ' . $name . ' <' . $from . '>', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8'];
  if ($replyTo && valid_email($replyTo)) $h[] = 'Reply-To: ' . header_safe($replyTo);
  return @mail($to, '=?UTF-8?B?' . base64_encode(header_safe($subject)) . '?=', $text, implode("\r\n", $h), '-f' . $from);
}

function email_candidate(array $m, array $p): bool {
  global $MAIL_STATE, $MAIL_ERR;
  $text = "Hello {$p['name']},\n\n{$m['from_name']} from {$m['company']} wrote to you" . ($m['role'] ? " about: {$m['role']}" : '') . ".\n\n{$m['body']}\n\n---\nReply to this email to answer {$m['from_name']} directly. Your address is shared only when you reply.\n";
  $ok = send_mail($p['email'], "A recruiter wrote to you: {$m['company']}", $text, $m['from_email']);
  db()->prepare('UPDATE messages SET emailed=?, mail_error=? WHERE id=?')->execute([$MAIL_STATE, mb_substr($MAIL_ERR, 0, 200), $m['id']]);
  return $ok;
}

function public_profile(array $r): array {
  return ['id'=>$r['id'],'name'=>$r['name'],'headline'=>$r['headline'],'level'=>$r['level'],'avail'=>$r['avail'],
    'location'=>$r['location'],'mode'=>$r['mode'],'skills'=>json_decode($r['skills'] ?: '[]', true) ?: [],
    'education'=>$r['education'],'about'=>$r['about'],'links'=>['linkedin'=>$r['linkedin'],'site'=>$r['site']],'created'=>(int)$r['created']];
}
const LEVELS = ['Fresh graduate','0–2 years','2–5 years','5+ years'];
const MODES  = ['Remote','Hybrid','Onsite'];
const AVAILS = ['Immediately','Within 2 weeks','Within 1 month','Open to offers'];

function clean_profile(array $j): array {
  $d = ['name'=>s($j['name']??'',80),'email'=>s($j['email']??'',120),'headline'=>s($j['headline']??'',90),
    'level'=>s($j['level']??'',20),'avail'=>s($j['avail']??'',20),'location'=>s($j['location']??'',60),'mode'=>s($j['mode']??'',12),
    'education'=>s($j['education']??'',120),'about'=>s($j['about']??'',500),
    'linkedin'=>s($j['links']['linkedin']??'',200),'site'=>s($j['links']['site']??'',200)];
  $sk = []; foreach ((is_array($j['skills']??null)?$j['skills']:[]) as $x) { $x = s($x,30); if ($x!=='' && !in_array(mb_strtolower($x), array_map('mb_strtolower',$sk), true)) $sk[]=$x; if (count($sk)>=15) break; }
  $d['skills'] = $sk;
  if (mb_strlen($d['name'])<2) fail(422,'Enter your full name.');
  if (!valid_email($d['email'])) fail(422,'Enter a valid email.');
  if (mb_strlen($d['headline'])<3) fail(422,'Add a short headline.');
  if (!in_array($d['level'],LEVELS,true)) fail(422,'Choose your experience level.');
  if (!in_array($d['avail'],AVAILS,true)) $d['avail']='Immediately';
  if (!in_array($d['mode'],MODES,true)) $d['mode']='Remote';
  if (!$sk) fail(422,'Add at least one skill.');
  if (!valid_https($d['linkedin']) || !valid_https($d['site'])) fail(422,'Links must start with https://');
  if (empty($j['consent'])) fail(422,'Please accept the consent box.');
  return $d;
}
function load_owned(string $id, string $token): array {
  $st = db()->prepare('SELECT * FROM profiles WHERE id = ?'); $st->execute([s($id,32)]); $r = $st->fetch();
  if (!$r || !hash_equals($r['token_hash'], hash('sha256', $token))) { rate_limit('badkey', 20, 3600); fail(403, 'Invalid profile or key.'); }
  return $r;
}
require __DIR__ . '/_lib_lectures.php';
