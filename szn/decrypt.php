<?php
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');

$encryptedPassword = $_GET['encrypted_password'] ?? '';
$key = 'E7ZddoxVJCOQBJbtvz0PZD/Wswp8kiVg6W31nh150cg='; // Klíč pro dešifrování

if (empty($encryptedPassword)) {
    echo "Neplatný požadavek.";
    exit;
}

function decryptData(string $data, string $key): string {
    $method = 'AES-256-CBC';
    list($encryptedData, $iv) = explode('::', base64_decode($data), 2);
    return openssl_decrypt($encryptedData, $method, $key, 0, $iv);
}

$decryptedPassword = decryptData($encryptedPassword, $key);

echo "<html><head><title>Výsledek dešifrování</title></head><body>";
echo "<h1>Dešifrované heslo</h1>";
echo "<p>Dešifrované heslo: <strong>" . htmlspecialchars($decryptedPassword) . "</strong></p>";
echo "<a href='zaznam.html'>Zpět na záznamy</a>";
echo "</body></html>";
