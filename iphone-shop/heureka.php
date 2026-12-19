<?php
// XML feed pro Heureka.cz (a Zboží.cz umí stejný formát). URL feedu: /heureka.php
// Jedna položka = jedna varianta (úložiště × barva), varianty spojuje ITEMGROUP_ID.
require __DIR__ . '/includes/helpers.php';

$rows = q("SELECT v.*, p.id AS pid, p.slug, p.name AS pname, p.brand, p.category, p.description, p.tagline, p.image AS pimage, p.opt1_label, p.opt2_label
           FROM variants v JOIN products p ON p.id = v.product_id
           WHERE p.is_active = 1 AND v.stock > 0" . (cfg('heureka_used', false) ? '' : " AND p.category <> 'used'") . " ORDER BY p.sort_order, p.id, v.sort_order, v.id")->fetchAll();

$cats = [
    'phone'     => 'Elektronika | Mobilní telefony',
    'accessory' => 'Elektronika | Mobilní telefony | Příslušenství k mobilům',
    'used'      => 'Elektronika | Mobilní telefony',
];
$deliveries = ['zasilkovna' => 'ZASILKOVNA', 'ppl' => 'PPL'];
$ship = cfg('shipping'); $cod = (int)(cfg('payment')['dobirka'][1] ?? 0);
$x = function ($s) { return htmlspecialchars((string)$s, ENT_XML1 | ENT_QUOTES, 'UTF-8'); };

header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="utf-8"?>' . "\n<SHOP>\n";
foreach ($rows as $r) {
    $r = apply_sale($r);
    $brand = $r['brand'] ?: 'Apple';
    $label = trim($r['storage'] . ' ' . $r['color']);
    $name = $r['pname'] . ' ' . $label;
    $img = image_url(($r['image'] ?? '') ?: $r['pimage']);
    // Heureka chce fotku na bílém pozadí: u telefonů posíláme původní .jpg, ne výřez .webp
    $src = basename((string)(($r['image'] ?? '') ?: $r['pimage']));
    if (substr($img, -5) === '.webp' && $src !== '' && is_file(__DIR__ . '/assets/img/products/' . $src)) $img = url('assets/img/products/' . rawurlencode($src));
    echo "<SHOPITEM>\n";
    echo '  <ITEM_ID>' . (int)$r['id'] . "</ITEM_ID>\n";
    echo '  <ITEMGROUP_ID>' . (int)$r['pid'] . "</ITEMGROUP_ID>\n";
    echo '  <PRODUCTNAME>' . $x($brand === 'Apple' || stripos($r['pname'], $brand) === 0 ? $name : $brand . ' ' . $name) . "</PRODUCTNAME>\n";
    echo '  <PRODUCT>' . $x($name) . "</PRODUCT>\n";
    echo '  <DESCRIPTION>' . $x(trim($r['tagline'] . ' ' . $r['description'])) . "</DESCRIPTION>\n";
    echo '  <URL>' . $x(abs_url('/product.php?p=' . $r['slug'])) . "</URL>\n";
    if ($img !== '') echo '  <IMGURL>' . $x(abs_url($img)) . "</IMGURL>\n";
    if ($r['category'] === 'used') echo "  <ITEM_TYPE>bazar</ITEM_TYPE>\n";
    echo '  <PRICE_VAT>' . (int)$r['price'] . "</PRICE_VAT>\n";
    echo '  <MANUFACTURER>' . $x($brand) . "</MANUFACTURER>\n";
    echo '  <CATEGORYTEXT>' . $x($cats[$r['category']] ?? $cats['accessory']) . "</CATEGORYTEXT>\n";
    if (!empty($r['sku'])) echo '  <PRODUCTNO>' . $x($r['sku']) . "</PRODUCTNO>\n";
    echo '  <PARAM><PARAM_NAME>' . $x($r['opt1_label']) . '</PARAM_NAME><VAL>' . $x($r['storage']) . "</VAL></PARAM>\n";
    echo '  <PARAM><PARAM_NAME>' . $x($r['opt2_label']) . '</PARAM_NAME><VAL>' . $x($r['color']) . "</VAL></PARAM>\n";
    echo "  <DELIVERY_DATE>0</DELIVERY_DATE>\n";
    foreach ($deliveries as $k => $id) {
        if (!isset($ship[$k])) continue;
        $price = shipping_cost($k, (int)$r['price']);
        echo "  <DELIVERY><DELIVERY_ID>$id</DELIVERY_ID><DELIVERY_PRICE>$price</DELIVERY_PRICE><DELIVERY_PRICE_COD>" . ($price + $cod) . "</DELIVERY_PRICE_COD></DELIVERY>\n";
    }
    echo "</SHOPITEM>\n";
}
echo "</SHOP>\n";
