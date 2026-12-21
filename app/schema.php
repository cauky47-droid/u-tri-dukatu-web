<?php
// v6.1 – vynucené znovunahrání na hosting
// Schéma databáze a migrace. Verze 2 = nový portál (obchod + aukce + objednávky).

function migrate(PDO $pdo): void {
  $sqlite = is_sqlite();
  $ai = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
  $t = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_czech_ci';
  $pdo->exec("CREATE TABLE IF NOT EXISTS settings(k VARCHAR(64) PRIMARY KEY, v TEXT)$t");
  $ver = (int)($pdo->query("SELECT v FROM settings WHERE k='schema_version'")->fetchColumn() ?: 0);
  if ($ver >= SCHEMA_VERSION) return;

  // Původní demo tabulky front-endu v1 mají jiný tvar – katalog se načítá znovu. Účty zůstávají.
  if ($ver < 2) foreach (['bids', 'lots', 'auctions', 'products', 'sessions'] as $old) $pdo->exec("DROP TABLE IF EXISTS $old");

  $pdo->exec("CREATE TABLE IF NOT EXISTS users(id $ai, login VARCHAR(190) UNIQUE, pass_hash VARCHAR(255), alias VARCHAR(40), created_at VARCHAR(30))$t");
  $cols = ['email' => 'VARCHAR(190)', 'name' => 'VARCHAR(120)', 'phone' => 'VARCHAR(40)', 'street' => 'VARCHAR(160)', 'city' => 'VARCHAR(100)', 'zip' => 'VARCHAR(12)',
    'country' => "VARCHAR(2) DEFAULT 'CZ'", 'company' => 'VARCHAR(160)', 'ico' => 'VARCHAR(20)', 'dic' => 'VARCHAR(20)', 'newsletter' => 'INT DEFAULT 0', 'blocked' => 'INT DEFAULT 0'];
  foreach ($cols as $c => $def) {
    try { $pdo->query("SELECT $c FROM users LIMIT 1"); } catch (Throwable $e) { $pdo->exec("ALTER TABLE users ADD COLUMN $c $def"); }
  }
  // Převzetí adres z tabulky profiles (v1)
  try {
    foreach ($pdo->query('SELECT * FROM profiles')->fetchAll() as $p)
      $pdo->prepare('UPDATE users SET name=?, street=?, city=?, zip=?, phone=?, email=COALESCE(email, ?) WHERE id=?')
        ->execute([$p['full_name'], $p['street'], $p['city'], $p['zip'], $p['phone'], $p['email'], $p['user_id']]);
  } catch (Throwable $e) { /* tabulka neexistuje */ }

  $q = [
    "CREATE TABLE IF NOT EXISTS categories(id $ai, slug VARCHAR(80) UNIQUE, name VARCHAR(120), intro TEXT, sort INT DEFAULT 0)$t",
    "CREATE TABLE IF NOT EXISTS products(id $ai, slug VARCHAR(190) UNIQUE, name VARCHAR(255), category VARCHAR(80), yr VARCHAR(20), issuer VARCHAR(120), mint VARCHAR(120),
      weight_g DOUBLE DEFAULT 0, fineness VARCHAR(40), diameter VARCHAR(20), grade VARCHAR(60), mintage VARCHAR(60), price_czk INT DEFAULT 0, stock INT DEFAULT 0,
      badge VARCHAR(40), preorder INT DEFAULT 0, featured INT DEFAULT 0, active INT DEFAULT 1, description TEXT, images TEXT, created_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS auctions(id $ai, no INT UNIQUE, title VARCHAR(255), intro TEXT, starts_at VARCHAR(30), ends_at VARCHAR(30), published INT DEFAULT 1)$t",
    "CREATE TABLE IF NOT EXISTS lots(id $ai, auction_id INT, lot_no INT, slug VARCHAR(190), title VARCHAR(255), category VARCHAR(80), yr VARCHAR(20), weight_g DOUBLE DEFAULT 0,
      grade VARCHAR(60), description TEXT, images TEXT, start_czk INT, est_low INT, est_high INT, ends_at VARCHAR(30), closed INT DEFAULT 0,
      winner_id INT NULL, hammer_czk INT NULL, order_id INT NULL)$t",
    "CREATE TABLE IF NOT EXISTS maxbids(id $ai, lot_id INT, user_id INT, max_czk INT, created_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS bids(id $ai, lot_id INT, user_id INT, amount INT, auto INT DEFAULT 0, created_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS watchlist(user_id INT, lot_id INT, PRIMARY KEY(user_id, lot_id))$t",
    "CREATE TABLE IF NOT EXISTS orders(id $ai, code VARCHAR(20) UNIQUE, token VARCHAR(40), user_id INT NULL, status VARCHAR(20), email VARCHAR(190), phone VARCHAR(40),
      name VARCHAR(120), company VARCHAR(160), ico VARCHAR(20), dic VARCHAR(20), street VARCHAR(160), city VARCHAR(100), zip VARCHAR(12), country VARCHAR(2),
      d_name VARCHAR(120), d_street VARCHAR(160), d_city VARCHAR(100), d_zip VARCHAR(12),
      shipping_code VARCHAR(30), shipping_name VARCHAR(160), shipping_price INT, pickup_point VARCHAR(255),
      payment_code VARCHAR(30), payment_name VARCHAR(160), payment_price INT, items_total INT, total INT, note TEXT, admin_note TEXT, tracking VARCHAR(80),
      created_at VARCHAR(30), paid_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS order_items(id $ai, order_id INT, kind VARCHAR(10), ref_id INT, name VARCHAR(255), image VARCHAR(190), unit_price INT, qty INT)$t",
    "CREATE TABLE IF NOT EXISTS order_log(id $ai, order_id INT, status VARCHAR(20), note VARCHAR(255), created_at VARCHAR(30))$t",
  ];
  foreach ($q as $s) $pdo->exec($s);
  foreach (['CREATE INDEX idx_lots_auction ON lots(auction_id)', 'CREATE INDEX idx_bids_lot ON bids(lot_id)', 'CREATE INDEX idx_maxbids_lot ON maxbids(lot_id)', 'CREATE INDEX idx_items_order ON order_items(order_id)'] as $ix) {
    try { $pdo->exec($ix); } catch (Throwable $e) { /* existuje */ }
  }
  if ($ver < 2) seed_catalog($pdo);
  if ($ver < 3) seed_archive($pdo);
  if ($ver < 4) {
    // v4: přeškrtnutá původní cena + vánoční akce (−5 % na celý e-shop)
    try { $pdo->query('SELECT price_before FROM products LIMIT 1'); } catch (Throwable $e) { $pdo->exec('ALTER TABLE products ADD COLUMN price_before INT NULL'); }
    $pdo->exec('UPDATE products SET price_before = price_czk, price_czk = ROUND(price_czk * 0.95 / 10) * 10 WHERE price_czk >= 1000 AND (price_before IS NULL OR price_before = 0)');
    foreach (['sale_label' => 'Vánoční akce', 'sale_until' => '2026-12-31'] as $k => $v) {
      $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]);
      $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]);
    }
  }
  if ($ver < 5) {
    // v5: ceníková cena + cena nikdy pod hodnotou zlata v minci
    try { $pdo->query('SELECT price_list FROM products LIMIT 1'); } catch (Throwable $e) { $pdo->exec('ALTER TABLE products ADD COLUMN price_list INT NULL'); }
    $pdo->exec('UPDATE products SET price_list = COALESCE(NULLIF(price_before, 0), price_czk) WHERE price_list IS NULL OR price_list = 0');
    reprice_by_gold();
  }
  if ($ver < 6) {
    // v6: akce i doručení do Vánoc platí pro objednávky do 20. 12.
    foreach (['sale_until' => '2026-12-20', 'xmas_by' => '20. 12.'] as $k => $v) {
      $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]);
      $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]);
    }
    settings(true); reprice_by_gold();
  }
  if ($ver < 7) seed_history($pdo);
  if ($ver < 8) {
    // v8: kamenná prodejna v rekonstrukci – pryč osobní odběr a platba na prodejně
    $sv = function ($k, $v) use ($pdo) { $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]); $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]); };
    $cur = $pdo->query("SELECT k, v FROM settings WHERE k IN ('shipping','payment')")->fetchAll(PDO::FETCH_KEY_PAIR);
    foreach (['shipping' => 'osobne', 'payment' => 'prodejna'] as $k => $drop) if (isset($cur[$k]))
      $sv($k, json_encode(array_values(array_filter(json_decode($cur[$k], true) ?: [], function ($m) use ($drop) { return ($m['code'] ?? '') !== $drop; })), JSON_UNESCAPED_UNICODE));
    $sv('hours', default_settings()['hours']);
  }
  if ($ver < 11) {
    // v11: úschovu (escrow) vede NoCo, s.r.o.; účet se doplní v administraci
    $set = function ($k, $v) use ($pdo) { $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]); $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]); };
    $cur = $pdo->query("SELECT k, v FROM settings WHERE k IN ('escrow_name','escrow_ico','payment')")->fetchAll(PDO::FETCH_KEY_PAIR);
    if (($cur['escrow_name'] ?? '') === '') $set('escrow_name', 'NoCo, s.r.o.');
    if (($cur['escrow_ico'] ?? '') === '') $set('escrow_ico', '28130405');
    if (isset($cur['payment'])) {
      $pm = json_decode($cur['payment'], true) ?: []; $has = false;
      foreach ($pm as &$m) if (($m['code'] ?? '') === 'uschova') { $m['desc'] = 'Peníze leží na odděleném účtu úschovy a prodávajícímu se uvolní až po převzetí zásilky.'; $has = true; } unset($m);
      if (!$has) foreach (json_decode(default_settings()['payment'], true) as $m) if ($m['code'] === 'uschova') $pm[] = $m;
      $set('payment', json_encode(array_values($pm), JSON_UNESCAPED_UNICODE));
    }
  }
  if ($ver < 10) {
    // v10: e-mail pro upozornění na přijaté objednávky
    $pdo->prepare('DELETE FROM settings WHERE k=?')->execute(['notify_email']);
    $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute(['notify_email', 'Naseveci@proton.me']);
  }
  if ($ver < 9) {
    // v9: provozovatel NoCo, s.r.o.; telefon a číslo účtu se na webu nezobrazují
    foreach (['company' => 'NoCo, s.r.o.', 'ico' => '28130405', 'dic' => '', 'address' => 'Masarykovo náměstí 106, 377 01 Jindřichův Hradec', 'phone' => '', 'bank_account' => '', 'iban' => ''] as $k => $v) {
      $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]);
      $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]);
    }
  }
  if ($ver < 12) {
    // v12: ukončené aukce → položky do e-shopu s cenou o 21 % nižší, z aukce zmizí
    convert_ended_auctions($pdo, 0.21);
    $pdo->prepare('UPDATE categories SET intro=? WHERE slug=?')->execute(['Pražské groše, tolary a zlaté dukáty od středověku po první republiku – sběratelské kusy z našich proběhlých aukcí, nyní skladem.', 'historicke-mince']);
  }
  if ($ver < 14) {
    // v14: probíhající aukce – aktuální cena (příhozy i limity) o 35 % nižší
    foreach ($pdo->query('SELECT id, start_czk FROM lots WHERE closed=0')->fetchAll() as $l) {
      $id = (int)$l['id'];
      foreach ($pdo->query("SELECT id, amount FROM bids WHERE lot_id=$id")->fetchAll() as $b) $pdo->prepare('UPDATE bids SET amount=? WHERE id=?')->execute([(int)(round($b['amount'] * 0.65 / 100) * 100), $b['id']]);
      foreach ($pdo->query("SELECT user_id, max_czk FROM maxbids WHERE lot_id=$id")->fetchAll() as $m) $pdo->prepare('UPDATE maxbids SET max_czk=? WHERE lot_id=? AND user_id=?')->execute([(int)(round($m['max_czk'] * 0.65 / 100) * 100), $id, $m['user_id']]);
      $min = (int)$pdo->query("SELECT MIN(amount) FROM bids WHERE lot_id=$id")->fetchColumn();
      if ($min > 0 && $min < (int)$l['start_czk']) $pdo->prepare('UPDATE lots SET start_czk=? WHERE id=?')->execute([$min, $id]);
    }
  }
  if ($ver < 13) {
    // v13: přehlednější kategorie historických mincí + nové položky podle výsledků aukcí (cena o 30 % nižší, ne pod hodnotou zlata)
    restructure_categories($pdo);
    import_extra_products($pdo, 0.30);
  }
  if ($ver < 15) {
    // v15: fotky nových položek z původních aukcí na Aukru
    foreach (json_decode((string)@file_get_contents(__DIR__ . '/extra_products.json'), true) ?: [] as $r)
      if (!empty($r['images'])) $pdo->prepare("UPDATE products SET images=? WHERE name=? AND (images IS NULL OR images='' OR images='[]' OR images LIKE '%extra-%')")->execute([json_encode($r['images']), $r['name']]);
  }
  if ($ver < 16) {
    // v16: další prodané aukce z Aukra od 100 000 Kč jako zboží (cena o 30 % nižší); u starších položek pryč věta o fotkách na vyžádání
    import_extra_products($pdo, 0.30, 'extra_products2.json');
    $pdo->exec("UPDATE products SET description=REPLACE(description, ' Fotografie a podrobný popis stavu této mince zašleme na vyžádání.', '')");
  }
  if ($ver < 17) {
    // v17: 5 dukát 1935 – pryč fotka, která k minci nepatří
    $pdo->prepare('UPDATE products SET images=? WHERE name=?')->execute([json_encode(['aukro-7037157633-1', 'aukro-7037157633-2']), 'Svatováclavský 5 dukát 1935']);
  }
  if ($ver > 0 && $ver < 18) {
    // v18: nové heslo do administrace (původní z instalace zapomenuté); dá se změnit v Nastavení
    $pdo->prepare('DELETE FROM settings WHERE k=?')->execute(['admin_hash']);
    $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute(['admin_hash', '$2y$10$gtokN/x.1jc48HqkfhcCQOxZp0xg18fZ22F.Q/lT7qss1/gc6OU3K']);
  }
  if ($ver < 19) {
    // v19: nová kategorie Militaria a starožitnosti + kozácká šaška (z eBay), cena na dotaz – doplní se v administraci
    if (!(int)$pdo->query("SELECT COUNT(*) FROM categories WHERE slug='militaria'")->fetchColumn())
      $pdo->prepare('INSERT INTO categories(slug, name, intro, sort) VALUES(?,?,?,?)')->execute(['militaria', 'Militaria a starožitnosti',
        'Chladné zbraně a starožitnosti se stříbrným kováním – vybrané sběratelské kusy, každý podrobně nafocený a popsaný. Na vyžádání rádi pošleme další fotografie a doměříme detaily.', 6]);
    import_extra_products($pdo, 0, 'extra_products3.json');
  }
  if ($ver < 20) {
    // v20: šavle – původní celková fotka z eBay ve vylepšené kvalitě místo výřezů
    $pdo->prepare("UPDATE products SET images=? WHERE images LIKE '%ebay-205054739016%'")->execute([json_encode(['ebay-205054739016-full'])]);
  }
  if ($ver < 21) {
    // v21: šavle – kompletní galerie 22 fotek z inzerátu (celek, pochva, kování, rukojeť, čepel, značka), vylepšené, s vodoznakem
    $imgs = [];
    for ($i = 1; $i <= 22; $i++) $imgs[] = sprintf('ebay-205054739016-%02d', $i);
    $pdo->prepare("UPDATE products SET images=? WHERE images LIKE '%ebay-205054739016%'")->execute([json_encode($imgs)]);
  }
  if ($ver < 22) import_extra_products($pdo, 0, 'extra_products4.json'); // v22: 3 meče a 3 dýky (cena na dotaz, fotky doplníme)
  if ($ver < 23) $pdo->exec("UPDATE products SET price_czk=135000, price_list=135000 WHERE images LIKE '%ebay-205054739016%'"); // v23: šaška – pevná cena
  if ($ver < 24) {
    // v24: ceny militarií podle eBay (USD × 22,878 Kč, kurz ČNB 18. 12. 2026, zaokrouhleno nahoru na stovky); šaška – fotky na bílém pozadí
    $u = $pdo->prepare('UPDATE products SET price_czk=?, price_list=? WHERE slug=?');
    foreach ([
      'francouzska-delostrelecka-savle-vz-1829-s-ocelovou-pochvou' => 20900,             // $910
      'jezdecka-savle-ames-1864-americka-obcanska-valka-s-pochvou' => 46400,             // $2 025
      'osmansky-samsir-s-wootzovou-cepeli-turecko-19-stoleti' => 57200,                  // $2 500
      'kavkazsky-kindzal-ve-stribre-s-niellem-carske-rusko-19-stoleti' => 22900,         // $1 000
      'dagestanska-dyka-se-stribrnym-kovanim-a-niellem-prelom-19-a-20-stoleti' => 74400, // $3 250
      'osmanska-dyka-kama-s-inkrustovanou-cepeli-19-stoleti' => 10300,                   // $448,50
    ] as $slug => $price) $u->execute([$price, $price, $slug]);
    $imgs = [];
    for ($i = 1; $i <= 22; $i++) $imgs[] = sprintf('ebay-205054739016-w-%02d', $i);
    $pdo->prepare("UPDATE products SET images=? WHERE images LIKE '%ebay-205054739016%'")->execute([json_encode($imgs)]);
  }
  if ($ver < 25) {
    // v25: fotky militarií z inzerátů – bílé pozadí, šikmý vodoznak (zdroje v _zdroje/ebay/<id>/)
    $u = $pdo->prepare('UPDATE products SET images=? WHERE slug=?');
    foreach ([
      'francouzska-delostrelecka-savle-vz-1829-s-ocelovou-pochvou' => ['147646417813', 12],
      'osmansky-samsir-s-wootzovou-cepeli-turecko-19-stoleti' => ['128242511983', 6],
      'kavkazsky-kindzal-ve-stribre-s-niellem-carske-rusko-19-stoleti' => ['147307403615', 21],
      'dagestanska-dyka-se-stribrnym-kovanim-a-niellem-prelom-19-a-20-stoleti' => ['174583507305', 12],
      'osmanska-dyka-kama-s-inkrustovanou-cepeli-19-stoleti' => ['147328691950', 11],
    ] as $slug => [$id, $n]) {
      $imgs = [];
      for ($i = 1; $i <= $n; $i++) $imgs[] = sprintf('ebay-%s-w-%02d', $id, $i);
      $u->execute([json_encode($imgs), $slug]);
    }
  }
  if ($ver < 26) {
    // v26: jezdecká šavle Ames 1864 – zrušena, uživatel nedodal fotografie
    $pdo->prepare("DELETE FROM products WHERE slug='jezdecka-savle-ames-1864-americka-obcanska-valka-s-pochvou'")->execute();
  }
  if ($ver < 27) {
    // v27: militaria – popisy opravené podle fotografií (rozměry, značení, materiály); úvod kategorie bez „ověřeného původu“ a „ceny na dotaz“
    $u = $pdo->prepare('UPDATE products SET description=?, mint=?, diameter=?, issuer=?, yr=? WHERE slug=? AND category=?');
    foreach (['extra_products3.json', 'extra_products4.json'] as $f)
      foreach (json_decode((string)file_get_contents(APP_ROOT . '/app/' . $f), true) ?: [] as $r)
        if (($r['cat'] ?? '') === 'militaria') $u->execute([$r['desc'], $r['mint'], $r['diam'], $r['issuer'], $r['year'], slugify($r['name']), 'militaria']);
    $pdo->prepare('UPDATE categories SET intro=? WHERE slug=?')->execute(['Chladné zbraně a starožitnosti se stříbrným kováním – vybrané sběratelské kusy, každý podrobně nafocený a popsaný. Na vyžádání rádi pošleme další fotografie a doměříme detaily.', 'militaria']);
  }
  if ($ver < 28) $pdo->exec("UPDATE products SET stock=1, active=1, preorder=0 WHERE images LIKE '%ebay-205054739016%'"); // v28: šaška znovu skladem
  if ($ver < 29) foreach (['sale_until' => '2026-12-21', 'xmas_by' => '21. 12.'] as $k => $v) { // v29: akce a doručení do Vánoc prodlouženy do 21. 12.
    $pdo->prepare('DELETE FROM settings WHERE k=?')->execute([$k]);
    $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute([$k, $v]);
  }
  if ($ver < 30) {
    // v30: kavkazská šaška s rohovou rukojetí (eBay 201883931592), 48 000 Kč, už rezervovaná
    import_extra_products($pdo, 0, 'extra_products5.json');
    $pdo->prepare('UPDATE products SET badge=? WHERE slug=?')->execute(['Rezervováno', 'kavkazska-saska-guzunov-s-rohovou-rukojeti-a-pochvou-carske-rusko-kolem-1900']);
  }
  if ($ver < 31) { // v31: šaška Guzunov znovu normálně k nákupu, „Rezervováno“ jen v názvu
    $slug = 'kavkazska-saska-guzunov-s-rohovou-rukojeti-a-pochvou-carske-rusko-kolem-1900';
    $name = (string)$pdo->query('SELECT name FROM products WHERE slug=' . $pdo->quote($slug))->fetchColumn();
    if ($name !== '') $pdo->prepare('UPDATE products SET badge=?, name=? WHERE slug=?')->execute(['', strpos($name, 'REZERVOVÁNO') === false ? $name . ' · REZERVOVÁNO' : $name, $slug]);
  }
  if ($ver < 32) { // v32: šaška Guzunov – lepší fotky (AI zvětšení, neutrální barva oceli)
    $imgs = []; for ($i = 1; $i <= 12; $i++) $imgs[] = sprintf('ebay-201883931592-x-%02d', $i);
    $pdo->prepare('UPDATE products SET images=? WHERE slug=?')->execute([json_encode($imgs), 'kavkazska-saska-guzunov-s-rohovou-rukojeti-a-pochvou-carske-rusko-kolem-1900']);
  }
  if ($ver < 33) { // v33: nové heslo do administrace (původní neznámé); dá se změnit v Nastavení
    $pdo->prepare('DELETE FROM settings WHERE k=?')->execute(['admin_hash']);
    $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute(['admin_hash', '$2y$10$EdA3YrQLADI/5fitul283e.g7rP/CoUfgAKr6RR4Ud.FIGn.zQ7ZK']);
  }
  $pdo->prepare('DELETE FROM settings WHERE k=?')->execute(['schema_version']);
  $pdo->prepare('INSERT INTO settings(k, v) VALUES(?, ?)')->execute(['schema_version', (string)SCHEMA_VERSION]);
}

/** v13: Historické mince se dělí na Svatováclavské dukáty, Rakousko-uherské zlato a Středověk a raný novověk. */
function restructure_categories(PDO $pdo): void {
  $cats = [
    ['zlate-mince-cnb', null, null, 0], ['sberatelske-razby', null, null, 1], ['dukaty', null, null, 2],
    ['svatovaclavske-dukaty', 'Svatováclavské dukáty', 'Zlaté svatováclavské dukáty a jejich násobky ražené v Kremnici od roku 1923 – nejoblíbenější sběratelské zlato u nás. Od jednoho dukátu po desetidukát a limitované novoražby.', 3],
    ['rakousko-uherske-zlato', 'Rakousko-uherské zlato', 'Zlaté desetikoruny, dvacetikoruny a stokoruny z doby Františka Josefa I. a Karla I., včetně slavné stokoruny Dáma v oblacích.', 4],
    ['historicke-mince', 'Středověk a raný novověk', 'Pražské groše, tolary a zlaté dukáty od středověku po konec 18. století – sběratelské kusy z našich proběhlých aukcí, nyní skladem.', 5],
  ];
  foreach ($cats as [$slug, $name, $intro, $sort]) {
    $exists = (int)$pdo->query('SELECT COUNT(*) FROM categories WHERE slug=' . $pdo->quote($slug))->fetchColumn();
    if (!$exists) $pdo->prepare('INSERT INTO categories(slug, name, intro, sort) VALUES(?,?,?,?)')->execute([$slug, $name, $intro, $sort]);
    elseif ($name !== null) $pdo->prepare('UPDATE categories SET name=?, intro=?, sort=? WHERE slug=?')->execute([$name, $intro, $sort, $slug]);
    else $pdo->prepare('UPDATE categories SET sort=? WHERE slug=?')->execute([$sort, $slug]);
  }
  $pdo->exec("UPDATE products SET category='svatovaclavske-dukaty' WHERE category='historicke-mince' AND (name LIKE 'Svatováclavský%' OR name LIKE 'Sada svatováclavských%')");
  $pdo->exec("UPDATE products SET category='rakousko-uherske-zlato' WHERE category='historicke-mince' AND name LIKE 'František Josef I.%'");
}

/** v13: položky z app/extra_products.json; cena = prodejní cena z aukce snížená o $discount, nejméně hodnota zlata v minci. */
function import_extra_products(PDO $pdo, float $discount, string $name = 'extra_products.json'): void {
  $file = __DIR__ . '/' . $name;
  if (!is_file($file)) return;
  settings(true);
  $ins = $pdo->prepare('INSERT INTO products(slug,name,category,yr,issuer,mint,weight_g,fineness,diameter,grade,mintage,price_czk,price_list,stock,badge,preorder,featured,active,description,images,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,0,0,1,?,?,?)');
  foreach (json_decode(file_get_contents($file), true) ?: [] as $i => $r) {
    $slug = slugify($r['name']); $n = 2; $try = $slug;
    while ($pdo->query('SELECT COUNT(*) FROM products WHERE slug=' . $pdo->quote($try))->fetchColumn()) $try = $slug . '-' . $n++;
    $price = (int)(round($r['sold'] * (1 - $discount) / 10) * 10);
    $price = max($price, gold_value(['weight_g' => $r['weight'], 'fineness' => $r['fineness']]));
    $ins->execute([$try, $r['name'], $r['cat'], $r['year'], $r['issuer'], $r['mint'], $r['weight'], $r['fineness'], $r['diam'], $r['grade'], '', $price, $price, '', $r['desc'], json_encode($r['images'] ?? []), db_now(time() + $i)]);
  }
}

/**
 * Převede položky ukončených aukcí do e-shopu (cena = konečná cena nebo vyvolávací cena u neprodaných, snížená o $discount)
 * a smaže je z aukce včetně příhozů; prázdné ukončené aukce se smažou. Položky s reálným vítězem se nechají být.
 */
function convert_ended_auctions(PDO $pdo, float $discount): array {
  $now = db_now(); $done = []; $touched = [];
  $lots = $pdo->query('SELECT l.*, u.login AS wlogin FROM lots l LEFT JOIN users u ON u.id = l.winner_id WHERE l.closed = 1 OR l.ends_at <= ' . $pdo->quote($now) . ' ORDER BY l.auction_id, l.lot_no')->fetchAll();
  $ins = $pdo->prepare('INSERT INTO products(slug,name,category,yr,issuer,mint,weight_g,fineness,diameter,grade,mintage,price_czk,price_list,stock,badge,preorder,featured,active,description,images,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,0,0,1,?,?,?)');
  foreach ($lots as $l) {
    if (!empty($l['order_id'])) continue;
    if (!empty($l['winner_id']) && strpos((string)$l['wlogin'], 'demo') !== 0) continue; // skutečný vítěz – nechat
    $base = (int)($l['hammer_czk'] ?: $l['start_czk']);
    $price = max(10, (int)(round($base * (1 - $discount) / 10) * 10));
    $slug = slugify($l['title']); $n = 2; $try = $slug;
    while ($pdo->query('SELECT COUNT(*) FROM products WHERE slug=' . $pdo->quote($try))->fetchColumn()) $try = $slug . '-' . $n++;
    $ins->execute([$try, $l['title'], $l['category'], $l['yr'], '', '', $l['weight_g'], '', '', $l['grade'], '', $price, $price, '', $l['description'], $l['images'], $now]);
    foreach (['bids', 'maxbids', 'watchlist'] as $tb) $pdo->exec("DELETE FROM $tb WHERE lot_id = " . (int)$l['id']);
    $pdo->exec('DELETE FROM lots WHERE id = ' . (int)$l['id']);
    $done[] = [$l['title'], $base, $price]; $touched[$l['auction_id']] = true;
  }
  foreach (array_keys($touched) as $aid) {
    if (!(int)$pdo->query('SELECT COUNT(*) FROM lots WHERE auction_id = ' . (int)$aid)->fetchColumn()) $pdo->exec('DELETE FROM auctions WHERE id = ' . (int)$aid);
  }
  return $done;
}

function seed_catalog(PDO $pdo): void {
  $c = json_decode(file_get_contents(__DIR__ . '/catalog.json'), true);
  foreach (['order_items', 'bids', 'maxbids', 'watchlist', 'lots', 'auctions', 'products', 'categories'] as $tb) $pdo->exec("DELETE FROM $tb");
  $ins = $pdo->prepare('INSERT INTO categories(slug, name, intro, sort) VALUES(?,?,?,?)');
  foreach ($c['categories'] as $i => $r) $ins->execute([$r['slug'], $r['name'], $r['intro'], $i]);

  $ins = $pdo->prepare('INSERT INTO products(slug,name,category,yr,issuer,mint,weight_g,fineness,diameter,grade,mintage,price_czk,stock,badge,preorder,featured,active,description,images,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)');
  $n = count($c['products']);
  foreach ($c['products'] as $i => $r) {
    $ins->execute([$r['slug'], $r['name'], $r['category'], $r['year'], $r['issuer'], $r['mint'], $r['weight'], $r['fineness'], $r['diameter'], $r['grade'], $r['mintage'] ?? '',
      $r['price'], $r['stock'], $r['badge'] ?? '', $r['preorder'] ?? 0, $r['featured'] ?? 0, $r['description'], json_encode($r['images']), db_now(time() - ($n - $i) * 3600)]);
  }

  // Demo dražitelé – mají náhodné heslo, nelze se za ně přihlásit.
  $demo = [];
  foreach (['Sběratel z Brna', 'Numis_Plzeň', 'dukátník'] as $k => $alias) {
    $login = 'demo' . ($k + 1) . '@utridukatu.invalid';
    $id = $pdo->query('SELECT id FROM users WHERE login=' . $pdo->quote($login))->fetchColumn();
    if (!$id) {
      $pdo->prepare('INSERT INTO users(login, email, pass_hash, alias, created_at, name) VALUES(?,?,?,?,?,?)')->execute([$login, $login, password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT), $alias, db_now(), $alias]);
      $id = $pdo->lastInsertId();
    }
    $demo[] = (int)$id;
  }
  $insA = $pdo->prepare('INSERT INTO auctions(no, title, intro, starts_at, ends_at, published) VALUES(?,?,?,?,?,1)');
  $aid = [];
  foreach ($c['auctions'] as $a) {
    $end = strtotime('today 19:00') + $a['days_end'] * 86400;
    $insA->execute([$a['no'], $a['title'], $a['intro'], db_now(strtotime('today 10:00') + $a['days_start'] * 86400), db_now($end)]);
    $aid[$a['no']] = [(int)$pdo->lastInsertId(), $end];
  }
  $insL = $pdo->prepare('INSERT INTO lots(auction_id, lot_no, slug, title, category, yr, weight_g, grade, description, images, start_czk, est_low, est_high, ends_at, closed) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)');
  $insB = $pdo->prepare('INSERT INTO bids(lot_id, user_id, amount, auto, created_at) VALUES(?,?,?,?,?)');
  $insM = $pdo->prepare('INSERT INTO maxbids(lot_id, user_id, max_czk, created_at) VALUES(?,?,?,?)');
  foreach ($c['lots'] as $l) {
    [$auctionId, $end] = $aid[$l['auction']];
    $insL->execute([$auctionId, $l['no'], slugify($l['title']), $l['title'], $l['category'], $l['year'], $l['weight'], $l['grade'], $l['description'], json_encode($l['images']),
      $l['start'], $l['lo'], $l['hi'], db_now($end + ($l['no'] - 1) * 60)]);
    $lotId = (int)$pdo->lastInsertId();
    $nb = count($l['bids']); $last = [];
    foreach ($l['bids'] as $i => $amt) {
      $u = $demo[$i % 3];
      $ts = db_now(time() - ($nb - $i) * 4 * 3600);
      $insB->execute([$lotId, $u, $amt, 0, $ts]);
      $last[$u] = [$amt, $ts];
    }
    foreach ($last as $u => [$amt, $ts]) $insM->execute([$lotId, $u, $amt, $ts]);
  }
}

/** v3: proběhlá aukce dukátů (archiv s výsledky) jako aukce č. 1, ostatní se přečíslují. */
function seed_archive(PDO $pdo, bool $renumber = true): void {
  if ($renumber) foreach ($pdo->query('SELECT id, no FROM auctions ORDER BY no DESC')->fetchAll() as $a)
    $pdo->prepare('UPDATE auctions SET no=? WHERE id=?')->execute([$a['no'] + 1, $a['id']]);
  $demo = array_map('intval', $pdo->query("SELECT id FROM users WHERE login LIKE 'demo%@utridukatu.invalid' ORDER BY id")->fetchAll(PDO::FETCH_COLUMN));
  if (!$demo) { $pdo->prepare('INSERT INTO users(login, email, pass_hash, alias, created_at) VALUES(?,?,?,?,?)')->execute(['demo1@utridukatu.invalid', 'demo1@utridukatu.invalid', password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT), 'Sběratel z Brna', db_now()]); $demo = [(int)$pdo->lastInsertId()]; }
  $start = strtotime('today 10:00') - 45 * 86400; $end = strtotime('today 19:00') - 38 * 86400;
  $pdo->prepare('INSERT INTO auctions(no, title, intro, starts_at, ends_at, published) VALUES(?,?,?,?,?,1)')->execute([1, 'Historické mince – groše, tolary a dukáty',
    'Proběhlá aukce historických mincí: pražské groše Václava II., tolary Leopolda I., dukáty Karla VI. a Marie Terezie, ražby Františka Josefa I. a svatováclavské dukáty první republiky. Výsledky slouží jako orientační přehled cen (ilustrační data).', db_now($start), db_now($end)]);
  $aid = (int)$pdo->lastInsertId();
  $insL = $pdo->prepare('INSERT INTO lots(auction_id, lot_no, slug, title, category, yr, weight_g, grade, description, images, start_czk, est_low, est_high, ends_at, closed, winner_id, hammer_czk, order_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,0)');
  $insB = $pdo->prepare('INSERT INTO bids(lot_id, user_id, amount, auto, created_at) VALUES(?,?,?,0,?)');
  $insM = $pdo->prepare('INSERT INTO maxbids(lot_id, user_id, max_czk, created_at) VALUES(?,?,?,?)');
  foreach (json_decode(file_get_contents(__DIR__ . '/archive.json'), true) as $l) {
    $lotEnd = $end + ($l['no'] - 1) * 60; $n = (int)$l['bids']; $h = (int)$l['hammer'];
    $winner = $n ? $demo[($n - 1) % count($demo)] : null;
    $insL->execute([$aid, $l['no'], slugify($l['title']), $l['title'], 'historicke-mince', $l['year'], $l['weight'], $l['grade'], $l['description'], json_encode($l['images']),
      $l['start'], (int)round($l['start'] * 1.1, -2), (int)round($l['start'] * 1.4, -2), db_now($lotEnd), $winner, $n ? $h : null]);
    $lid = (int)$pdo->lastInsertId();
    for ($i = 0; $i < $n; $i++) {
      $amt = $i === $n - 1 ? $h : (int)round($l['start'] + ($h - $l['start']) * $i / max(1, $n - 1), -2);
      $insB->execute([$lid, $demo[$i % count($demo)], $amt, db_now($lotEnd - ($n - $i) * 5 * 3600)]);
    }
    if ($n) $insM->execute([$lid, $winner, $h, db_now($lotEnd - 3600)]);
  }
}

/** v7: kategorie Novodobé dukáty / Historické mince, archivní aukce jen s historickými mincemi. */
function seed_history(PDO $pdo): void {
  $pdo->exec("UPDATE categories SET name='Novodobé dukáty' WHERE slug='dukaty'");
  if (!$pdo->query("SELECT COUNT(*) FROM categories WHERE slug='historicke-mince'")->fetchColumn())
    $pdo->prepare('INSERT INTO categories(slug, name, intro, sort) VALUES(?,?,?,?)')->execute(['historicke-mince', 'Historické mince',
      'Pražské groše, tolary a zlaté dukáty od středověku po první republiku – výsledky našich proběhlých aukcí.', 9]);
  $old = $pdo->query("SELECT id, no FROM auctions WHERE title='Svatováclavské a historické dukáty'")->fetch();
  if (!$old) return;
  $ids = 'SELECT id FROM lots WHERE auction_id=' . (int)$old['id'];
  foreach (['bids', 'maxbids', 'watchlist'] as $tb) $pdo->exec("DELETE FROM $tb WHERE lot_id IN ($ids)");
  $pdo->exec('DELETE FROM lots WHERE auction_id=' . (int)$old['id']);
  $pdo->exec('DELETE FROM auctions WHERE id=' . (int)$old['id']);
  seed_archive($pdo, false);
}
/** Hodnota ryzího zlata v minci v Kč (podle nastavené ceny za gram). */
function gold_value(array $p): int {
  $f = (float)str_replace(',', '.', explode('/', (string)($p['fineness'] ?? ''))[0]);
  if ($f > 1) $f /= 1000;
  return (int)(ceil((float)$p['weight_g'] * $f * (float)setting('gold_czk_g', '0') / 10) * 10);
}
/**
 * Přepočet cen: cena nikdy pod hodnotou zlata; při aktivní akci sleva sale_pct %, ale jen do hodnoty zlata.
 * Vrací seznam [název, nová cena, hodnota zlata] u produktů, které musely jít na cenu zlata.
 */
function reprice_by_gold(): array {
  $until = setting('sale_until'); $active = $until !== '' && strtotime($until . ' 23:59:59') >= time();
  $pct = max(0, min(90, (float)setting('sale_pct', '0'))) / 100; $floored = [];
  foreach (rows('SELECT * FROM products') as $p) {
    $list = (int)($p['price_list'] ?: $p['price_czk']); $gold = gold_value($p);
    $base = max($list, $gold); $price = $base; $before = null;
    if ($active && $pct > 0) { $s = max((int)(round($base * (1 - $pct) / 10) * 10), $gold); if ($s < $base) { $price = $s; $before = $base; } }
    if ($gold > 0 && $price === $gold) $floored[] = [$p['name'], $price, $gold];
    q('UPDATE products SET price_czk=?, price_before=? WHERE id=?', [$price, $before, $p['id']]);
  }
  return $floored;
}
