<?php
require_once __DIR__ . '/includes/layout.php';
http_response_code(404);
render_header('Stránka nenalezena', '', ['noindex' => true]);
?>
<div class="wrap narrow">
  <div class="empty">
    <p class="eyebrow">Chyba 404</p>
    <h1>Tuhle stránku jsme nenašli</h1>
    <p>Odkaz je možná starý, nebo model už neprodáváme.</p>
    <p><a class="btn" href="<?= e(url('/#katalog')) ?>">Zpět na nabídku</a></p>
  </div>
</div>
<?php render_footer();
