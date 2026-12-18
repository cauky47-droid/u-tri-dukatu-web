<?php
// v2.1 – vynucené znovunahrání
/* ---------- Aukce ---------- */
const SNIPE_WINDOW = 120; // příhoz v posledních 2 min prodlouží konec položky o 2 min

function bid_step(int $n): int {
  if ($n < 1000) return 50;
  if ($n < 5000) return 100;
  if ($n < 10000) return 200;
  if ($n < 20000) return 500;
  if ($n < 50000) return 1000;
  if ($n < 100000) return 2000;
  return 5000;
}
function lot_url(array $l): string { return url('aukce/' . ($l['auction_no'] ?? val('SELECT no FROM auctions WHERE id=?', [$l['auction_id']])) . '/' . $l['lot_no'] . '-' . $l['slug']); }
function lot_images(array $l): array { return json_decode((string)($l['images'] ?? '[]'), true) ?: []; }

function auction_state(array $a): string {
  $now = db_now();
  if ($now < $a['starts_at']) return 'upcoming';
  $last = val('SELECT MAX(ends_at) FROM lots WHERE auction_id=?', [$a['id']]) ?: $a['ends_at'];
  return $now < $last ? 'live' : 'closed';
}
function auction_state_label(string $s): string { return ['upcoming' => 'Připravujeme', 'live' => 'Probíhá', 'closed' => 'Ukončená'][$s] ?? $s; }

/** Uzavře položky, kterým vypršel čas (líně, při načtení stránky). */
function close_expired_lots(): void {
  $due = rows('SELECT id FROM lots WHERE closed=0 AND ends_at<=?', [db_now()]);
  foreach ($due as $d) {
    $top = row('SELECT user_id, amount FROM bids WHERE lot_id=? ORDER BY amount DESC, id ASC LIMIT 1', [$d['id']]);
    q('UPDATE lots SET closed=1, winner_id=?, hammer_czk=? WHERE id=? AND closed=0', [$top['user_id'] ?? null, $top['amount'] ?? null, $d['id']]);
    if ($top && ($u = row('SELECT email, alias FROM users WHERE id=?', [$top['user_id']])) && strpos($u['email'], '.invalid') === false) {
      $l = row('SELECT * FROM lots WHERE id=?', [$d['id']]);
      send_mail($u['email'], 'Vydražili jste: ' . $l['title'], "Dobrý den,\n\ngratulujeme, položku „{$l['title']}“ jste vydražili za " . czk($l['hammer_czk']) .
        " (+ aukční přirážka " . (int)premium_pct() . " %).\nObjednávku dopravy a platby dokončíte v účtu v sekci Vydražené položky.\n\n" . setting('shop_name'));
    }
  }
}

/** Aktuální stav položky pro výpis i AJAX. */
function lot_state(array $l, ?array $u = null): array {
  $top = row('SELECT b.user_id, b.amount, u.alias FROM bids b LEFT JOIN users u ON u.id=b.user_id WHERE b.lot_id=? ORDER BY b.amount DESC, b.id ASC LIMIT 1', [$l['id']]);
  $count = (int)val('SELECT COUNT(*) FROM bids WHERE lot_id=?', [$l['id']]);
  $price = $top ? (int)$top['amount'] : (int)$l['start_czk'];
  $min = $top ? $price + bid_step($price) : (int)$l['start_czk'];
  $now = time(); $end = strtotime($l['ends_at']);
  $st = ['price' => $price, 'min' => $min, 'count' => $count, 'endsAt' => date('c', $end), 'endsTs' => $end, 'left' => max(0, $end - $now),
    'closed' => (bool)$l['closed'] || $end <= $now, 'hasBids' => (bool)$top, 'leader' => $top['alias'] ?? null, 'you' => null, 'yourMax' => null];
  $a = row('SELECT starts_at FROM auctions WHERE id=?', [$l['auction_id']]);
  $st['notStarted'] = $a && db_now() < $a['starts_at'];
  if ($u) {
    $mx = row('SELECT max_czk FROM maxbids WHERE lot_id=? AND user_id=?', [$l['id'], $u['id']]);
    if ($mx) { $st['yourMax'] = (int)$mx['max_czk']; $st['you'] = $top && (int)$top['user_id'] === (int)$u['id'] ? 'leading' : 'outbid'; }
    if ($st['closed'] && $top && (int)$top['user_id'] === (int)$u['id']) $st['you'] = 'won';
  }
  return $st;
}

function bid_history(int $lotId, ?array $u = null, int $limit = 30): array {
  $r = rows("SELECT b.*, u.alias FROM bids b LEFT JOIN users u ON u.id=b.user_id WHERE b.lot_id=? ORDER BY b.amount DESC, b.id DESC LIMIT $limit", [$lotId]);
  return array_map(function ($b) use ($u) {
    return ['amount' => (int)$b['amount'], 'who' => ($u && (int)$b['user_id'] === (int)$u['id']) ? 'Vy' : ($b['alias'] ?: 'Dražitel'), 'auto' => (bool)$b['auto'], 'at' => date('j. n. H:i:s', strtotime($b['created_at']))];
  }, $r);
}

/**
 * Příhoz s automatickým přihazováním (proxy bidding).
 * Uživatel zadá maximum; systém za něj přihazuje o minimální krok, dokud jej někdo nepřeplatí.
 * Při shodě maxim vyhrává dřívější. Vrací [ok(bool), zpráva].
 */
function place_bid(int $lotId, array $u, int $max): array {
  $pdo = db();
  $pdo->beginTransaction();
  try {
    $l = row('SELECT * FROM lots WHERE id=?' . (is_sqlite() ? '' : ' FOR UPDATE'), [$lotId]);
    if (!$l) throw new RuntimeException('Položka neexistuje.');
    $a = row('SELECT * FROM auctions WHERE id=?', [$l['auction_id']]);
    if (db_now() < $a['starts_at']) throw new RuntimeException('Aukce ještě nezačala.');
    if ($l['closed'] || strtotime($l['ends_at']) <= time()) throw new RuntimeException('Dražba této položky už skončila.');
    $st = lot_state($l, $u);
    if ($max < $st['min']) throw new RuntimeException('Minimální příhoz je ' . czk($st['min']) . '.');
    if ($max > 50000000) throw new RuntimeException('Částka je příliš vysoká.');
    if ($st['you'] === 'leading' && $max <= (int)$st['yourMax']) throw new RuntimeException('Už vedete. Nové maximum musí být vyšší než stávající ' . czk($st['yourMax']) . '.');
    if ($max % 50 !== 0) throw new RuntimeException('Částku zadejte zaokrouhlenou na 50 Kč.');

    $now = db_now();
    $mine = row('SELECT * FROM maxbids WHERE lot_id=? AND user_id=?', [$lotId, $u['id']]);
    if ($mine) q('UPDATE maxbids SET max_czk=?, created_at=? WHERE id=?', [$max, $now, $mine['id']]);
    else q('INSERT INTO maxbids(lot_id, user_id, max_czk, created_at) VALUES(?,?,?,?)', [$lotId, $u['id'], $max, $now]);

    $prevTop = row('SELECT user_id, amount FROM bids WHERE lot_id=? ORDER BY amount DESC, id ASC LIMIT 1', [$lotId]);
    $mb = rows('SELECT * FROM maxbids WHERE lot_id=? ORDER BY max_czk DESC, created_at ASC, id ASC LIMIT 2', [$lotId]);
    $leader = $mb[0]; $second = $mb[1] ?? null;
    $start = (int)$l['start_czk'];
    if ($second) $price = min((int)$leader['max_czk'], max($start, (int)$second['max_czk'] + bid_step((int)$second['max_czk'])));
    else $price = $prevTop ? max((int)$prevTop['amount'], $start) : $start;
    if ((int)$leader['max_czk'] === (int)($second['max_czk'] ?? -1)) $price = (int)$leader['max_czk'];

    // Viditelné příhozy: nejprve maximum přebitého dražitele, potom aktuální cena vedoucího
    $prevAmt = $prevTop ? (int)$prevTop['amount'] : 0;
    $ins = function ($uid, $amt) use ($lotId, $now, $u) { q('INSERT INTO bids(lot_id, user_id, amount, auto, created_at) VALUES(?,?,?,?,?)', [$lotId, $uid, $amt, (int)$uid !== (int)$u['id'] ? 1 : 0, $now]); };
    if ($second && (int)$second['max_czk'] > $prevAmt && (int)$second['max_czk'] < $price) $ins($second['user_id'], (int)$second['max_czk']);
    if (!$prevTop || $price > $prevAmt || (int)$prevTop['user_id'] !== (int)$leader['user_id']) $ins($leader['user_id'], $price);

    // Ochrana proti „sniperům“
    if (strtotime($l['ends_at']) - time() < SNIPE_WINDOW) q('UPDATE lots SET ends_at=? WHERE id=?', [db_now(time() + SNIPE_WINDOW), $lotId]);

    $pdo->commit();
  } catch (Throwable $ex) {
    $pdo->rollBack();
    return [false, $ex instanceof RuntimeException ? $ex->getMessage() : 'Příhoz se nepodařilo uložit. Zkuste to prosím znovu.'];
  }
  $l = row('SELECT * FROM lots WHERE id=?', [$lotId]);
  $st = lot_state($l, $u);
  if ($prevTop && (int)$prevTop['user_id'] !== (int)$u['id'] && $st['you'] === 'leading') notify_outbid((int)$prevTop['user_id'], $l);
  if ($st['you'] === 'leading') return [true, 'Vedete s cenou ' . czk($st['price']) . '. Vaše maximum ' . czk($max) . ' za vás přihazuje automaticky.'];
  return [true, 'Příhoz přijat, ale jiný dražitel má vyšší maximum. Aktuální cena je ' . czk($st['price']) . '.'];
}

function notify_outbid(int $uid, array $l): void {
  $u = row('SELECT email FROM users WHERE id=?', [$uid]);
  if (!$u || strpos((string)$u['email'], '.invalid') !== false) return;
  send_mail($u['email'], 'Byli jste přehozeni: ' . $l['title'], "Dobrý den,\n\nu položky „{$l['title']}“ vás jiný dražitel přehodil. Aktuální cena: " . czk(lot_state($l)['price']) . ".\n\nPřihodit můžete zde: " . lot_url($l) . "\n\n" . setting('shop_name'));
}

/** Přepočet po smazání příhozu v administraci: smaže i maximum dražitele a přepočítá viditelné příhozy. */
function recalc_lot(int $lotId): void {
  q('DELETE FROM bids WHERE lot_id=? AND user_id NOT IN (SELECT user_id FROM maxbids WHERE lot_id=?)', [$lotId, $lotId]);
}
