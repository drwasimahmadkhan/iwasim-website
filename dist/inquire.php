<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 20000) {
    http_response_code(413);
    echo json_encode(['ok' => false, 'error' => 'Request too large.']);
    exit;
}
$raw = file_get_contents('php://input') ?: '';
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

function field(array $data, string $key, int $max = 200): string
{
    $v = $data[$key] ?? '';
    if (!is_string($v) && !is_numeric($v)) {
        return '';
    }
    $v = trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', (string) $v));
    return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}

if (field($data, 'website') !== '') {
    echo json_encode(['ok' => true, 'inquiry_id' => 'IN-000000']);
    exit;
}

require __DIR__ . '/hc-lib.php';
hc_guard($data);

$fullName = field($data, 'full_name', 100);
$email = field($data, 'email', 120);
$phone = field($data, 'phone', 40);
$audience = field($data, 'audience', 20);
$organization = field($data, 'organization', 150);
$message = field($data, 'message', 3000);
$preferredDate = field($data, 'preferred_date', 12);
$preferredTime = field($data, 'preferred_time', 60);
$mode = field($data, 'mode', 10);

$configFile = __DIR__ . DIRECTORY_SEPARATOR . 'mail-config.php';
$config = is_readable($configFile) ? (require $configFile) : [];
if (!is_array($config)) {
    $config = [];
}

$admin = trim((string) ($config['admin_email'] ?? 'drwasimahmadkhan@gmail.com'));
$fromEmail = trim((string) ($config['from_email'] ?? 'noreply@iwasim.com'));
$fromName = trim((string) ($config['from_name'] ?? 'Dr. Wasim Ahmad Khan'));
$smtp = is_array($config['smtp'] ?? null) ? $config['smtp'] : [];

if (strlen($fullName) < 2) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please enter your name.']);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid email.']);
    exit;
}
// Students only need a name, an email and a message. Phone, date and mode are for booking a 1:1.
$isStudent = $audience === 'Student';
if (!($isStudent && $phone === '') && strlen(preg_replace('/\D+/', '', $phone)) < 7) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid phone number.']);
    exit;
}
if (!in_array($audience, ['Company', 'Student', 'Researcher', 'Individual'], true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please choose who you are.']);
    exit;
}
$noSlot = $isStudent && $preferredDate === '' && $preferredTime === '';
if (!$noSlot && ($preferredDate === '' || $preferredTime === '')) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please choose a preferred date and time.']);
    exit;
}
if (!$noSlot && (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $preferredDate) || !preg_match('/^\d{2}:\d{2}( [A-Za-z0-9_\/+\-]{1,40})?$/', $preferredTime))) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please choose a valid date and time.']);
    exit;
}
if (!($isStudent && $mode === '') && !in_array($mode, ['Online', 'Onsite'], true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please choose Online or Onsite.']);
    exit;
}
if (strlen($message) < 10) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Please share a little more about what you need.']);
    exit;
}

$id = 'IN-' . random_int(100000, 999999);
$createdAt = gmdate('c');
$schedule = trim($preferredDate . ' ' . $preferredTime) ?: '—';
$phone = $phone !== '' ? $phone : '—';
$mode = $mode !== '' ? $mode : '—';
$kind = $isStudent ? 'Student connection' : '1:1 inquiry';
$orgLine = $organization !== '' ? $organization : '—';

function ensure_data_dir(): string
{
    $dir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException('Could not create data folder.');
    }

    $deny = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($deny)) {
        @file_put_contents($deny, "Require all denied\nDeny from all\nOptions -Indexes\n");
    }
    $index = $dir . DIRECTORY_SEPARATOR . 'index.html';
    if (!is_file($index)) {
        @file_put_contents($index, '');
    }

    return $dir;
}

function save_inquiry_backup(array $row): array
{
    $dir = ensure_data_dir();
    $csvPath = $dir . DIRECTORY_SEPARATOR . 'inquiries.csv';
    $jsonPath = $dir . DIRECTORY_SEPARATOR . 'inquiries.json';

    $headers = [
        'id', 'created_at', 'full_name', 'email', 'phone', 'audience',
        'organization', 'preferred_date', 'preferred_time', 'mode', 'message',
    ];

    $isNew = !is_file($csvPath) || filesize($csvPath) === 0;
    $fp = @fopen($csvPath, 'ab');
    if ($fp === false) {
        throw new RuntimeException('Could not write CSV backup.');
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        throw new RuntimeException('Could not lock CSV backup.');
    }
    if ($isNew) {
        fwrite($fp, "\xEF\xBB\xBF");
        fputcsv($fp, $headers);
    }
    $csvRow = [];
    foreach ($headers as $key) {
        $cell = (string) ($row[$key] ?? '');
        if ($cell !== '' && strpbrk($cell[0], "=+-@\t\r") !== false) {
            $cell = "'" . $cell; // stops Excel running it as a formula
        }
        $csvRow[] = $cell;
    }
    fputcsv($fp, $csvRow);
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $list = [];
    if (is_readable($jsonPath)) {
        $decoded = json_decode((string) file_get_contents($jsonPath), true);
        if (is_array($decoded)) {
            $list = $decoded;
        }
    }
    $list[] = $row;
    file_put_contents(
        $jsonPath,
        json_encode($list, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );

    return ['csv' => 'data/inquiries.csv', 'json' => 'data/inquiries.json'];
}

function load_phpmailer(): bool
{
    static $ready = null;
    if ($ready !== null) {
        return $ready;
    }

    if (class_exists('PHPMailer\\PHPMailer\\PHPMailer', false)) {
        $ready = true;
        return true;
    }
    $base = __DIR__ . DIRECTORY_SEPARATOR . 'lib' . DIRECTORY_SEPARATOR . 'PHPMailer' . DIRECTORY_SEPARATOR;
    $files = [$base . 'Exception.php', $base . 'PHPMailer.php', $base . 'SMTP.php'];
    foreach ($files as $file) {
        if (!is_readable($file)) {
            $ready = false;
            return false;
        }
    }
    foreach ($files as $file) {
        require_once $file;
    }
    $ready = true;
    return true;
}

function log_mail(array $result): void
{
    try {
        $dir = ensure_data_dir();
        $line = date('c') . ' ' . json_encode($result, JSON_UNESCAPED_UNICODE) . PHP_EOL;
        @file_put_contents($dir . DIRECTORY_SEPARATOR . 'mail.log', $line, FILE_APPEND | LOCK_EX);
    } catch (Throwable $e) {
        // ignore logging failures
    }
}

/**
 * PHP-only mail: PHPMailer SMTP (optional) → isMail → isSendmail → mail()
 * No third-party email APIs.
 */
function send_php_mail(
    string $to,
    string $subject,
    string $html,
    string $text,
    string $fromEmail,
    string $fromName,
    ?string $replyTo,
    array $smtp
): array {
    $errors = [];

    if (load_phpmailer()) {
        // SMTP via your own cPanel mailbox (recommended)
        if (!empty($smtp['enabled']) && !empty($smtp['host']) && !empty($smtp['username']) && !empty($smtp['password'])) {
            try {
                $mail = new PHPMailer\PHPMailer\PHPMailer(true);
                $mail->isSMTP();
                $mail->Host = (string) $smtp['host'];
                $mail->Port = (int) ($smtp['port'] ?? 465);
                $mail->SMTPAuth = true;
                $mail->Username = (string) $smtp['username'];
                $mail->Password = (string) $smtp['password'];
                $secure = strtolower((string) ($smtp['secure'] ?? 'ssl'));
                $mail->SMTPSecure = $secure === 'tls'
                    ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS
                    : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
                $mail->CharSet = 'UTF-8';
                $mail->setFrom($fromEmail, $fromName);
                $mail->addAddress($to);
                if ($replyTo) {
                    $mail->addReplyTo($replyTo);
                }
                $mail->isHTML(true);
                $mail->Subject = $subject;
                $mail->Body = $html;
                $mail->AltBody = $text;
                $mail->send();
                $result = ['ok' => true, 'method' => 'phpmailer_smtp', 'to' => $to];
                log_mail($result);
                return $result;
            } catch (Throwable $e) {
                $errors[] = 'smtp: ' . $e->getMessage();
            }
        }

        try {
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isMail();
            $mail->CharSet = 'UTF-8';
            $mail->setFrom($fromEmail, $fromName);
            $mail->addAddress($to);
            if ($replyTo) {
                $mail->addReplyTo($replyTo);
            }
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->AltBody = $text;
            $mail->send();
            $result = ['ok' => true, 'method' => 'phpmailer_isMail', 'to' => $to];
            log_mail($result);
            return $result;
        } catch (Throwable $e) {
            $errors[] = 'isMail: ' . $e->getMessage();
        }

        try {
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSendmail();
            $mail->CharSet = 'UTF-8';
            $mail->setFrom($fromEmail, $fromName);
            $mail->addAddress($to);
            if ($replyTo) {
                $mail->addReplyTo($replyTo);
            }
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->AltBody = $text;
            $mail->send();
            $result = ['ok' => true, 'method' => 'phpmailer_isSendmail', 'to' => $to];
            log_mail($result);
            return $result;
        } catch (Throwable $e) {
            $errors[] = 'isSendmail: ' . $e->getMessage();
        }
    } else {
        $errors[] = 'PHPMailer library missing';
    }

    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'From: ' . sprintf('"%s" <%s>', addslashes($fromName), $fromEmail),
    ];
    if ($replyTo) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $sent = @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $html, implode("\r\n", $headers));
    if ($sent) {
        $result = ['ok' => true, 'method' => 'php_mail', 'to' => $to];
        log_mail($result);
        return $result;
    }

    $result = [
        'ok' => false,
        'error' => implode(' | ', $errors) ?: 'PHP mail failed',
        'to' => $to,
    ];
    log_mail($result);
    return $result;
}

$inquiry = [
    'id' => $id,
    'created_at' => $createdAt,
    'full_name' => $fullName,
    'email' => $email,
    'phone' => $phone,
    'audience' => $audience,
    'organization' => $orgLine,
    'preferred_date' => $preferredDate,
    'preferred_time' => $preferredTime,
    'mode' => $mode,
    'message' => $message,
];

try {
    $stored = save_inquiry_backup($inquiry);
} catch (Throwable $e) {
    error_log('[inquire] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not save your inquiry. Please try again later.']);
    exit;
}

$adminHtml = '<p>New ' . $kind . ' from <strong>iwasim.com</strong></p>'
    . '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">'
    . '<tr><td><strong>Reference</strong></td><td>' . htmlspecialchars($id) . '</td></tr>'
    . '<tr><td><strong>Name</strong></td><td>' . htmlspecialchars($fullName) . '</td></tr>'
    . '<tr><td><strong>Email</strong></td><td>' . htmlspecialchars($email) . '</td></tr>'
    . '<tr><td><strong>Phone</strong></td><td>' . htmlspecialchars($phone) . '</td></tr>'
    . '<tr><td><strong>Audience</strong></td><td>' . htmlspecialchars($audience) . '</td></tr>'
    . '<tr><td><strong>Organization</strong></td><td>' . htmlspecialchars($orgLine) . '</td></tr>'
    . '<tr><td><strong>Schedule</strong></td><td>' . htmlspecialchars($schedule) . '</td></tr>'
    . '<tr><td><strong>Mode</strong></td><td>' . htmlspecialchars($mode) . '</td></tr>'
    . '<tr><td><strong>Message</strong></td><td>' . nl2br(htmlspecialchars($message)) . '</td></tr>'
    . '</table>'
    . '<p style="color:#666;font-size:12px">Also saved to data/inquiries.csv on the server.</p>';

$adminText = "New {$kind} {$id}\nName: {$fullName}\nEmail: {$email}\nPhone: {$phone}\n"
    . "Audience: {$audience}\nOrganization: {$orgLine}\nSchedule: {$schedule}\nMode: {$mode}\n\n{$message}\n";

$clientHtml = '<p>Hi ' . htmlspecialchars($fullName) . ',</p>'
    . '<p>Thank you for writing. I have your note and preferred slot '
    . '(<strong>' . htmlspecialchars($schedule) . '</strong>, ' . htmlspecialchars($mode) . '). '
    . 'I will reply personally by email.</p>'
    . '<p>Your reference is <strong>' . htmlspecialchars($id) . '</strong>.</p>'
    . '<p>— Dr. Wasim Ahmad Khan</p>';

$clientText = "Hi {$fullName},\n\nThank you for writing. I have your note and preferred slot ({$schedule}, {$mode}). "
    . "I will reply personally by email.\n\nYour reference is {$id}.\n\n— Dr. Wasim Ahmad Khan\n";

// If a mail account is connected in the admin panel, use it and skip the older ways below.
$panelMail = false;
if (is_file(__DIR__ . '/api/config.php')) {
    try {
        require_once __DIR__ . '/api/_bootstrap.php';
        $acct = setting_get('mail');
        $panelMail = $acct && smtp_send($acct, $admin, $kind . ' ' . $id . ' — ' . $fullName, $adminText, $email) === '';
    } catch (Throwable $e) {
        error_log('[inquire] panel mail: ' . $e->getMessage());
    }
}

// gas-mail.php lives only on the server and is optional. The inquiry is already saved at this point,
// so a missing or broken mail helper must never turn a good submission into an error page.
$gasMail = __DIR__ . '/gas-mail.php';
if (!$panelMail && is_readable($gasMail)) {
    ob_start();
    try {
        require $gasMail;
    } catch (Throwable $e) {
        error_log('[inquire] gas-mail.php: ' . $e->getMessage());
    }
    ob_end_clean(); // stray output would break the JSON reply
}

$adminMail = $panelMail ? ['ok' => true, 'method' => 'admin_panel_smtp'] : send_php_mail(
    $admin,
    $kind . ' ' . $id . ' — ' . $fullName,
    $adminHtml,
    $adminText,
    $fromEmail,
    $fromName,
    $email,
    $smtp
);

$clientMail = ['ok' => false, 'method' => 'disabled']; // auto-reply off
if (false) $clientMail = send_php_mail(
    $email,
    'Received — Dr. Wasim Ahmad Khan will reply',
    $clientHtml,
    $clientText,
    $fromEmail,
    $fromName,
    $admin,
    $smtp
);

$mailOk = !empty($adminMail['ok']);

echo json_encode([
    'ok' => true,
    'inquiry_id' => $id,
    'stored' => true,
    'mail' => [
        'admin' => $mailOk,
        'client' => !empty($clientMail['ok']),
        'admin_method' => $adminMail['method'] ?? null,
        'client_method' => $clientMail['method'] ?? null,
    ],
    'message' => $mailOk
        ? 'Thank you. I will read this and email you back.'
        : 'Thank you. Your inquiry was saved and I will follow up.',
]);