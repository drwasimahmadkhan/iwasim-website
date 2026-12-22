<?php
// Public: published lectures and their resources (read only).
require __DIR__ . '/_bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') fail(405, 'Method not allowed');
header('Cache-Control: public, max-age=60');
$ls = db()->query("SELECT * FROM lectures WHERE published=1 ORDER BY CASE WHEN date='' THEN 1 ELSE 0 END, date DESC, created DESC LIMIT 300")->fetchAll();
$out = [];
$st = db()->prepare('SELECT * FROM resources WHERE lecture_id=? ORDER BY created, id');
foreach ($ls as $l) { $st->execute([$l['id']]); $out[] = lecture_out($l, $st->fetchAll()); }
out(['lectures' => $out]);
