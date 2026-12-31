<?php
/**
 * Passes a visitor's own request to DataForSEO with the visitor's own login. DataForSEO doesn't answer browsers
 * directly, so this file stands in between. The login is used for that one call and is never stored or logged.
 */
declare(strict_types=1);
require __DIR__ . '/_guard.php';

const PATHS = [
    'balance'     => ['GET',  '/v3/appendix/user_data'],
    'volume'      => ['POST', '/v3/keywords_data/google_ads/search_volume/live'],
    'suggestions' => ['POST', '/v3/dataforseo_labs/google/keyword_suggestions/live'],
    'ranked'      => ['POST', '/v3/dataforseo_labs/google/ranked_keywords/live'],
    'serp'        => ['POST', '/v3/serp/google/organic/live/advanced'],
    'bl_summary'  => ['POST', '/v3/backlinks/summary/live'],
    'bl_list'     => ['POST', '/v3/backlinks/backlinks/live'],
    'bl_domains'  => ['POST', '/v3/backlinks/referring_domains/live'],
];
$in = input();
$who = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
limit('visitor_min', $who); limit('all_hour', 'all');
$p = PATHS[(string) ($in['call'] ?? '')] ?? null;
if (!$p) fail('bad_call');
$login = (string) ($in['login'] ?? ''); $pass = (string) ($in['password'] ?? '');
if ($login === '' || $pass === '' || strlen($login . $pass) > 300 || preg_match('/[\x00-\x1f:]/', $login)) fail('no_key', 401);
$task = $in['task'] ?? null;
if ($p[0] === 'POST' && (!is_array($task) || array_is_list($task))) fail('bad_task');
slot();
$ch = curl_init('https://api.dataforseo.com' . $p[1]);
$o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 40, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROXY => cfg()['proxy'] ?? '',
      CURLOPT_USERPWD => $login . ':' . $pass, CURLOPT_HTTPAUTH => CURLAUTH_BASIC, CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_ENCODING => ''];
if ($p[0] === 'POST') $o[CURLOPT_POSTFIELDS] = json_encode([$task], JSON_UNESCAPED_UNICODE); // one task per call, so one charge per press
curl_setopt_array($ch, $o);
$r = curl_exec($ch); $st = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
if ($r === false) fail('provider_unreachable', 502);
$d = json_decode((string) $r, true);
if ($st === 401) fail('bad_key', 401);
if (!is_array($d)) fail('provider_error', 502, ['status' => $st]);
out(['ok' => $st < 400, 'status' => $st, 'data' => $d]);
