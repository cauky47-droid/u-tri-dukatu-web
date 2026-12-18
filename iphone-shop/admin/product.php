<?php
require __DIR__ . '/_auth.php';
require_admin();

$imgDir = __DIR__ . '/../assets/img/products/';
$id = (int)($_GET['id'] ?? $_POST['id'] ?? 0);
$p = $id ? q('SELECT * FROM products WHERE id = ?', [$id])->fetch() : null;
if ($id && !$p) fail(404, 'Produkt neexistuje.');

$p = $p ?: ['id' => 0, 'slug' => '', 'name' => '', 'brand' => 'Apple', 'category' => (($_GET['kat'] ?? '') === 'accessory' ? 'accessory' : 'phone'),
            'opt1_label' => (($_GET['kat'] ?? '') === 'accessory' ? 'Pro model' : 'Úložiště'), 'opt2_label' => 'Barva', 'series' => '', 'body_type' => (($_GET['kat'] ?? '') === 'accessory' ? 'acc' : 'std'), 'tagline' => '', 'description' => '',
            'specs' => '', 'image' => '', 'is_active' => 1, 'is_featured' => 0, 'sort_order' => 0];
$variants = $id ? q('SELECT * FROM variants WHERE product_id = ? ORDER BY sort_order, id', [$id])->fetchAll() : [];
$err = [];

function list_images($dir) {
    $out = [];
    foreach ((array)glob($dir . '*.{jpg,jpeg,png,webp}', GLOB_BRACE) as $f) { $out[] = basename($f); }
    natcasesort($out);
    return array_values($out);
}

// uloží nahrané soubory, vrátí [názvy, chyby]
function save_uploads($field, $dir, $prefix) {
    $saved = []; $errors = [];
    if (empty($_FILES[$field]) || !is_array($_FILES[$field]['name'])) return [$saved, $errors];
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    foreach ($_FILES[$field]['name'] as $i => $orig) {
        $code = $_FILES[$field]['error'][$i];
        if ($code === UPLOAD_ERR_NO_FILE) continue;
        if ($code !== UPLOAD_ERR_OK) { $errors[] = "$orig: nahrání selhalo (kód $code)."; continue; }
        $tmp = $_FILES[$field]['tmp_name'][$i];
        if ($_FILES[$field]['size'][$i] > 2 * 1024 * 1024) { $errors[] = "$orig: soubor je větší než 2 MB."; continue; }
        $info = @getimagesize($tmp);
        if (!$info || !isset($types[$info[2]])) { $errors[] = "$orig: povolené jsou jen JPG, PNG a WebP."; continue; }
        $base = slugify(pathinfo($orig, PATHINFO_FILENAME));
        $name = $prefix . '-' . $base . '.' . $types[$info[2]];
        $n = 2;
        while (is_file($dir . $name)) { $name = $prefix . '-' . $base . '-' . $n++ . '.' . $types[$info[2]]; }
        if (!@move_uploaded_file($tmp, $dir . $name)) { $errors[] = "$orig: nepodařilo se uložit (práva složky assets/img/products?)."; continue; }
        @chmod($dir . $name, 0644);
        $saved[] = $name;
    }
    return [$saved, $errors];
}

if (is_post()) {
    csrf_check();
    $action = (string)($_POST['action'] ?? 'save');

    if ($action === 'delete' && $id) {
        $used = (int)q('SELECT COUNT(*) FROM order_items oi JOIN variants v ON v.id = oi.variant_id WHERE v.product_id = ?', [$id])->fetchColumn();
        if ($used) {
            q('UPDATE products SET is_active = 0 WHERE id = ?', [$id]);
            flash('Produkt má objednávky, proto byl jen skryt.');
        } else {
            q('DELETE FROM products WHERE id = ?', [$id]);
            flash('Produkt smazán.');
        }
        redirect('admin/products.php');
    }

    $images = list_images($imgDir);
    $in = [
        'name' => mb_substr(trim((string)($_POST['name'] ?? '')), 0, 120),
        'slug' => trim((string)($_POST['slug'] ?? '')),
        'series' => mb_substr(trim((string)($_POST['series'] ?? '')), 0, 40),
        'body_type' => in_array($_POST['body_type'] ?? '', ['pro', 'air', 'std', 'acc'], true) ? $_POST['body_type'] : 'std',
        'brand' => mb_substr(trim((string)($_POST['brand'] ?? '')), 0, 60) ?: 'Apple',
        'category' => isset(categories()[$_POST['category'] ?? '']) ? $_POST['category'] : 'phone',
        'opt1_label' => mb_substr(trim((string)($_POST['opt1_label'] ?? '')), 0, 40) ?: 'Úložiště',
        'opt2_label' => mb_substr(trim((string)($_POST['opt2_label'] ?? '')), 0, 40) ?: 'Barva',
        'tagline' => mb_substr(trim((string)($_POST['tagline'] ?? '')), 0, 200),
        'description' => trim((string)($_POST['description'] ?? '')),
        'specs' => trim((string)($_POST['specs'] ?? '')),
        'image' => (string)($_POST['image'] ?? ''),
        'is_active' => empty($_POST['is_active']) ? 0 : 1,
        'is_featured' => empty($_POST['is_featured']) ? 0 : 1,
        'sort_order' => (int)($_POST['sort_order'] ?? 0),
    ];
    $in['slug'] = slugify($in['slug'] !== '' ? $in['slug'] : $in['name']);
    if (mb_strlen($in['name']) < 2) $err['name'] = 'Zadejte název.';
    if (q('SELECT id FROM products WHERE slug = ? AND id <> ?', [$in['slug'], $id])->fetch()) $err['slug'] = 'Tuto adresu už má jiný produkt.';

    // nahrané fotky
    [$uploaded, $upErr] = save_uploads('photos', $imgDir, $in['slug']);
    foreach ($upErr as $m) flash($m, 'err');
    $images = array_merge($images, $uploaded);
    if ($in['image'] !== '' && !in_array($in['image'], $images, true)) $in['image'] = '';
    if ($in['image'] === '' && $uploaded && !$variants) $in['image'] = $uploaded[0];

    // varianty
    $rows = [];
    $seen = [];
    foreach ((array)($_POST['v'] ?? []) as $k => $r) {
        $r = (array)$r;
        $vid = (int)($r['id'] ?? 0);
        $del = !empty($r['del']);
        $storage = mb_substr(trim((string)($r['storage'] ?? '')), 0, 20);
        $color = mb_substr(trim((string)($r['color'] ?? '')), 0, 60);
        if (!$vid && $storage === '' && $color === '') continue; // prázdný nový řádek
        $hex = strtolower(trim((string)($r['hex'] ?? '#888888')));
        if (!preg_match('~^#[0-9a-f]{6}$~', $hex)) $hex = '#888888';
        $img = (string)($r['image'] ?? '');
        if ($img !== '' && !in_array($img, $images, true)) $img = '';
        $row = ['id' => $vid, 'del' => $del, 'storage' => $storage, 'color' => $color, 'hex' => $hex,
                'price' => max(0, (int)preg_replace('~\D~', '', (string)($r['price'] ?? '0'))),
                'stock' => max(0, (int)($r['stock'] ?? 0)),
                'sku' => mb_substr(trim((string)($r['sku'] ?? '')), 0, 40), 'image' => $img, 'sort' => (int)($r['sort'] ?? 0)];
        if (!$del) {
            if ($storage === '' || $color === '') $err['variants'] = 'Každá varianta musí mít vyplněné obě volby (např. úložiště i barvu).';
            elseif ($row['price'] <= 0) $err['variants'] = 'Varianta ' . $storage . ' ' . $color . ' nemá cenu.';
            $key = mb_strtolower($storage . '|' . $color);
            if (isset($seen[$key])) $err['variants'] = 'Kombinace ' . $storage . ' / ' . $color . ' je zadaná dvakrát.';
            $seen[$key] = true;
        }
        $rows[] = $row;
    }

    if (!$err) {
        $pdo = db();
        $pdo->beginTransaction();
        try {
            $vals = [$in['slug'], $in['name'], $in['brand'], $in['category'], $in['series'], $in['body_type'], $in['opt1_label'], $in['opt2_label'],
                     $in['tagline'], $in['description'], $in['specs'], $in['image'] !== '' ? $in['image'] : null, $in['is_active'], $in['is_featured'], $in['sort_order']];
            if ($id) {
                q('UPDATE products SET slug=?, name=?, brand=?, category=?, series=?, body_type=?, opt1_label=?, opt2_label=?, tagline=?, description=?, specs=?, image=?, is_active=?, is_featured=?, sort_order=? WHERE id=?',
                  array_merge($vals, [$id]));
            } else {
                q('INSERT INTO products (slug, name, brand, category, series, body_type, opt1_label, opt2_label, tagline, description, specs, image, is_active, is_featured, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', $vals);
                $id = (int)$pdo->lastInsertId();
            }
            // nejdřív mazání (uvolní unikátní kombinace), pak úpravy a nové
            foreach ($rows as $r) {
                if ($r['del'] && $r['id']) {
                    q('UPDATE order_items SET variant_id = NULL WHERE variant_id = ?', [$r['id']]);
                    q('DELETE FROM variants WHERE id = ? AND product_id = ?', [$r['id'], $id]);
                }
            }
            foreach ($rows as $r) {
                if ($r['del']) continue;
                $vv = [$r['storage'], $r['color'], $r['hex'], $r['price'], $r['stock'], $r['sku'] !== '' ? $r['sku'] : null, $r['image'] !== '' ? $r['image'] : null, $r['sort']];
                if ($r['id']) {
                    q('UPDATE variants SET storage=?, color=?, color_hex=?, price=?, stock=?, sku=?, image=?, sort_order=? WHERE id=? AND product_id=?', array_merge($vv, [$r['id'], $id]));
                } else {
                    q('INSERT INTO variants (storage, color, color_hex, price, stock, sku, image, sort_order, product_id) VALUES (?,?,?,?,?,?,?,?,?)', array_merge($vv, [$id]));
                }
            }
            $pdo->commit();
            flash('Uloženo.' . ($uploaded ? ' Nahráno fotek: ' . count($uploaded) . '.' : ''));
            redirect('admin/product.php?id=' . $id);
        } catch (PDOException $ex) {
            $pdo->rollBack();
            if ($ex->getCode() === '23000') {
                $err['variants'] = 'Duplicitní SKU nebo kombinace varianty. Zkontrolujte tabulku.';
            } else {
                throw $ex;
            }
        }
    }
    // při chybě zobrazit, co uživatel zadal
    $p = array_merge($p, $in);
    $variants = [];
    foreach ($rows as $r) {
        $variants[] = ['id' => $r['id'], 'storage' => $r['storage'], 'color' => $r['color'], 'color_hex' => $r['hex'], 'price' => $r['price'],
                       'stock' => $r['stock'], 'sku' => $r['sku'], 'image' => $r['image'], 'sort_order' => $r['sort'], 'del' => $r['del']];
    }
}

$images = list_images($imgDir);
$imgOptions = function ($sel) use ($images) {
    $h = '<option value="">— bez fotky —</option>';
    foreach ($images as $f) { $h .= '<option value="' . e($f) . '"' . ($f === $sel ? ' selected' : '') . '>' . e($f) . '</option>'; }
    return $h;
};
$newRows = 3;

admin_header($p['id'] ? $p['name'] : 'Nový produkt', 'products.php');
?>
<p class="crumb"><a href="<?= e(url('admin/products.php')) ?>">← Produkty</a></p>
<div class="page-h">
  <h1><?= $p['id'] ? e($p['name']) : 'Nový produkt' ?></h1>
  <?php if ($p['id'] && $p['is_active']): ?><a class="b b-ghost" href="<?= e(url('product.php?p=' . $p['slug'])) ?>" target="_blank" rel="noopener">Zobrazit na webu ↗</a><?php endif; ?>
</div>
<?php if ($err): ?><div class="adm-flash adm-flash-err" role="alert"><?php foreach ($err as $m): ?><div><?= e($m) ?></div><?php endforeach; ?></div><?php endif; ?>

<form method="post" enctype="multipart/form-data" action="<?= e(url('admin/product.php' . ($p['id'] ? '?id=' . (int)$p['id'] : ''))) ?>" class="edit">
  <?= csrf_field() ?>
  <input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
  <div class="cols cols-edit">
    <section class="panel">
      <h2>Základní údaje</h2>
      <label class="f"><span>Název</span><input name="name" required maxlength="120" value="<?= e($p['name']) ?>"<?= isset($err['name']) ? ' aria-invalid="true"' : '' ?>></label>
      <div class="f2">
        <label class="f"><span>Adresa (slug)</span><input name="slug" maxlength="120" value="<?= e($p['slug']) ?>" placeholder="vytvoří se z názvu"<?= isset($err['slug']) ? ' aria-invalid="true"' : '' ?>></label>
        <label class="f"><span>Řada / typ</span><input name="series" maxlength="40" value="<?= e($p['series']) ?>" placeholder="Pro, Air, Kryty, Nabíjení…"></label>
      </div>
      <div class="f2">
        <label class="f"><span>Kategorie</span>
          <select name="category">
            <?php foreach (categories() as $k => $l): ?><option value="<?= $k ?>"<?= $p['category'] === $k ? ' selected' : '' ?>><?= e($l) ?></option><?php endforeach; ?>
          </select></label>
        <label class="f"><span>Značka</span><input name="brand" maxlength="60" value="<?= e($p['brand']) ?>"></label>
      </div>
      <div class="f2">
        <label class="f"><span>1. volba varianty <em>sloupec „Volba 1“</em></span><input name="opt1_label" maxlength="40" value="<?= e($p['opt1_label']) ?>" placeholder="Úložiště, Pro model, Délka…"></label>
        <label class="f"><span>2. volba varianty</span><input name="opt2_label" maxlength="40" value="<?= e($p['opt2_label']) ?>" placeholder="Barva"></label>
      </div>
      <label class="f"><span>Krátký popis (pod názvem)</span><input name="tagline" maxlength="200" value="<?= e($p['tagline']) ?>"></label>
      <label class="f"><span>Popis</span><textarea name="description" rows="5"><?= e($p['description']) ?></textarea></label>
      <label class="f"><span>Parametry <em>jeden na řádek ve tvaru <code>Název|Hodnota</code></em></span><textarea name="specs" rows="6" class="mono"><?= e($p['specs']) ?></textarea></label>
    </section>

    <aside>
      <section class="panel">
        <h2>Zobrazení</h2>
        <label class="c"><input type="checkbox" name="is_active" value="1"<?= $p['is_active'] ? ' checked' : '' ?>> Aktivní (vidí ho zákazníci)</label>
        <label class="c"><input type="checkbox" name="is_featured" value="1"<?= $p['is_featured'] ? ' checked' : '' ?>> Doporučený (úvodní banner)</label>
        <div class="f2">
          <label class="f"><span>Pořadí</span><input name="sort_order" type="number" value="<?= (int)$p['sort_order'] ?>"></label>
          <label class="f"><span>Náhradní kresba</span>
            <select name="body_type">
              <?php foreach (['pro' => 'Pro (3 čočky)', 'air' => 'Air (lišta)', 'std' => 'Základní (2 čočky)', 'acc' => 'Příslušenství'] as $k => $l): ?>
              <option value="<?= $k ?>"<?= $p['body_type'] === $k ? ' selected' : '' ?>><?= e($l) ?></option>
              <?php endforeach; ?>
            </select></label>
        </div>
      </section>
      <section class="panel">
        <h2>Fotky</h2>
        <label class="f"><span>Hlavní fotka (katalog)</span><select name="image"><?= $imgOptions((string)$p['image']) ?></select></label>
        <?php if ($src = image_url($p['image'])): ?><img class="prev" src="<?= e($src) ?>" alt="" width="160" height="160"><?php endif; ?>
        <label class="f"><span>Nahrát fotky <em>JPG, PNG, WebP, max. 2 MB</em></span><input type="file" name="photos[]" accept="image/jpeg,image/png,image/webp" multiple></label>
        <p class="muted small">Nahrané fotky pak přiřadíte barvám v tabulce variant.</p>
      </section>
    </aside>
  </div>

  <section class="panel p0" id="varianty">
    <div class="panel-h pad"><h2>Varianty</h2><span class="muted small">Prázdné řádky dole slouží k přidání nových.</span></div>
    <?php if (isset($err['variants'])): ?><p class="adm-flash adm-flash-err m"><?= e($err['variants']) ?></p><?php endif; ?>
    <div class="t-scroll">
    <table class="t t-edit">
      <thead><tr><th><?= e($p['opt1_label']) ?></th><th><?= e($p['opt2_label']) ?></th><th>Odstín</th><th>Cena (Kč)</th><th>Sklad</th><th>SKU</th><th>Fotka</th><th>Pořadí</th><th>Smazat</th></tr></thead>
      <tbody>
      <?php $i = 0; foreach ($variants as $v): ?>
        <tr<?= !empty($v['del']) ? ' class="is-del"' : '' ?>>
          <td><input type="hidden" name="v[<?= $i ?>][id]" value="<?= (int)$v['id'] ?>"><input name="v[<?= $i ?>][storage]" value="<?= e($v['storage']) ?>" size="7" aria-label="Úložiště"></td>
          <td><input name="v[<?= $i ?>][color]" value="<?= e($v['color']) ?>" size="14" aria-label="Barva"></td>
          <td><input type="color" name="v[<?= $i ?>][hex]" value="<?= e($v['color_hex']) ?>" aria-label="Odstín barvy"></td>
          <td><input name="v[<?= $i ?>][price]" value="<?= (int)$v['price'] ?>" inputmode="numeric" size="7" aria-label="Cena"></td>
          <td><input type="number" min="0" name="v[<?= $i ?>][stock]" value="<?= (int)$v['stock'] ?>" class="w-num" aria-label="Sklad"></td>
          <td><input name="v[<?= $i ?>][sku]" value="<?= e($v['sku']) ?>" size="12" aria-label="SKU"></td>
          <td><select name="v[<?= $i ?>][image]" aria-label="Fotka varianty"><?= $imgOptions((string)$v['image']) ?></select></td>
          <td><input type="number" name="v[<?= $i ?>][sort]" value="<?= (int)$v['sort_order'] ?>" class="w-num" aria-label="Pořadí"></td>
          <td class="c-del"><label><input type="checkbox" name="v[<?= $i ?>][del]" value="1"<?= !empty($v['del']) ? ' checked' : '' ?>><span class="sr">Smazat</span></label></td>
        </tr>
      <?php $i++; endforeach; ?>
      <?php for ($n = 0; $n < $newRows; $n++, $i++): ?>
        <tr class="is-new">
          <td><input type="hidden" name="v[<?= $i ?>][id]" value="0"><input name="v[<?= $i ?>][storage]" size="7" placeholder="256 GB" aria-label="Úložiště (nová)"></td>
          <td><input name="v[<?= $i ?>][color]" size="14" placeholder="Barva" aria-label="Barva (nová)"></td>
          <td><input type="color" name="v[<?= $i ?>][hex]" value="#888888" aria-label="Odstín (nová)"></td>
          <td><input name="v[<?= $i ?>][price]" inputmode="numeric" size="7" placeholder="0" aria-label="Cena (nová)"></td>
          <td><input type="number" min="0" name="v[<?= $i ?>][stock]" value="0" class="w-num" aria-label="Sklad (nová)"></td>
          <td><input name="v[<?= $i ?>][sku]" size="12" aria-label="SKU (nová)"></td>
          <td><select name="v[<?= $i ?>][image]" aria-label="Fotka (nová)"><?= $imgOptions('') ?></select></td>
          <td><input type="number" name="v[<?= $i ?>][sort]" value="<?= 100 + $n ?>" class="w-num" aria-label="Pořadí (nová)"></td>
          <td></td>
        </tr>
      <?php endfor; ?>
      </tbody>
    </table>
    </div>
  </section>

  <div class="actions">
    <button class="b" type="submit" name="action" value="save">Uložit produkt</button>
    <?php if ($p['id']): ?>
      <button class="b b-danger" type="submit" name="action" value="delete" formnovalidate onclick="return confirm('Opravdu smazat produkt? Pokud má objednávky, bude jen skryt.')">Smazat produkt</button>
    <?php endif; ?>
  </div>
</form>
<?php admin_footer();
