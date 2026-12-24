<?php
require __DIR__ . '/_bootstrap.php';
check_origin();
$tok = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
if ($tok === '' || !hash_equals($CFG['admin_token'], $tok)) { sec_log('admin login failed'); rate_limit('adminfail', 10, 900); usleep(400000); fail(401, 'Unauthorized'); }
$action = $_GET['action'] ?? ''; $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET' && $action === 'export') {   // backup: everything except the secret key hashes
  $rows = db()->query('SELECT id,status,name,email,headline,level,avail,location,mode,skills,education,about,linkedin,site,created,updated FROM profiles ORDER BY created')->fetchAll();
  $msgs = db()->query('SELECT id,profile_id,from_name,company,from_email,role,body,created FROM messages ORDER BY created')->fetchAll();
  sec_log('admin export'); out(['exported'=>time(),'profiles'=>$rows,'messages'=>$msgs]);
}

if ($method === 'GET' && $action === 'list') {
  $f = $_GET['status'] ?? 'pending';
  $q = "SELECT p.id,p.name,p.email,p.headline,p.level,p.avail,p.location,p.mode,p.skills,p.education,p.about,p.linkedin,p.site,p.status,p.created,p.updated,
        (SELECT COUNT(*) FROM messages m WHERE m.profile_id=p.id) AS msgs FROM profiles p";
  $args = [];
  if (in_array($f, ['pending','approved','rejected'], true)) { $q .= ' WHERE p.status=?'; $args[] = $f; }
  $st = db()->prepare($q . " ORDER BY CASE WHEN p.status='pending' THEN 0 ELSE 1 END, p.created DESC LIMIT 300"); $st->execute($args);
  $rows = $st->fetchAll(); foreach ($rows as &$r) { $r['skills'] = json_decode($r['skills'] ?: '[]', true) ?: []; $r['msgs'] = (int)$r['msgs']; }
  $c = db()->query("SELECT status, COUNT(*) n FROM profiles GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
  out(['profiles'=>$rows,'counts'=>['pending'=>(int)($c['pending']??0),'approved'=>(int)($c['approved']??0),'rejected'=>(int)($c['rejected']??0)]]);
}
if ($method === 'GET' && $action === 'messages') {
  $rows = db()->query('SELECT m.id,m.from_name,m.company,m.from_email,m.role,m.body,m.created,m.emailed,m.mail_error,p.name AS to_name,p.email AS to_email
    FROM messages m JOIN profiles p ON p.id=m.profile_id ORDER BY m.created DESC LIMIT 300')->fetchAll();
  foreach ($rows as &$r) { $r['created'] = (int)$r['created']; $r['emailed'] = $r['emailed'] === null ? null : (int)$r['emailed']; }
  out(['messages'=>$rows]);
}
if ($method === 'GET' && $action === 'inquiries') {   // "Connect with me" form, saved by inquire.php
  $dir = dirname(__DIR__) . '/data'; $file = $dir . '/inquiries.json'; $rows = []; $problem = '';
  if (!is_dir($dir) || !is_writable($dir)) $problem = 'The server cannot save messages: the "data" folder is missing or not writable.';
  elseif (is_file($file)) {
    $rows = json_decode((string)@file_get_contents($file), true);
    if (!is_array($rows)) { $rows = []; $problem = 'data/inquiries.json could not be read. The messages are still in data/inquiries.csv.'; }
    elseif (!is_writable($file)) $problem = 'The server cannot save new messages: data/inquiries.json is not writable.';
  }
  $keep = array_flip(['id','created_at','full_name','email','phone','audience','organization','preferred_date','preferred_time','mode','message']);
  $rows = array_values(array_filter($rows, 'is_array'));
  out(['total'=>count($rows),'problem'=>$problem,'inquiries'=>array_map(static fn($r) => array_map(static fn($v) => is_scalar($v) ? (string)$v : '', array_intersect_key($r, $keep)), array_slice(array_reverse($rows), 0, 300))]);
}
if ($method === 'GET' && $action === 'mail') {   // the password itself is never sent back
  $c = setting_get('mail'); out(['connected'=>(bool)$c,'user'=>$c['user']??'','host'=>$c['host']??'','port'=>(int)($c['port']??0)]);
}
if ($method === 'POST' && in_array($action, ['mail_save','mail_off','resend'], true)) {
  $j = body();
  if ($action === 'mail_off') { setting_set('mail', null); sec_log('mail account removed'); out(['ok'=>true]); }
  if ($action === 'mail_save') {
    $u = s($j['user']??'',120); $pw = is_string($j['pass']??null) ? trim($j['pass']) : ''; $h = strtolower(s($j['host']??'',120)) ?: 'smtp.gmail.com'; $port = (int)($j['port']??0) ?: 465;
    if (!valid_email($u)) fail(422,'Enter a valid email address.');
    if (!preg_match('/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/', $h)) fail(422,'Enter a valid mail server name.');
    if (!in_array($port, [465,587], true)) fail(422,'Port must be 465 or 587.');
    if ($h === 'smtp.gmail.com') $pw = preg_replace('/\s+/', '', $pw);   // Google shows app passwords in groups of four
    if ($pw === '' || strlen($pw) > 200) fail(422,'Enter the app password.');
    $c = ['host'=>$h,'port'=>$port,'user'=>$u,'pass'=>$pw];
    $err = smtp_send($c, $u, 'Test email from your website', "Your website can now send email through this account.\n\nRecruiter messages to candidates will be sent from here.\n");
    if ($err !== '') fail(422, 'Not saved. ' . $err);
    setting_set('mail', $c); sec_log('mail account set'); out(['ok'=>true]);
  }
  $st = db()->prepare('SELECT * FROM messages WHERE id=?'); $st->execute([s($j['id']??'',32)]); $m = $st->fetch(); if (!$m) fail(404,'Message not found');
  $st = db()->prepare('SELECT name,email FROM profiles WHERE id=?'); $st->execute([$m['profile_id']]); $p = $st->fetch(); if (!$p) fail(404,'Profile not found');
  if (!email_candidate($m, $p)) fail(502, $MAIL_ERR ?: 'Could not send.');
  out(['ok'=>true,'state'=>$MAIL_STATE]);
}
if ($method === 'POST') {
  $j = body(); $id = s($j['id']??'',32);
  $st = db()->prepare('SELECT id,name,email,status FROM profiles WHERE id=?'); $st->execute([$id]); $p = $st->fetch();
  if (!$p) fail(404, 'Profile not found');
  if ($action === 'approve') { sec_log('approve ' . $id);
    db()->prepare("UPDATE profiles SET status='approved' WHERE id=?")->execute([$id]);
    if ($p['status'] !== 'approved') send_mail($p['email'], 'Your profile is now live', "Hello {$p['name']},\n\nYour profile has been approved and recruiters can now find you. If a recruiter writes to you, the message will arrive by email.\n\n" . $CFG['site_name'] . "\n");
    out(['ok'=>true]);
  }
  if ($action === 'reject') { db()->prepare("UPDATE profiles SET status='rejected' WHERE id=?")->execute([$id]); out(['ok'=>true]); }
  if ($action === 'delete') { sec_log('delete ' . $id); in_tx(function () use ($id) { db()->prepare('DELETE FROM messages WHERE profile_id=?')->execute([$id]); db()->prepare('DELETE FROM profiles WHERE id=?')->execute([$id]); }); out(['ok'=>true]); }
}
fail(404, 'Unknown action');
