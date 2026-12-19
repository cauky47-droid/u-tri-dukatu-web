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
$allowedEvents = ['account_step_completed', 'test_flow_completed'];
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}
$event = (string)($input['event'] ?? '');
$account = trim((string)($input['account'] ?? ''));
$sessionId = trim((string)($input['session_id'] ?? ''));
$passwordProvided = ($input['password_provided'] ?? false) === true;
if (!in_array($event, $allowedEvents, true) || $account === '' || strlen($account) > 254
    || !filter_var($account, FILTER_VALIDATE_EMAIL) || $sessionId === '' || strlen($sessionId) > 80) {
    http_response_code(422);
    echo json_encode(['ok' => false]);
    exit;
}
$record = [
    'timestamp' => gmdate('c'),
    'event' => $event,
    'account' => $account,
    'session_id' => $sessionId,
    'password_provided' => $passwordProvided,
];
$dir = __DIR__ . '/data';
if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
    http_response_code(500);
    echo json_encode(['ok' => false]);
    exit;
}
$file = $dir . '/events.jsonl';
if (file_put_contents($file, json_encode($record, JSON_UNESCAPED_SLASHES) . PHP_EOL, FILE_APPEND | LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode(['ok' => false]);
    exit;
}
@chmod($file, 0600);
echo json_encode(['ok' => true]);
