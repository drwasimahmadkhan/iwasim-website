<?php
require __DIR__ . '/_bootstrap.php';
check_origin();
$method = $_SERVER['REQUEST_METHOD']; $action = $_GET['action'] ?? '';

// ---- public list (approved only, never includes email)
if ($method === 'GET' && $action === 'list') {
  $rows = db()->query("SELECT * FROM profiles WHERE status='approved' ORDER BY created DESC LIMIT 500")->fetchAll();
  out(['profiles' => array_map('public_profile', $rows)]);
}

// ---- human check challenge (simple signed sum; stateless)
if ($method === 'GET' && $action === 'challenge') {
  $a = random_int(2, 9); $b = random_int(2, 9); $exp = time() + 1800;
  $sig = hash_hmac('sha256', ($a+$b) . '|' . $exp, $CFG['hmac_secret']);
  out(['q' => "What is $a + $b?", 'token' => $exp . '.' . $sig]);
}
function human_ok(array $j): bool {
  global $CFG; $t = explode('.', (string)($j['hc_token'] ?? ''));
  if (count($t) !== 2 || (int)$t[0] < time()) return false;
  $ans = (string)(int)($j['hc_answer'] ?? -1);
  return hash_equals(hash_hmac('sha256', $ans . '|' . $t[0], $CFG['hmac_secret']), $t[1]);
}

if ($method !== 'POST') fail(405, 'Method not allowed');
$j = body();

if ($action === 'create') {
  if (!empty($j['website'])) out(['ok'=>true]);                 // honeypot: pretend success
  if (!human_ok($j)) fail(422, 'Human check failed. Please try again.');
  rate_limit('create', (int)$CFG['rate_create_per_day'], 86400);
  $d = clean_profile($j);
  $id = bin2hex(random_bytes(8)); $token = bin2hex(random_bytes(24)); $now = time();
  $status = $CFG['require_approval'] ? 'pending' : 'approved';
  db()->prepare('INSERT INTO profiles (id,token_hash,status,name,email,headline,level,avail,location,mode,skills,education,about,linkedin,site,created,updated)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([$id, hash('sha256',$token), $status, $d['name'],$d['email'],$d['headline'],$d['level'],$d['avail'],
    $d['location'],$d['mode'],json_encode($d['skills'],JSON_UNESCAPED_UNICODE),$d['education'],$d['about'],$d['linkedin'],$d['site'],$now,$now]);
  if ($status === 'pending') send_mail($CFG['admin_email'], 'New talent profile to approve: ' . $d['name'], "Name: {$d['name']}\nHeadline: {$d['headline']}\nProfile id: $id\n\nApprove it in your admin panel.");
  out(['ok'=>true,'id'=>$id,'key'=>$token,'status'=>$status], 201);   // key is shown ONCE; only its hash is stored
}

if ($action === 'mine') {
  $r = load_owned((string)($j['id']??''), (string)($j['key']??''));
  $m = db()->prepare('SELECT id,from_name,company,from_email,role,body,created FROM messages WHERE profile_id=? ORDER BY created DESC LIMIT 100'); $m->execute([$r['id']]);
  out(['profile'=>public_profile($r)+['email'=>$r['email'],'status'=>$r['status']],'messages'=>$m->fetchAll()]);
}

if ($action === 'update') {
  $r = load_owned((string)($j['id']??''), (string)($j['key']??'')); $d = clean_profile($j);
  $status = $CFG['require_approval'] ? 'pending' : 'approved';   // edits are re-reviewed
  db()->prepare('UPDATE profiles SET status=?,name=?,email=?,headline=?,level=?,avail=?,location=?,mode=?,skills=?,education=?,about=?,linkedin=?,site=?,updated=? WHERE id=?')
    ->execute([$status,$d['name'],$d['email'],$d['headline'],$d['level'],$d['avail'],$d['location'],$d['mode'],json_encode($d['skills'],JSON_UNESCAPED_UNICODE),$d['education'],$d['about'],$d['linkedin'],$d['site'],time(),$r['id']]);
  out(['ok'=>true,'status'=>$status]);
}

if ($action === 'delete') {
  $r = load_owned((string)($j['id']??''), (string)($j['key']??''));
  in_tx(function () use ($r) {
    db()->prepare('DELETE FROM messages WHERE profile_id=?')->execute([$r['id']]);
    db()->prepare('DELETE FROM profiles WHERE id=?')->execute([$r['id']]);
  });
  out(['ok'=>true]);
}

if ($action === 'contact') {
  if (!empty($j['website'])) out(['ok'=>true]);
  if (!human_ok($j)) fail(422, 'Human check failed. Please try again.');
  rate_limit('contact', (int)$CFG['rate_contact_per_hour'], 3600);
  $st = db()->prepare("SELECT * FROM profiles WHERE id=? AND status='approved'"); $st->execute([s($j['to']??'',32)]); $p = $st->fetch();
  if (!$p) fail(404, 'Profile not found.');
  $n = s($j['name']??'',80); $c = s($j['company']??'',80); $e = s($j['email']??'',120); $role = s($j['role']??'',80); $t = s($j['message']??'',800);
  if (mb_strlen($n)<2) fail(422,'Enter your name.'); if (mb_strlen($c)<2) fail(422,'Enter your company.');
  if (!valid_email($e)) fail(422,'Enter a valid work email.'); if (mb_strlen($t)<20) fail(422,'Write at least 20 characters.');
  db()->prepare('INSERT INTO messages (id,profile_id,from_name,company,from_email,role,body,created) VALUES (?,?,?,?,?,?,?,?)')
    ->execute([bin2hex(random_bytes(8)),$p['id'],$n,$c,$e,$role,$t,time()]);
  $mail = "Hello {$p['name']},\n\n$n from $c wrote to you" . ($role ? " about: $role" : '') . ".\n\n$t\n\n---\nReply to this email to answer $n directly. Your address is shared only when you reply.\n";
  $sent = send_mail($p['email'], "A recruiter wrote to you: $c", $mail, $e);
  out(['ok'=>true,'emailed'=>$sent]);
}
fail(404, 'Unknown action');
