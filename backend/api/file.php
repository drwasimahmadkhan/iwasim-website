<?php
// Serves uploaded slides and cover images from a folder outside the website. Only files of published lectures.
declare(strict_types=1);
$cfgFile = __DIR__ . '/config.php';
require __DIR__ . '/_bootstrap.php';   // sets JSON headers; replaced below for the file response
header_remove('Content-Type'); header_remove('Cache-Control');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET' && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') fail(405, 'Method not allowed');
$MIME = ['pdf'=>'application/pdf','pptx'=>'application/vnd.openxmlformats-officedocument.presentationml.presentation','ppt'=>'application/vnd.ms-powerpoint',
  'ppsx'=>'application/vnd.openxmlformats-officedocument.presentationml.slideshow','pps'=>'application/vnd.ms-powerpoint','odp'=>'application/vnd.oasis.opendocument.presentation',
  'key'=>'application/octet-stream','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp'];
$file = ''; $ext = ''; $name = 'file';
if (isset($_GET['r'])) {
  $st = db()->prepare('SELECT r.file,r.ext,r.orig_name FROM resources r JOIN lectures l ON l.id=r.lecture_id WHERE r.id=? AND r.kind=? AND l.published=1');
  $st->execute([s($_GET['r'], 32), 'file']); $r = $st->fetch();
  if ($r) { $file = $r['file']; $ext = $r['ext']; $name = $r['orig_name']; }
} elseif (isset($_GET['c'])) {
  $st = db()->prepare("SELECT cover_file FROM lectures WHERE id=? AND published=1 AND cover_file<>''"); $st->execute([s($_GET['c'], 32)]); $r = $st->fetch();
  if ($r) { $file = $r['cover_file']; $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION)); $name = 'cover.' . $ext; }
}
if ($file === '' || !preg_match('/^[a-f0-9]{32}\.[a-z0-9]{2,5}$/', $file) || !isset($MIME[$ext])) { header('Content-Type: application/json'); fail(404, 'Not found'); }
$path = files_dir() . '/' . $file;
if (!is_file($path)) { header('Content-Type: application/json'); fail(404, 'Not found'); }
$size = filesize($path); $inline = in_array($ext, ['pdf','jpg','jpeg','png','webp'], true) && !isset($_GET['dl']);
header('Content-Type: ' . $MIME[$ext]); header('X-Content-Type-Options: nosniff'); header('Accept-Ranges: bytes');
header('Cache-Control: public, max-age=300');
$dn = preg_replace('/[^A-Za-z0-9._ \-]+/', '_', $name);
header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . $dn . '"; filename*=UTF-8\'\'' . rawurlencode($dn));
$start = 0; $end = $size - 1;
if (isset($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'], $m) && ($m[1] !== '' || $m[2] !== '')) {
  if ($m[1] === '') { $start = max(0, $size - (int)$m[2]); } else { $start = (int)$m[1]; if ($m[2] !== '') $end = min($end, (int)$m[2]); }
  if ($start > $end || $start >= $size) { http_response_code(416); header('Content-Range: bytes */' . $size); exit; }
  http_response_code(206); header('Content-Range: bytes ' . $start . '-' . $end . '/' . $size);
}
header('Content-Length: ' . ($end - $start + 1));
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'HEAD') exit;
$fp = fopen($path, 'rb'); fseek($fp, $start); $left = $end - $start + 1;
while ($left > 0 && !feof($fp)) { $chunk = fread($fp, min(8192 * 8, $left)); if ($chunk === false) break; echo $chunk; $left -= strlen($chunk); flush(); }
fclose($fp);
