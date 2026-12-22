<?php
// Admin: create / edit / publish / delete lectures, add slide files or links, set cover image.
require __DIR__ . '/_bootstrap.php';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET'; $action = $_GET['action'] ?? '';
check_origin($method === 'POST' && in_array($action, ['resource_upload', 'cover_upload'], true));
admin_guard();
if ($method === 'POST' && empty($_POST) && empty($_FILES) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0 && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') === 0)
  fail(413, 'File is bigger than the server allows (' . round(max_upload_bytes() / 1048576) . ' MB). Raise upload_max_filesize and post_max_size in cPanel > MultiPHP INI Editor.');

function res_for(string $lid): array { $st = db()->prepare('SELECT * FROM resources WHERE lecture_id=? ORDER BY created, id'); $st->execute([$lid]); return $st->fetchAll(); }
function one(string $id): array { $st = db()->prepare('SELECT * FROM lectures WHERE id=?'); $st->execute([$id]); $l = $st->fetch(); if (!$l) fail(404, 'Lecture not found'); return $l; }

if ($method === 'GET' && $action === 'list') {
  $ls = db()->query("SELECT * FROM lectures ORDER BY CASE WHEN date='' THEN 1 ELSE 0 END, date DESC, created DESC LIMIT 500")->fetchAll();
  out(['lectures' => array_map(static fn($l) => lecture_out($l, res_for($l['id'])), $ls), 'max_upload_mb' => round(max_upload_bytes() / 1048576, 1)]);
}
if ($method !== 'POST') fail(405, 'Method not allowed');

if ($action === 'resource_upload' || $action === 'cover_upload') {
  $l = one(s($_POST['lecture_id'] ?? '', 32));
  if (empty($_FILES['file'])) fail(422, 'Choose a file first.');
  if ($action === 'cover_upload') {
    $u = store_upload($_FILES['file'], IMG_EXT, 4 * 1048576, true);
    drop_file($l['cover_file']);
    db()->prepare('UPDATE lectures SET cover_file=?, updated=? WHERE id=?')->execute([$u['file'], time(), $l['id']]); sec_log('cover set ' . $l['id']); out(['ok' => true]);
  }
  $label = s($_POST['label'] ?? '', 120);
  $u = store_upload($_FILES['file'], SLIDE_EXT, max_upload_bytes(), false);
  if ($label === '') $label = pathinfo($u['orig'], PATHINFO_FILENAME);
  db()->prepare('INSERT INTO resources (id,lecture_id,label,kind,url,file,orig_name,ext,size,created) VALUES (?,?,?,?,?,?,?,?,?,?)')
    ->execute([bin2hex(random_bytes(8)), $l['id'], $label, 'file', '', $u['file'], $u['orig'], $u['ext'], $u['size'], time()]);
  sec_log('upload ' . $l['id'] . ' ' . $u['ext'] . ' ' . $u['size']); out(['ok' => true]);
}

$j = body();
if ($action === 'save') {
  $title = s($j['title'] ?? '', 160); if (mb_strlen($title) < 3) fail(422, 'Add a title (3+ characters).');
  $date = s($j['date'] ?? '', 10); if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail(422, 'Date must look like 2026-12-31.');
  $tags = []; foreach ((is_array($j['tags'] ?? null) ? $j['tags'] : []) as $t) { $t = s($t, 30); if ($t !== '' && count($tags) < 8 && !in_array($t, $tags, true)) $tags[] = $t; }
  $d = [$title, s($j['event'] ?? '', 160), s($j['venue'] ?? '', 120), $date, s($j['summary'] ?? '', 600), json_encode($tags, JSON_UNESCAPED_UNICODE), !empty($j['published']) ? 1 : 0];
  $id = s($j['id'] ?? '', 32);
  if ($id !== '') { one($id); db()->prepare('UPDATE lectures SET title=?,event=?,venue=?,date=?,summary=?,tags=?,published=?,updated=? WHERE id=?')->execute(array_merge($d, [time(), $id])); }
  else { $id = bin2hex(random_bytes(8)); db()->prepare("INSERT INTO lectures (id,title,event,venue,date,summary,tags,published,cover_file,created,updated) VALUES (?,?,?,?,?,?,?,?,'',?,?)")->execute(array_merge([$id], $d, [time(), time()])); }
  sec_log('lecture save ' . $id); out(['ok' => true, 'id' => $id]);
}
if ($action === 'delete') {
  $l = one(s($j['id'] ?? '', 32));
  $files = array_map(fn($r) => $r['file'], res_for($l['id'])); $files[] = $l['cover_file'];
  in_tx(function () use ($l) { db()->prepare('DELETE FROM resources WHERE lecture_id=?')->execute([$l['id']]); db()->prepare('DELETE FROM lectures WHERE id=?')->execute([$l['id']]); });
  foreach ($files as $f) drop_file($f);   // files go only after the database change is committed
  sec_log('lecture delete ' . $l['id']); out(['ok' => true]);
}
if ($action === 'resource_link') {
  $l = one(s($j['lecture_id'] ?? '', 32)); $label = s($j['label'] ?? '', 120); $url = s($j['url'] ?? '', 300);
  if ($label === '') fail(422, 'Add a label, for example "Slides".');
  if (!link_ok($url)) fail(422, 'Link must start with https:// (or a page on this site like /AIskp).');
  db()->prepare('INSERT INTO resources (id,lecture_id,label,kind,url,file,orig_name,ext,size,created) VALUES (?,?,?,?,?,?,?,?,?,?)')->execute([bin2hex(random_bytes(8)), $l['id'], $label, 'link', $url, '', '', '', 0, time()]);
  out(['ok' => true]);
}
if ($action === 'resource_delete') {
  $st = db()->prepare('SELECT * FROM resources WHERE id=?'); $st->execute([s($j['id'] ?? '', 32)]); $r = $st->fetch(); if (!$r) fail(404, 'Not found');
  db()->prepare('DELETE FROM resources WHERE id=?')->execute([$r['id']]); drop_file($r['file']); sec_log('resource delete ' . $r['id']); out(['ok' => true]);
}
fail(404, 'Unknown action');
