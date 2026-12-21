<?php
/* ---------- Katalog ---------- */
function categories(): array {
  static $c = null;
  if ($c === null) { $c = []; foreach (rows('SELECT * FROM categories ORDER BY sort, id') as $r) $c[$r['slug']] = $r; }
  return $c;
}
function product_images(array $p): array { return json_decode((string)($p['images'] ?? '[]'), true) ?: []; }
function product_url(array $p): string { return url('produkt/' . $p['slug']); }
function product_state(array $p): array {
  if (!empty($p['preorder'])) return ['preorder', 'Připravujeme – rezervace'];
  if (mb_strtolower((string)($p['badge'] ?? '')) === 'rezervováno') return ['reserved', 'Rezervováno'];
  $s = (int)$p['stock'];
  if ($s <= 0) return ['out', 'Vyprodáno'];
  if ((int)$p['price_czk'] <= 0) return ['inquiry', 'Jediný kus skladem'];
  if ($s === 1) return ['last', 'Poslední kus skladem'];
  return ['in', 'Skladem ' . ($s > 5 ? '> 5 ks' : "$s ks")];
}
function grades(?string $cat = null): array {
  return array_column($cat ? rows("SELECT DISTINCT grade FROM products WHERE active=1 AND grade<>'' AND category=? ORDER BY grade", [$cat])
    : rows("SELECT DISTINCT grade FROM products WHERE active=1 AND grade<>'' ORDER BY grade"), 'grade');
}

/** Výpis produktů s filtry: cat, q, grade[], pmin, pmax, stock, sort */
function product_search(array $f, int $limit = 0): array {
  $w = ['active=1']; $p = [];
  if (!empty($f['cat'])) { $w[] = 'category=?'; $p[] = $f['cat']; }
  if (!empty($f['q'])) {
    foreach (preg_split('/\s+/u', trim($f['q'])) as $word) { if ($word === '') continue; $w[] = '(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR yr LIKE ?)'; $lk = '%' . mb_strtolower($word) . '%'; array_push($p, $lk, $lk, $lk); }
  }
  if (!empty($f['grade']) && is_array($f['grade'])) { $w[] = 'grade IN (' . implode(',', array_fill(0, count($f['grade']), '?')) . ')'; $p = array_merge($p, array_values($f['grade'])); }
  if (!empty($f['pmin'])) { $w[] = 'price_czk>=?'; $p[] = (int)$f['pmin']; }
  if (!empty($f['pmax'])) { $w[] = 'price_czk>0 AND price_czk<=?'; $p[] = (int)$f['pmax']; }
  if (!empty($f['stock'])) $w[] = 'stock>0';
  $sorts = ['doporucene' => 'featured DESC, (stock>0) DESC, id DESC', 'nejlevnejsi' => '(price_czk<=0) ASC, price_czk ASC', 'nejdrazsi' => 'price_czk DESC', 'nejnovejsi' => 'created_at DESC, id DESC', 'nazev' => 'name ASC'];
  $order = $sorts[$f['sort'] ?? ''] ?? $sorts['doporucene'];
  // vyprodané vždy na konec
  $sql = 'SELECT * FROM products WHERE ' . implode(' AND ', $w) . " ORDER BY (stock>0 OR preorder=1) DESC, $order" . ($limit ? " LIMIT $limit" : '');
  return rows($sql, $p);
}

/* ---------- Košík ---------- */
function cart(): array { return $_SESSION['cart'] ?? []; }
function cart_set(string $key, int $qty): void {
  if ($qty <= 0) unset($_SESSION['cart'][$key]); else $_SESSION['cart'][$key] = $qty;
}
function cart_count(): int { return array_sum(cart()); }
function premium_pct(): float { return (float)setting('premium_pct', 15); }
function lot_total_price(array $lot): int { return (int)round((int)$lot['hammer_czk'] * (1 + premium_pct() / 100)); }

/** Rozpadne košík na řádky s aktuálními cenami a kontrolou dostupnosti. */
function cart_lines(): array {
  $out = []; $u = current_user();
  foreach (cart() as $key => $qty) {
    [$kind, $id] = explode(':', $key) + [1 => 0];
    if ($kind === 'p') {
      $p = row('SELECT * FROM products WHERE id=? AND active=1', [(int)$id]);
      if (!$p) { cart_set($key, 0); continue; }
      $max = (int)$p['stock']; $img = product_images($p)[0] ?? null;
      $err = ($p['preorder'] || (int)$p['price_czk'] <= 0 || product_state($p)[0] === 'reserved') ? 'Položku zatím nelze objednat.' : ($max <= 0 ? 'Vyprodáno – odeberte z košíku.' : ($qty > $max ? "Skladem jen $max ks." : ''));
      $out[] = ['key' => $key, 'kind' => 'product', 'id' => (int)$p['id'], 'name' => $p['name'], 'url' => product_url($p), 'image' => $img, 'meta' => trim($p['grade'] . ' · ' . grams($p['weight_g']), ' ·'),
        'unit' => (int)$p['price_czk'], 'qty' => $qty, 'max' => $max, 'error' => $err, 'gold' => is_gold_item($p['category'], $p['name'])];
    } elseif ($kind === 'l') {
      $l = row('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id WHERE l.id=?', [(int)$id]);
      if (!$l || !$u || (int)$l['winner_id'] !== (int)$u['id'] || $l['order_id']) { cart_set($key, 0); continue; }
      $out[] = ['key' => $key, 'kind' => 'lot', 'id' => (int)$l['id'], 'name' => $l['title'], 'url' => lot_url($l), 'image' => json_decode($l['images'], true)[0] ?? null,
        'meta' => 'Vydraženo v aukci, položka ' . $l['lot_no'] . ' · vč. aukční přirážky ' . (int)premium_pct() . ' %', 'unit' => lot_total_price($l), 'qty' => 1, 'max' => 1, 'error' => '', 'gold' => is_gold_item((string)$l['category'], $l['title'])];
    }
  }
  return $out;
}
/** Zlatá mince (investiční zlato) – ne militaria ani stříbrné mince; řídí poznámku o osvobození od DPH. */
function is_gold_item(string $category, string $name): bool { return $category !== 'militaria' && !preg_match('~tolar|groš|stříbr~iu', $name); }
function lines_total(array $lines): int { $t = 0; foreach ($lines as $l) $t += $l['unit'] * $l['qty']; return $t; }
function lines_have_lot(array $lines): bool { foreach ($lines as $l) if ($l['kind'] === 'lot') return true; return false; }
function lines_ok(array $lines): bool { foreach ($lines as $l) if ($l['error']) return false; return (bool)$lines; }

/* ---------- Doprava a platba ---------- */
function shipping_available(array $m, int $total): bool { return empty($m['max']) || $total <= (int)$m['max']; }
function shipping_price(array $m, int $total): int {
  $free = (int)setting('free_shipping_from', 0);
  return (!empty($m['free']) && $free > 0 && $total >= $free) ? 0 : (int)$m['price'];
}
function escrow_ready(): bool { return setting('escrow_name') !== ''; }
function payment_available(array $p, string $ship, int $total, bool $hasLot = false): bool {
  if (!empty($p['max']) && $total > (int)$p['max']) return false;
  if ($p['code'] === 'uschova' && (!escrow_ready() || (!empty($p['lots']) && !$hasLot))) return false;
  return empty($p['only']) || in_array($ship, array_map('trim', explode(',', $p['only'])), true);
}
function find_method(array $list, string $code): ?array { foreach ($list as $m) if ($m['code'] === $code) return $m; return null; }
function checkout(): array { return $_SESSION['checkout'] ?? []; }

/* ---------- Objednávky ---------- */
function order_statuses(): array {
  return ['nova' => 'Přijatá', 'zaplacena' => 'Zaplacená', 'pripravena' => 'Připravena k vyzvednutí', 'odeslana' => 'Odeslaná', 'vyrizena' => 'Vyřízená', 'stornovana' => 'Stornovaná'];
}
function status_label(string $s): string { return order_statuses()[$s] ?? $s; }

/** Vytvoří objednávku z košíku. Vrací [order|null, chyba]. */
function create_order(array $c, array $lines): array {
  $total = lines_total($lines);
  $ship = find_method(shipping_methods(), $c['shipping'] ?? '');
  $pay = find_method(payment_methods(), $c['payment'] ?? '');
  if (!$ship || !shipping_available($ship, $total)) return [null, 'Zvolte prosím dopravu.'];
  if (!$pay || !payment_available($pay, $ship['code'], $total, lines_have_lot($lines))) return [null, 'Zvolte prosím platbu.'];
  $shipPrice = shipping_price($ship, $total);
  $pdo = db();
  $pdo->beginTransaction();
  try {
    foreach ($lines as $l) {
      if ($l['kind'] === 'product') {
        $s = q('UPDATE products SET stock=stock-? WHERE id=? AND stock>=? AND preorder=0', [$l['qty'], $l['id'], $l['qty']]);
        if ($s->rowCount() !== 1) throw new RuntimeException('Položka „' . $l['name'] . '“ už není skladem v požadovaném množství.');
      }
    }
    $u = current_user();
    $token = bin2hex(random_bytes(16));
    q('INSERT INTO orders(code, token, user_id, status, email, phone, name, company, ico, dic, street, city, zip, country, d_name, d_street, d_city, d_zip,
       shipping_code, shipping_name, shipping_price, pickup_point, payment_code, payment_name, payment_price, items_total, total, note, created_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [
      'tmp' . $token, $token, $u ? $u['id'] : null, 'nova', $c['email'], $c['phone'], $c['name'], $c['company'] ?? '', $c['ico'] ?? '', $c['dic'] ?? '',
      $c['street'], $c['city'], $c['zip'], 'CZ', $c['d_name'] ?? '', $c['d_street'] ?? '', $c['d_city'] ?? '', $c['d_zip'] ?? '',
      $ship['code'], $ship['name'], $shipPrice, $ship['pickup'] ? ($c['pickup'] ?? '') : '', $pay['code'], $pay['name'], (int)$pay['price'],
      $total, $total + $shipPrice + (int)$pay['price'], $c['note'] ?? '', db_now()]);
    $oid = (int)$pdo->lastInsertId();
    $code = date('y') . str_pad((string)$oid, 5, '0', STR_PAD_LEFT);
    q('UPDATE orders SET code=? WHERE id=?', [$code, $oid]);
    foreach ($lines as $l) {
      q('INSERT INTO order_items(order_id, kind, ref_id, name, image, unit_price, qty) VALUES(?,?,?,?,?,?,?)', [$oid, $l['kind'], $l['id'], $l['name'], $l['image'], $l['unit'], $l['qty']]);
      if ($l['kind'] === 'lot') q('UPDATE lots SET order_id=? WHERE id=?', [$oid, $l['id']]);
    }
    q('INSERT INTO order_log(order_id, status, note, created_at) VALUES(?,?,?,?)', [$oid, 'nova', 'Objednávka vytvořena', db_now()]);
    $pdo->commit();
  } catch (Throwable $ex) {
    $pdo->rollBack();
    return [null, $ex instanceof RuntimeException ? $ex->getMessage() : 'Objednávku se nepodařilo uložit. Zkuste to prosím znovu.'];
  }
  $o = row('SELECT * FROM orders WHERE id=?', [$oid]);
  order_mail($o);
  return [$o, ''];
}

function order_items(int $oid): array { return rows('SELECT * FROM order_items WHERE order_id=? ORDER BY id', [$oid]); }

function order_mail(array $o): void {
  $t = "Dobrý den,\n\nděkujeme za objednávku č. {$o['code']}.\n\n";
  foreach (order_items((int)$o['id']) as $i) $t .= "{$i['qty']}× {$i['name']} … " . czk($i['unit_price'] * $i['qty']) . "\n";
  $t .= "\nDoprava: {$o['shipping_name']} … " . czk($o['shipping_price']) . "\nPlatba: {$o['payment_name']} … " . czk($o['payment_price']) . "\nCelkem: " . czk($o['total']) . "\n\n";
  if ($o['payment_code'] === 'uschova') $t .= "Platba do úschovy:\nSprávce úschovy: " . setting('escrow_name') . "\nÚčet úschovy: " . (setting('escrow_account') ?: 'zašleme e-mailem') . "\nVariabilní symbol: {$o['code']}\nČástka: " . czk($o['total']) . "\nPeníze se prodávajícímu uvolní až po potvrzení převzetí zásilky.\n\n";
  if ($o['payment_code'] === 'prevod') $t .= "Platební údaje:\n" . (setting('bank_account') ? 'Účet: ' . setting('bank_account') . "\n" : "Číslo účtu vám zašleme e-mailem.\n") . "Variabilní symbol: {$o['code']}\nČástka: " . czk($o['total']) . "\nSplatnost: " . (int)setting('payment_days') . " dní\n\n";
  $t .= "Stav objednávky: " . order_public_url($o) . "\n\n" . setting('shop_name') . "\n" . setting('email') . "\n";
  // zákazníkovi se automaticky nic neposílá – platební údaje posílá obchod ručně po upozornění
  $host = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
  $adr = trim($o['street'] . ', ' . $o['zip'] . ' ' . $o['city'], ' ,') . ($o['d_street'] ? "\nDoručit na: {$o['d_name']}, {$o['d_street']}, {$o['d_zip']} {$o['d_city']}" : '');
  $a = "Nová objednávka č. {$o['code']} – " . czk($o['total']) . "\n\nZákazník: {$o['name']}" . ($o['company'] ? " ({$o['company']}, IČO {$o['ico']})" : '')
    . "\nE-mail: {$o['email']}\nTelefon: {$o['phone']}\nAdresa: $adr" . ($o['pickup_point'] ? "\nVýdejní místo: {$o['pickup_point']}" : '') . ($o['note'] ? "\nPoznámka: {$o['note']}" : '')
    . "\n\n" . substr($t, strpos($t, "\n\n", 12) + 2) . "\nOtevřít v administraci: " . $host . url('admin/?s=orders&id=' . $o['id']) . "\n";
  $to = setting('notify_email') ?: setting('email');
  $subj = '[' . setting('shop_name') . '] Nová objednávka č. ' . $o['code'] . ' – ' . czk($o['total']);
  $ok = send_mail($to, $subj, $a);
  // Free hosting mail() nedoručuje a SMTP ven často nepustí: pokud server nepotvrdil odeslání přes SMTP,
  // pošle upozornění prohlížeč zákazníka na stránce objednávky (FormSubmit.co), viz app/views/order.php.
  if (!($ok && setting('smtp_host') !== '') && filter_var($to, FILTER_VALIDATE_EMAIL)) $_SESSION['notify_owner'] = ['code' => $o['code'], 'to' => $to, 'subject' => $subj, 'text' => $a];
}
function order_public_url(array $o): string {
  $host = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
  return $host . url('objednavka/' . $o['code'] . '?t=' . $o['token']);
}
/** QR Platba (formát SPD) */
function spd_string(array $o): string {
  $iban = preg_replace('/\s+/', '', (string)setting($o['payment_code'] === 'uschova' ? 'escrow_iban' : 'iban'));
  $msg = strtoupper(slugify(setting('shop_name') . ' ' . $o['code']));
  return "SPD*1.0*ACC:$iban*AM:" . number_format((float)$o['total'], 2, '.', '') . "*CC:CZK*X-VS:{$o['code']}*MSG:" . str_replace('-', ' ', $msg);
}
