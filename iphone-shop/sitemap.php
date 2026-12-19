<?php
require __DIR__ . '/includes/helpers.php';
header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
$urls = [abs_url('/'), abs_url('info.php'), abs_url('podminky.php')];
foreach (q('SELECT slug FROM products WHERE is_active = 1 ORDER BY sort_order')->fetchAll(PDO::FETCH_COLUMN) as $s) { $urls[] = abs_url('product.php?p=' . $s); }
foreach ($urls as $u) { echo '  <url><loc>' . e($u) . "</loc></url>\n"; }
echo '</urlset>';
