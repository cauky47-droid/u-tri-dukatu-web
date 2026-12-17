<?php
// Jednorázový reset katalogu: smaže demo produkty, loty, aukce a příhozy a načte nový katalog ze seed.json.
// Účty, přihlášení a objednávky (escrow) se NEMAŽOU. Spouští se jednou odkazem s tajným tokenem.
require __DIR__ . '/lib.php';
header('Content-Type: text/plain; charset=utf-8');
const TOKEN_SHA256 = '4f9b0dd9c7907ee3362ba89db89ff3f4693aa0887803ee8eaf25b124bbfc4bed';
if (!installed()) { http_response_code(503); exit("Web není nainstalován.\n"); }
$token = isset($_GET['token']) ? (string)$_GET['token'] : '';
if (!hash_equals(TOKEN_SHA256, hash('sha256', $token))) { http_response_code(403); exit("Neplatný token.\n"); }
$dir = __DIR__ . '/../data';
if (!is_dir($dir)) @mkdir($dir, 0775, true);
$marker = $dir . '/catalog-reset.done';
if (file_exists($marker)) { exit("Reset už byl proveden. Nic se nezměnilo.\n"); }
$pdo = db();
function cnt($pdo, $t) { return (int)$pdo->query("SELECT COUNT(*) FROM $t")->fetchColumn(); }
$tables = ['products', 'lots', 'auctions', 'bids'];
echo "PŘED:\n";
foreach ($tables as $t) echo "  $t: " . cnt($pdo, $t) . "\n";
$pdo->beginTransaction();
try {
  foreach (['bids', 'lots', 'auctions', 'products'] as $t) $pdo->exec("DELETE FROM $t");
  $pdo->commit();
} catch (Exception $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  http_response_code(500);
  exit("Chyba při mazání, nic se nezměnilo: " . $e->getMessage() . "\n");
}
seed($pdo);
@file_put_contents($marker, gmdate('c'));
echo "PO:\n";
foreach ($tables as $t) echo "  $t: " . cnt($pdo, $t) . "\n";
echo "Hotovo. Nový katalog je načten. Účty zůstaly beze změny.\n";
