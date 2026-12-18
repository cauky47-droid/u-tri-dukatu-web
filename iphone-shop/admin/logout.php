<?php
require __DIR__ . '/_auth.php';
if (!is_post()) { redirect('admin/'); }
csrf_check();
unset($_SESSION['admin'], $_SESSION['admin_seen'], $_SESSION['csrf']);
session_regenerate_id(true);
flash('Byli jste odhlášeni.');
redirect('admin/login.php');
