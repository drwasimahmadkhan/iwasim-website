<?php
/** Tells Bing and the other IndexNow engines about new or changed pages. The key file on the visitor's own site proves ownership. */
declare(strict_types=1);
require __DIR__ . '/_guard.php';

$in = input();
$who = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
limit('visitor_min', $who); limit('visitor_day', $who);
$key = (string) ($in['key'] ?? ''); $urls = $in['urls'] ?? [];
if (!preg_match('/^[A-Za-z0-9-]{8,128}$/', $key)) fail('bad_key');
if (!is_array($urls) || !$urls || count($urls) > 200) fail('bad_urls');
$host = null; $list = [];
foreach ($urls as $u) {
    $h = is_string($u) ? strtolower((string) parse_url($u, PHP_URL_HOST)) : '';
    if ($h === '' || !preg_match('~^https?://~i', $u) || strlen($u) > 2048) fail('bad_urls');
    $host ??= $h;
    if ($h !== $host) fail('one_host_only');
    $list[] = $u;
}
$ch = curl_init('https://api.indexnow.org/indexnow');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_PROXY => cfg()['proxy'] ?? '', CURLOPT_USERAGENT => UA,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
    CURLOPT_POSTFIELDS => json_encode(['host' => $host, 'key' => $key, 'keyLocation' => "https://$host/$key.txt", 'urlList' => $list], JSON_UNESCAPED_SLASHES)]);
$r = curl_exec($ch); $st = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
if ($r === false) fail('provider_unreachable', 502);
out(['ok' => $st === 200 || $st === 202, 'status' => $st, 'sent' => count($list)]);
