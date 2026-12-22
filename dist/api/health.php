<?php
// Uptime check: returns {"ok":true} when PHP and the database work. Reveals nothing else.
require __DIR__ . '/_bootstrap.php';
try { db()->query('SELECT 1')->fetchColumn(); out(['ok' => true]); }
catch (Throwable $e) { error_log('[health] ' . $e->getMessage()); http_response_code(503); echo '{"ok":false}'; }
