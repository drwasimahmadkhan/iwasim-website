<?php
/** Reads one public page for the analyser: follows redirects itself so that every hop is checked. */
declare(strict_types=1);
require __DIR__ . '/_guard.php';

$in = input();
$head = ($in['mode'] ?? 'page') === 'head';
$url = (string) ($in['url'] ?? '');
$who = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
limit('visitor_min', $who); limit('visitor_day', $who); limit('all_hour', 'all');
if (!function_exists('curl_init')) fail('no_curl', 500);
slot();
ignore_user_abort(false);
set_time_limit(45);

$hops = []; $t0 = microtime(true); $res = null; $deadline = $t0 + 25;
for ($i = 0; $i <= 8; $i++) {
    $c = check_url($url, $i > 0);
    if (is_string($c)) fail($c, 200, ['redirects' => $hops, 'final_url' => $url]);
    [$url, $host, $port, $ip] = $c;
    if ($w = hit('target_min', $host)) { header('Retry-After: ' . $w); fail('target_limited', 429, ['retry_after' => $w]); }
    $res = one($url, $host, $port, $ip, $head, max(2, (int) ceil($deadline - microtime(true))));
    if ($res['error']) fail($res['error'], 200, ['redirects' => $hops, 'final_url' => $url, 'detail' => $res['detail']]);
    $loc = $res['headers']['location'] ?? '';
    if ($res['status'] >= 300 && $res['status'] < 400 && $res['status'] !== 304 && $loc !== '') {
        $hops[] = ['url' => $url, 'status' => $res['status']];
        if ($i === 8) fail('too_many_redirects', 200, ['redirects' => $hops, 'final_url' => $url]);
        $url = absolute($url, $loc);
        foreach ($hops as $h) if ($h['url'] === $url && $i > 2) fail('redirect_loop', 200, ['redirects' => $hops, 'final_url' => $url]);
        continue;
    }
    break;
}
out(['ok' => true, 'final_url' => $url, 'status' => $res['status'], 'redirects' => $hops, 'headers' => $res['headers'],
     'type' => $res['type'], 'bytes' => $res['bytes'], 'truncated' => $res['truncated'], 'ttfb_ms' => $res['ttfb'], 'time_ms' => (int) round((microtime(true) - $t0) * 1000),
     'body' => $res['body']]);

function one(string $url, string $host, int $port, string $ip, bool $head, int $timeout): array {
    $h = []; $body = ''; $cut = false; $skip = false;
    $ch = curl_init($url);
    $o = [
        CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => min(8, $timeout), CURLOPT_TIMEOUT => min(15, $timeout),
        CURLOPT_USERAGENT => UA, CURLOPT_ENCODING => '', CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => ['Accept: text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5', 'Accept-Language: en,ur;q=0.7,*;q=0.3'],
        CURLOPT_NOBODY => $head, CURLOPT_PROXY => cfg()['proxy'] ?? '',
        CURLOPT_HEADERFUNCTION => function ($c, string $l) use (&$h, &$skip): int {
            if (preg_match('~^HTTP/\S+ ~', $l)) { $h = []; return strlen($l); }
            if (str_contains($l, ':')) {
                [$k, $v] = explode(':', $l, 2); $k = strtolower(trim($k)); $v = substr(trim($v), 0, 2000);
                if ($k !== 'set-cookie') $h[$k] = isset($h[$k]) && $k !== 'location' ? $h[$k] . ', ' . $v : $v;
                if ($k === 'content-type' && !preg_match('~^(text/|application/(xhtml|xml|rss|atom|json|ld\+json|javascript))~i', $v)) $skip = true;
            }
            return strlen($l);
        },
        CURLOPT_WRITEFUNCTION => function ($c, string $d) use (&$body, &$cut, &$skip): int {
            if ($skip) return -1;                                   // pictures, archives and so on: headers are enough
            if (strlen($body) + strlen($d) > MAX_BYTES) { $body .= substr($d, 0, MAX_BYTES - strlen($body)); $cut = true; return -1; }
            $body .= $d; return strlen($d);
        },
    ];
    // The connection goes to the address that was just checked, so a second DNS answer can't redirect it inside.
    if ($ip !== '' && $ip !== $host && empty(cfg()['proxy'])) $o[CURLOPT_RESOLVE] = ["$host:$port:$ip"];
    curl_setopt_array($ch, $o);
    curl_exec($ch);
    $no = curl_errno($ch); $st = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $ttfb = (int) round(max(0, curl_getinfo($ch, CURLINFO_STARTTRANSFER_TIME) - curl_getinfo($ch, CURLINFO_PRETRANSFER_TIME)) * 1000);
    $err = null;
    if ($no && !($no === CURLE_WRITE_ERROR && ($cut || $skip))) {
        $err = match (true) {
            in_array($no, [35, 51, 53, 58, 59, 60, 66, 77, 83, 90, 91], true) => 'tls', $no === 28 => 'timeout', $no === 6 => 'dns', $no === 7 => 'refused', default => 'network' };
    } elseif (!$st) $err = 'network';
    $type = strtolower(trim(explode(';', $h['content-type'] ?? '')[0]));
    $bytes = strlen($body);
    return ['error' => $err, 'detail' => $err ? 'curl ' . $no : '', 'status' => $st, 'headers' => $h, 'type' => $type, 'bytes' => $bytes,
            'truncated' => $cut, 'ttfb' => $ttfb, 'body' => $skip ? '' : utf8($body, $h['content-type'] ?? '')];
}

function utf8(string $s, string $ct): string {
    if ($s === '') return '';
    $cs = preg_match('/charset=["\']?([\w-]+)/i', $ct, $m) ? $m[1] : (preg_match('/<meta[^>]+charset=["\']?([\w-]+)/i', substr($s, 0, 4096), $m) ? $m[1] : 'utf-8');
    if (strcasecmp($cs, 'utf-8') === 0 || strcasecmp($cs, 'utf8') === 0) return $s;
    $r = @iconv($cs, 'UTF-8//IGNORE', $s);
    return $r === false || $r === '' ? $s : $r;
}

function absolute(string $base, string $loc): string {
    $loc = trim(explode('#', $loc)[0]);
    if (preg_match('~^[a-z][a-z0-9+.-]*:~i', $loc)) return $loc;
    $p = parse_url($base); $root = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    if (str_starts_with($loc, '//')) return $p['scheme'] . ':' . $loc;
    if (str_starts_with($loc, '?')) return $root . ($p['path'] ?? '/') . $loc;
    $path = str_starts_with($loc, '/') ? $loc : preg_replace('~[^/]*$~', '', $p['path'] ?? '/') . $loc;
    [$path, $q] = array_pad(explode('?', $path, 2), 2, null);
    $seg = [];
    foreach (explode('/', $path) as $s) { if ($s === '..') { if (count($seg) > 1) array_pop($seg); } elseif ($s !== '.') $seg[] = $s; }
    return $root . (implode('/', $seg) ?: '/') . ($q !== null ? '?' . $q : '');
}
