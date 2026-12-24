<?php
/**
 * iwasim.com — simple human check (no external keys).
 *  - Math question token signed with a server-side secret (HMAC)
 *  - Token expires after 15 minutes, must be at least 2 seconds old, single use
 *  - Rate limit: max 20 inquiries per IP per hour (a whole class can share one campus connection)
 *  - Requests from other websites (Origin header) are refused
 */

if (!function_exists('hc_data_dir')) {

function hc_data_dir(): string
{
    $dir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $deny = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($deny)) {
        @file_put_contents($deny, "Require all denied\nDeny from all\nOptions -Indexes\n");
    }
    return $dir;
}

function hc_secret(): string
{
    $file = hc_data_dir() . DIRECTORY_SEPARATOR . '.hc_secret';
    $s = is_file($file) ? trim((string) @file_get_contents($file)) : '';
    if (strlen($s) < 32) {
        $s = bin2hex(random_bytes(32));
        @file_put_contents($file, $s, LOCK_EX);
        @chmod($file, 0600);
    }
    return $s;
}

function hc_b64(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

/** Create a new question + signed token. */
function hc_issue(): array
{
    $a = random_int(2, 9);
    $b = random_int(1, 9);
    $iat = time();
    $nonce = hc_b64(random_bytes(9));
    $sig = hc_b64(hash_hmac('sha256', ($a + $b) . '|' . $iat . '|' . $nonce, hc_secret(), true));
    return ['q' => $a . ' + ' . $b, 'token' => $iat . '.' . $nonce . '.' . $sig];
}

function hc_fail(int $code, string $msg): void
{
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg]);
    exit;
}

function hc_client_ip(): string
{
    $ra = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    // The site is behind Cloudflare. Without this, unrelated visitors share one rate limit.
    // The header is trusted only when the connection really comes from Cloudflare.
    $cf = (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '');
    return filter_var($cf, FILTER_VALIDATE_IP) && hc_is_cloudflare($ra) ? $cf : $ra;
}

/** Published ranges: https://www.cloudflare.com/ips/ */
function hc_is_cloudflare(string $ip): bool
{
    $bin = @inet_pton($ip);
    if ($bin === false) {
        return false;
    }
    foreach ([
        '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
        '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
        '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
        '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
        '2a06:98c0::/29', '2c0f:f248::/32',
    ] as $range) {
        [$net, $bits] = explode('/', $range);
        $net = inet_pton($net);
        if (strlen($net) !== strlen($bin)) {
            continue;
        }
        $full = intdiv((int) $bits, 8);
        $rest = (int) $bits % 8;
        if (substr($bin, 0, $full) !== substr($net, 0, $full)) {
            continue;
        }
        if ($rest === 0 || (ord($bin[$full]) >> (8 - $rest)) === (ord($net[$full]) >> (8 - $rest))) {
            return true;
        }
    }
    return false;
}

/** Rate limit: $max requests per $window seconds per IP. */
function hc_rate_limit(int $max = 5, int $window = 3600): void
{
    $file = hc_data_dir() . DIRECTORY_SEPARATOR . 'ratelimit.json';
    $fp = @fopen($file, 'c+');
    if (!$fp) {
        return;
    }
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $all = json_decode($raw ?: '{}', true);
    if (!is_array($all)) {
        $all = [];
    }
    $now = time();
    $key = hash('sha256', hc_client_ip() . '|' . hc_secret());
    foreach ($all as $k => $times) {
        $all[$k] = array_values(array_filter((array) $times, function ($t) use ($now, $window) { return $t > $now - $window; }));
        if (!$all[$k]) {
            unset($all[$k]);
        }
    }
    $mine = $all[$key] ?? [];
    $blocked = count($mine) >= $max;
    if (!$blocked) {
        $mine[] = $now;
        $all[$key] = $mine;
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($all));
    flock($fp, LOCK_UN);
    fclose($fp);
    if ($blocked) {
        hc_fail(429, 'Too many inquiries from your connection. Please try again in an hour.');
    }
}

/** Remember used tokens so each one works only once. */
function hc_mark_used(string $nonce, int $iat): bool
{
    $file = hc_data_dir() . DIRECTORY_SEPARATOR . 'hc_used.json';
    $fp = @fopen($file, 'c+');
    if (!$fp) {
        return true;
    }
    flock($fp, LOCK_EX);
    $used = json_decode(stream_get_contents($fp) ?: '{}', true);
    if (!is_array($used)) {
        $used = [];
    }
    $now = time();
    foreach ($used as $n => $t) {
        if ($t < $now - 1800) {
            unset($used[$n]);
        }
    }
    $fresh = !isset($used[$nonce]);
    if ($fresh) {
        $used[$nonce] = $iat;
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($used));
    flock($fp, LOCK_UN);
    fclose($fp);
    return $fresh;
}

/** Call from inquire.php after the JSON body is parsed into $data. */
function hc_guard(array $data): void
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && !preg_match('~^https?://(www\.)?iwasim\.com$~i', $origin)) {
        hc_fail(403, 'Request not allowed.');
    }

    $token = trim((string) ($data['hc_token'] ?? ''));
    $answer = trim((string) ($data['hc_answer'] ?? ''));
    $parts = explode('.', $token);
    if (count($parts) !== 3 || $answer === '' || !ctype_digit($answer)) {
        hc_fail(400, 'Please complete the quick human check.');
    }
    [$iat, $nonce, $sig] = $parts;
    $iat = (int) $iat;
    $age = time() - $iat;
    if ($age > 900) {
        hc_fail(400, 'The human check expired. Please try again.');
    }
    if ($age < 2) {
        hc_fail(400, 'Please try again.');
    }
    $expect = hc_b64(hash_hmac('sha256', ((int) $answer) . '|' . $iat . '|' . $nonce, hc_secret(), true));
    if (!hash_equals($expect, $sig)) {
        hc_fail(400, 'Wrong answer to the human check. Please try again.');
    }
    if (!hc_mark_used($nonce, $iat)) {
        hc_fail(400, 'Please try again.');
    }

    hc_rate_limit(20, 3600);
}

}