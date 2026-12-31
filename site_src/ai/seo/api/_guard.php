<?php
/**
 * Shared guard for the three small endpoints: same-origin POST only, JSON in and out,
 * rate limits per visitor / per target site / in total, and public-address checks.
 */
declare(strict_types=1);

const UA = 'Mozilla/5.0 (compatible; iWasimSEO/1.0; +https://iwasim.com/ai/seo/)';
const MAX_BYTES = 3145728;   // 3 MB of decoded body
const LIMITS = [             // [requests, seconds]
    'visitor_min'  => [180, 60],
    'visitor_day'  => [2500, 86400],
    'target_min'   => [120, 60],
    'all_hour'     => [6000, 3600],
];
const SLOTS = 8;             // fetches running at the same time

/** Optional file for local development only. It is never deployed. */
function cfg(): array {
    static $c = null;
    if ($c === null) { $f = __DIR__ . '/config.local.php'; $c = is_file($f) ? (array) require $f : []; }
    return $c;
}

function out(array $d, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex');
    echo json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function fail(string $code, int $http = 400, array $more = []): never { out(['ok' => false, 'error' => $code] + $more, $http); }

function input(): array {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); fail('post_only', 405); }
    // Only pages of this site may call the endpoint: other sites can't send this content type without a CORS yes.
    if (stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) fail('json_only', 415);
    $site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
    if ($site !== '' && $site !== 'same-origin') fail('same_origin_only', 403);
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $p = parse_url($origin);
        $h = strtolower(($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : ''));
        if ($h !== strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''))) fail('same_origin_only', 403);
    } elseif ($site === '') fail('same_origin_only', 403);
    $raw = file_get_contents('php://input', false, null, 0, 262145);
    if ($raw === false || strlen($raw) > 262144) fail('too_large', 413);
    $d = json_decode($raw, true);
    if (!is_array($d)) fail('bad_json');
    return $d;
}

function store(): string {
    static $d = null;
    if ($d === null) {
        $d = rtrim(sys_get_temp_dir(), '/') . '/iwseo-' . substr(hash('sha256', __DIR__), 0, 12);
        if (!is_dir($d)) @mkdir($d, 0700, true);
        if (!is_dir($d) || !is_writable($d)) fail('limits_unavailable', 503); // no counters, no crawling
    }
    return $d;
}

/** Fixed-window counter. Returns 0 when allowed, or the seconds to wait. */
function hit(string $name, string $who): int {
    [$max, $sec] = LIMITS[$name];
    $now = time(); $win = intdiv($now, $sec);
    // The visitor's address is hashed with the date, so no address is written to disk.
    $file = store() . '/' . $name . '-' . substr(hash('sha256', $who . '|' . gmdate('Y-m-d') . '|' . __DIR__), 0, 24);
    $fh = @fopen($file, 'c+');
    if (!$fh || !flock($fh, LOCK_EX)) fail('limits_unavailable', 503);
    $p = explode(' ', (string) stream_get_contents($fh));
    $n = (isset($p[1]) && (int) $p[0] === $win) ? (int) $p[1] : 0;
    $wait = 0;
    if ($n >= $max) $wait = max(1, ($win + 1) * $sec - $now);
    else { ftruncate($fh, 0); rewind($fh); fwrite($fh, $win . ' ' . ($n + 1)); }
    flock($fh, LOCK_UN); fclose($fh);
    if (random_int(1, 400) === 1) foreach (glob(store() . '/*') ?: [] as $f) if (@filemtime($f) < $now - 172800) @unlink($f);
    return $wait;
}

function limit(string $name, string $who): void {
    if ($w = hit($name, $who)) { header('Retry-After: ' . $w); fail('rate_limited', 429, ['retry_after' => $w, 'limit' => $name]); }
}

/** Holds one of a few slots for the life of the request. */
function slot(): void {
    static $held = null;
    for ($t = 0; $t < 20; $t++) {
        for ($i = 0; $i < SLOTS; $i++) {
            $fh = @fopen(store() . "/slot-$i", 'c');
            if ($fh && flock($fh, LOCK_EX | LOCK_NB)) { $held = $fh; return; }
            if ($fh) fclose($fh);
        }
        usleep(250000);
    }
    header('Retry-After: 3'); fail('busy', 503, ['retry_after' => 3]);
}

function public_ip(string $ip): bool {
    $n = ip2long($ip);
    if ($n === false) return false; // IPv4 only: IPv6 is switched off for outgoing requests
    foreach (['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24',
              '192.88.99.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/4','240.0.0.0/4'] as $c) {
        [$net, $bits] = explode('/', $c);
        $mask = (-1 << (32 - (int) $bits)) & 0xFFFFFFFF;
        if (($n & $mask) === (ip2long($net) & $mask)) return false;
    }
    return true;
}

/** Checks an address and returns [url, host, port, ip]. Any problem ends the request or, when $soft, returns the error code. */
function check_url(string $url, bool $soft = false): array|string {
    $bad = fn(string $e) => $soft ? $e : fail($e);
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) return $bad('bad_url');
    $p = parse_url($url);
    if (!$p || empty($p['host']) || isset($p['user']) || isset($p['pass'])) return $bad('bad_url');
    $scheme = strtolower($p['scheme'] ?? '');
    if ($scheme !== 'http' && $scheme !== 'https') return $bad('bad_scheme');
    $host = strtolower(rtrim($p['host'], '.'));
    $port = $p['port'] ?? ($scheme === 'https' ? 443 : 80);
    $dev = in_array($host . ':' . $port, cfg()['allow_hosts'] ?? [], true); // local test sites
    if (!$dev) {
        if (function_exists('idn_to_ascii') && preg_match('/[^\x20-\x7e]/', $host)) $host = strtolower((string) idn_to_ascii($host, 0, INTL_IDNA_VARIANT_UTS46));
        // A real public name only: no IP addresses in any notation, no single-label or internal names.
        if (!preg_match('/^(?=.{4,253}$)([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)+(xn--[a-z0-9-]{2,59}|[a-z]{2,63})$/', $host)) return $bad('bad_host');
        if (preg_match('/(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/', $host)) return $bad('bad_host');
        if (!($scheme === 'https' && $port === 443) && !($scheme === 'http' && $port === 80)) return $bad('bad_port');
    }
    $ip = '';
    if ($dev) $ip = $host;
    elseif (empty(cfg()['proxy'])) {
        $ips = gethostbynamel($host);
        if (!$ips) return $bad('dns');
        foreach ($ips as $i) if (!public_ip($i)) return $bad('private_address');
        $ip = $ips[0];
    }
    $clean = $scheme . '://' . $host . (isset($p['port']) && $dev ? ':' . $port : '') . ($p['path'] ?? '/') . (isset($p['query']) ? '?' . $p['query'] : '');
    $clean = preg_replace_callback('/[^\x21-\x7e]/', fn($m) => rawurlencode($m[0]), $clean);
    return [$clean, $host, $port, $ip];
}
