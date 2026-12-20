<?php
/** Po skončení akce vrátí původní ceny a akci vypne. */
function end_expired_sale(): void {
  $until = setting('sale_until');
  if (!$until || strtotime($until . ' 23:59:59') >= time()) return;
  q('UPDATE products SET price_czk = price_before, price_before = NULL WHERE price_before IS NOT NULL AND price_before > price_czk');
  set_setting('sale_until', '');
}
/** Aktivní sleva: vrací [původní cena, procento] nebo null. */
function product_sale(array $p): ?array {
  $b = (int)($p['price_before'] ?? 0); $c = (int)$p['price_czk'];
  if ($b <= $c || $c <= 0) return null;
  $until = setting('sale_until');
  if ($until && strtotime($until . ' 23:59:59') < time()) return null;
  return [$b, (int)round(($b - $c) / $b * 100)];
}
function price_html(array $p, string $cls = 'price'): string {
  if ((int)$p['price_czk'] <= 0) return '<span class="' . $cls . ' price-ask">Cena na dotaz</span>';
  $s = product_sale($p);
  if (!$s) return '<span class="' . $cls . '">' . czk($p['price_czk']) . '</span>';
  return '<span class="' . $cls . ' price-sale">' . czk($p['price_czk']) . '</span> <s class="price-before" aria-label="Původní cena">' . czk($s[0]) . '</s>';
}
/* Sdílení: free hosting blokuje roboty náhledů (WhatsApp, Facebook) anti-bot kontrolou,
   proto se sdílí odkaz na sdílecí stránku na GitHub Pages (náhled + okamžité přesměrování sem). */
function share_url(string $path, string $key = ''): string {
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
  if ($key !== '' && SHARE_BASE !== '' && preg_match('~\.(byethost\d*\.com|epizy\.com|rf\.gd|infinityfreeapp\.com)$~', $host)) return rtrim(SHARE_BASE, '/') . '/' . $key;
  $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
  return ($https ? 'https' : 'http') . '://' . $host . $path;
}
function share_box(string $path, string $title, string $key = ''): string {
  $u = share_url($path, $key);
  $svg = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';
  return '<div class="share"><span class="share-label">Sdílet</span>'
    . '<a class="share-btn share-wa" href="https://wa.me/?text=' . rawurlencode($title . "\n" . $u) . '" target="_blank" rel="noopener">' . $svg . 'WhatsApp</a>'
    . '<button class="share-btn" type="button" data-copy="' . e($u) . '">Kopírovat odkaz</button></div>';
}

function product_card(array $p): string {
  $img = product_images($p)[0] ?? null; [$sc, $sl] = product_state($p);
  $sale = product_sale($p);
  $badge = $sale ? '<span class="badge badge-sale">−' . $sale[1] . ' %</span>' : ($p['badge'] ? '<span class="badge">' . e($p['badge']) . '</span>' : '');
  $btn = ($sc === 'in' || $sc === 'last')
    ? '<form class="add-form" method="post" action="' . url('ajax/kosik') . '">' . csrf_field() . '<input type="hidden" name="id" value="' . (int)$p['id'] . '"><button class="btn btn-sm">Do košíku</button></form>'
    : '<a class="btn btn-sm btn-ghost" href="' . e(product_url($p)) . '">Detail</a>';
  return '<article class="card">' . $badge . '<a class="card-img' . ($img ? '' : ' noimg') . '" href="' . e(product_url($p)) . '"><img src="' . e(img_url($img)) . '" alt="' . e($p['name']) . '" loading="lazy" width="480" height="480"></a>'
    . '<div class="card-body"><p class="card-meta">' . e(trim($p['grade'] . ' · ' . $p['yr'], ' ·')) . '</p><h3 class="card-title"><a href="' . e(product_url($p)) . '">' . e($p['name']) . '</a></h3>'
    . '<p class="stock stock-' . $sc . '">' . e($sl) . '</p><div class="card-foot"><span class="price-wrap">' . price_html($p) . '</span>' . $btn . '</div></div></article>';
}
function lot_card(array $l): string {
  $st = $l['st']; $img = lot_images($l)[0] ?? null; $u = lot_url($l);
  $you = ['leading' => '<span class="tag tag-ok">Vedete</span>', 'outbid' => '<span class="tag tag-warn">Přehozeno</span>', 'won' => '<span class="tag tag-ok">Vydraženo vámi</span>'][$st['you']] ?? '';
  $status = $st['closed'] ? ($st['hasBids'] ? 'Prodáno za' : 'Neprodáno') : ($st['hasBids'] ? 'Aktuální cena' : 'Vyvolávací cena');
  return '<article class="card lot-card"><a class="card-img" href="' . e($u) . '"><span class="lot-no">' . (int)$l['lot_no'] . '</span><img src="' . e(img_url($img)) . '" alt="' . e($l['title']) . '" loading="lazy" width="480" height="480"></a>'
    . '<div class="card-body"><p class="card-meta">' . e(trim($l['grade'] . ' · ' . $l['yr'], ' ·')) . ' ' . $you . '</p><h3 class="card-title"><a href="' . e($u) . '">' . e($l['title']) . '</a></h3>'
    . '<p class="est">Odhad ' . czk($l['est_low'], false) . '–' . czk($l['est_high']) . '</p>'
    . '<div class="lot-foot"><div><span class="lbl">' . $status . '</span><span class="price">' . ($st['closed'] && !$st['hasBids'] ? '—' : czk($st['price'])) . '</span><span class="lbl">' . $st['count'] . ' ' . plural($st['count'], 'příhoz', 'příhozy', 'příhozů') . '</span></div>'
    . '<div class="right">' . ($st['closed'] ? '<span class="lbl">Ukončeno</span>' : ($st['notStarted'] ? '<span class="lbl">Začíná ' . e(dt($l['ends_at'], 'j. n.')) . '</span>' : '<span class="lbl">Končí</span><span class="countdown" data-end="' . $st['endsTs'] . '">' . e(dt($l['ends_at'], 'j. n. H:i')) . '</span>')) . '</div></div></div></article>';
}
function field(string $name, string $label, $value, array $errors = [], array $o = []): string {
  $id = 'f-' . $name; $err = $errors[$name] ?? '';
  $attrs = ''; foreach ($o as $k => $v) if (!in_array($k, ['hint', 'tag'], true)) $attrs .= ' ' . $k . ($v === true ? '' : '="' . e($v) . '"');
  $input = ($o['tag'] ?? '') === 'textarea' ? '<textarea id="' . $id . '" name="' . $name . '"' . $attrs . '>' . e($value) . '</textarea>'
    : '<input id="' . $id . '" name="' . $name . '" value="' . e($value) . '"' . $attrs . ($err ? ' aria-invalid="true" aria-describedby="' . $id . '-e"' : '') . '>';
  return '<div class="field' . ($err ? ' has-error' : '') . '"><label for="' . $id . '">' . $label . (!empty($o['required']) ? ' <span aria-hidden="true" class="req">*</span>' : '') . '</label>' . $input
    . (!empty($o['hint']) ? '<small class="hint">' . e($o['hint']) . '</small>' : '') . ($err ? '<small class="error" id="' . $id . '-e">' . e($err) . '</small>' : '') . '</div>';
}
function steps(int $active): string {
  $s = ['Košík', 'Doprava a platba', 'Dodací údaje', 'Hotovo']; $o = '<ol class="steps">';
  foreach ($s as $i => $l) $o .= '<li class="' . ($i + 1 < $active ? 'done' : ($i + 1 === $active ? 'active' : '')) . '"' . ($i + 1 === $active ? ' aria-current="step"' : '') . '><span>' . ($i + 1) . '</span>' . $l . '</li>';
  return $o . '</ol>';
}
function summary_box(array $lines, int $total, ?array $ship = null, ?array $pay = null): string {
  $o = '<aside class="summary"><h2>Souhrn objednávky</h2><ul class="sum-lines">';
  foreach ($lines as $l) $o .= '<li><img src="' . e(img_url($l['image'])) . '" alt="" width="48" height="48"><span>' . ($l['qty'] > 1 ? $l['qty'] . '× ' : '') . e($l['name']) . '</span><b>' . czk($l['unit'] * $l['qty']) . '</b></li>';
  $o .= '</ul><dl class="sum-tot"><dt>Zboží</dt><dd>' . czk($total) . '</dd>';
  $sp = $ship ? shipping_price($ship, $total) : null; $pp = $pay ? (int)$pay['price'] : null;
  $o .= '<dt data-sum="ship-l"' . ($ship ? '' : ' hidden') . '>' . e($ship['name'] ?? '') . '</dt><dd data-sum="ship"' . ($ship ? '' : ' hidden') . '>' . ($sp ? czk($sp) : 'zdarma') . '</dd>';
  $o .= '<dt data-sum="pay-l"' . ($pay ? '' : ' hidden') . '>' . e($pay['name'] ?? '') . '</dt><dd data-sum="pay"' . ($pay ? '' : ' hidden') . '>' . ($pp ? czk($pp) : 'zdarma') . '</dd>';
  $o .= '<dt class="grand">Celkem k úhradě</dt><dd class="grand" data-grand>' . czk($total + (int)$sp + (int)$pp) . '</dd></dl><p class="muted small">' . (array_filter($lines, fn($l) => !empty($l['gold'])) ? 'Investiční zlato je osvobozeno od DPH (§ 101 zákona o DPH). ' : '') . 'Uvedené ceny jsou konečné.</p></aside>';
  return $o;
}
