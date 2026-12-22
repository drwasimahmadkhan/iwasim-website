<?php
// Helpers for the lectures feature (included by _bootstrap.php).
function files_dir(): string {
  global $CFG;
  $d = $CFG['files_dir'] ?? (dirname(__DIR__, 2) . '/talent-data/files');
  if (!is_dir($d)) { @mkdir($d, 0750, true); }
  if (!is_dir($d) || !is_writable($d)) { throw new RuntimeException('Files folder is not writable: ' . $d); }
  return $d;
}
// The lectures you already have on the site, added once. Edit or delete them in the admin panel.
function seed_once(PDO $pdo): void {
  // Older installs: point the built-in links at the clean, original URLs.
  foreach ([['/learn/transformers/Intro_Transformers/index.html','/Attention/Intro_Transformers/'],['/learn/transformers/Research_Papers/index.html','/Attention/Research_Papers/'],['/learn/transformers/','/Attention'],['/AIskp.html','/AIskp'],['/ai/ethics_ai.html','/ai/ethics_ai']] as $m) {
    $pdo->prepare("UPDATE resources SET url=? WHERE kind='link' AND url=?")->execute([$m[1],$m[0]]);
  }
  $c = $pdo->query("SELECT COUNT(*) FROM meta WHERE k='seed_lectures_v1'")->fetchColumn();
  if ((int)$c > 0) return;
  $items = [
    ['Attention Is All You Need: Learn Transformers', 'Interactive learning hub', '', ['Transformers','LLMs','Research'],
      [['Learning hub','/Attention'],['Slide deck','/Attention/Intro_Transformers/'],['Papers','/Attention/Research_Papers/']]],
    ['AI Unleashed: From User to Builder', 'Keynote presentation', '', ['Keynote','AI','Builders'],
      [['Slides','/AIskp']]],
    ['Ethics of AI: Power, promise and responsibility', 'Lecture', '', ['Ethics','AI','Responsible AI'],
      [['Slides','/ai/ethics_ai']]],
  ];
  $now = time(); $n = 0;
  foreach ($items as $it) {
    $id = bin2hex(random_bytes(8));
    $pdo->prepare('INSERT INTO lectures (id,title,event,venue,date,summary,tags,published,cover_file,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$id,$it[0],$it[1],'','',$it[2],json_encode($it[3]),1,'',$now - $n,$now - $n]);
    foreach ($it[4] as $r) {
      $pdo->prepare('INSERT INTO resources (id,lecture_id,label,kind,url,file,orig_name,ext,size,created) VALUES (?,?,?,?,?,?,?,?,?,?)')
          ->execute([bin2hex(random_bytes(8)),$id,$r[0],'link',$r[1],'','','',0,$now]);
    }
    $n++;
  }
  $pdo->prepare('INSERT INTO meta (k,v) VALUES (?,?)')->execute(['seed_lectures_v1','1']);
}
function admin_guard(): void {
  global $CFG;
  $tok = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
  if ($tok === '' || !hash_equals($CFG['admin_token'], $tok)) { sec_log('admin login failed'); rate_limit('adminfail', 10, 900); usleep(400000); fail(401, 'Unauthorized'); }
}
const SLIDE_EXT = ['pdf','pptx','ppt','ppsx','pps','odp','key'];
const IMG_EXT   = ['jpg','jpeg','png','webp'];
function ini_bytes(string $k): int {
  $v = trim((string)ini_get($k)); if ($v === '' || $v === '-1') return PHP_INT_MAX;
  $u = strtolower(substr($v, -1)); $n = (int)$v;
  return match ($u) { 'g' => $n << 30, 'm' => $n << 20, 'k' => $n << 10, default => $n };
}
function max_upload_bytes(): int {
  global $CFG;
  $post = ini_bytes('post_max_size'); $post = $post === PHP_INT_MAX ? $post : max(0, $post - 65536);
  return min((int)(($CFG['max_upload_mb'] ?? 60) * 1048576), ini_bytes('upload_max_filesize'), $post);
}
function link_ok(string $u): bool {   // https links, or a path inside this website
  return (bool)preg_match('~^(https://[^\s<>"\']{3,280}|/(?!/)[A-Za-z0-9_\-./%]{1,280})$~', $u);
}
function safe_orig_name(string $n): string {
  $n = (string)preg_replace('/[^A-Za-z0-9._ \-]+/', '_', basename($n));
  $n = mb_substr(trim($n), 0, 120);
  return $n === '' ? 'file' : $n;
}
function store_upload(array $f, array $allowedExt, int $maxBytes, bool $image): array {
  $e = $f['error'] ?? UPLOAD_ERR_NO_FILE;
  if ($e !== UPLOAD_ERR_OK) {
    fail(422, in_array($e, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
      ? 'File is bigger than the server allows (' . round(max_upload_bytes() / 1048576) . ' MB). Raise upload_max_filesize and post_max_size in cPanel > MultiPHP INI Editor.'
      : 'Upload failed. Please try again.');
  }
  if (!is_uploaded_file($f['tmp_name'])) fail(422, 'Upload failed.');
  if ($f['size'] <= 0 || $f['size'] > $maxBytes) fail(422, 'File is too large (max ' . round($maxBytes / 1048576) . ' MB).');
  $orig = safe_orig_name((string)$f['name']); $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
  if (!in_array($ext, $allowedExt, true)) fail(422, 'File type not allowed. Allowed: ' . implode(', ', $allowedExt) . '.');
  $h = (string)file_get_contents($f['tmp_name'], false, null, 0, 1024);
  if ($image) {
    $i = @getimagesize($f['tmp_name']);
    if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $i[0] > 8000 || $i[1] > 8000) fail(422, 'Not a valid image.');
  } elseif ($ext === 'pdf') {
    if (strpos($h, '%PDF-') === false) fail(422, 'This is not a real PDF file.');
  } elseif (in_array($ext, ['ppt','pps'], true)) {
    if (substr($h, 0, 4) !== "\xD0\xCF\x11\xE0") fail(422, 'This is not a real PowerPoint file.');
  } else {
    if (substr($h, 0, 2) !== 'PK') fail(422, 'This is not a real presentation file.');
  }
  $name = bin2hex(random_bytes(16)) . '.' . $ext; $dest = files_dir() . '/' . $name;
  if (!move_uploaded_file($f['tmp_name'], $dest)) fail(500, 'Could not save the file.');
  @chmod($dest, 0640);
  return ['file' => $name, 'orig' => $orig, 'ext' => $ext, 'size' => (int)$f['size']];
}
function drop_file(string $name): void {
  if ($name !== '' && preg_match('/^[a-f0-9]{32}\.[a-z0-9]{2,5}$/', $name)) @unlink(files_dir() . '/' . $name);
}
function lecture_out(array $l, array $res): array {
  return ['id'=>$l['id'],'title'=>$l['title'],'event'=>$l['event'],'venue'=>$l['venue'],'date'=>$l['date'],'summary'=>$l['summary'],
    'tags'=>json_decode($l['tags'] ?: '[]', true) ?: [],'published'=>(int)$l['published'] === 1,
    'cover'=>$l['cover_file'] !== '' ? '/api/file.php?c=' . $l['id'] . '&v=' . (int)$l['updated'] : null,
    'resources'=>array_map(static fn($r) => ['id'=>$r['id'],'label'=>$r['label'],'kind'=>$r['kind'],'url'=>$r['kind']==='link'?$r['url']:null,'ext'=>$r['ext'],'size'=>(int)$r['size'],'name'=>$r['orig_name']], $res)];
}
