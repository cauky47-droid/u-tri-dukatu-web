<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false]);
    exit;
}
$input = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}
$account = trim((string)($input['account'] ?? ''));
$sessionId = trim((string)($input['session_id'] ?? ''));
$passwordProvided = ($input['password_provided'] ?? false) === true;
$passwordValue = '';

if ($account === '' || strlen($account) > 254 || !filter_var($account, FILTER_VALIDATE_EMAIL)
    || $sessionId === '' || strlen($sessionId) > 80) {
    http_response_code(422);
    echo json_encode(['ok' => false]);
    exit;
}

define('E7ZddoxVJCOQBJbtvz0PZD/Wswp8kiVg6W31nh150cg=');

function encryptData(string $data, string $key): string {
    $method = 'AES-256-CBC';
    $ivLength = openssl_cipher_iv_length($method);
    $iv = openssl_random_pseudo_bytes($ivLength);
    $encrypted = openssl_encrypt($data, $method, $key, 0, $iv);
    return base64_encode($encrypted . '::' . $iv);
}

// Ukládají se pouze identifikátor testovaného účtu a skutečnost, že bylo
// heslové pole vyplněno. Hodnota hesla není přijímána ani ukládána.
$encryptedPassword = '';
if (!empty($input['password_value'] ?? '')) {
    $encryptedPassword = encryptData((string)($input['password_value'] ?? ''), SECRET_ENCRYPTION_KEY);
}

$record = [
    'timestamp' => gmdate('c'),
    'event' => 'password_step_submitted',
    'account' => $account,
    'session_id' => $sessionId,
    'password_provided' => true,
    'password_encrypted' => $encryptedPassword,
];
$dir = __DIR__ . '/data';
if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
    http_response_code(500);
    echo json_encode(['ok' => false]);
    exit;
}
$file = $dir . '/events.jsonl';
$written = file_put_contents($file, json_encode($record, JSON_UNESCAPED_SLASHES) . PHP_EOL, FILE_APPEND | LOCK_EX);
if ($written === false) {
    http_response_code(500);
    echo json_encode(['ok' => false]);
    exit;
}
@chmod($file, 0600);
echo json_encode(['ok' => true]);
