<?php
// Dočasná diagnostika nasazení – po vyladění smazat
if (($_GET['k'] ?? '') !== 'd17790187307ef5a9aef4d62') { http_response_code(404); exit; }
header('Content-Type: text/plain; charset=utf-8');
ini_set('display_errors', '1'); error_reporting(E_ALL);
echo 'PHP ', PHP_VERSION, "\n";
echo 'ext: pdo_sqlite=', extension_loaded('pdo_sqlite') ? 1 : 0, ' pdo_mysql=', extension_loaded('pdo_mysql') ? 1 : 0, ' mbstring=', extension_loaded('mbstring') ? 1 : 0, ' gd=', extension_loaded('gd') ? 1 : 0, "\n";
foreach (['config.php', 'includes/helpers.php', 'includes/layout.php', 'index.php', 'product.php', 'install_sqlite.sql', 'data/shop.sqlite'] as $f) {
    $p = __DIR__ . '/' . $f;
    echo $f, ': ', is_file($p) ? filesize($p) . ' B md5 ' . md5_file($p) : 'CHYBÍ', "\n";
}
echo 'data writable: ', is_writable(__DIR__ . '/data') ? 1 : 0, "\n";
try { $c = require __DIR__ . '/config.php'; echo 'config OK, driver=', $c['db_driver'] ?? '?', "\n"; } catch (Throwable $e) { echo 'config ERR: ', get_class($e), ' ', $e->getMessage(), ' line ', $e->getLine(), "\n"; }
try { require_once __DIR__ . '/includes/helpers.php'; echo "helpers OK\n"; } catch (Throwable $e) { echo 'helpers ERR: ', get_class($e), ' ', $e->getMessage(), ' line ', $e->getLine(), "\n"; }
try { echo 'products: ', q('SELECT COUNT(*) FROM products')->fetchColumn(), "\n"; echo 'sqlite ', db()->query('select sqlite_version()')->fetchColumn(), "\n"; } catch (Throwable $e) { echo 'DB ERR: ', $e->getMessage(), "\n"; }
foreach (['index.php', 'product.php', 'includes/layout.php'] as $f) { $o = []; echo $f, ' token_get_all: ', count(token_get_all(file_get_contents(__DIR__ . '/' . $f))), "\n"; }
