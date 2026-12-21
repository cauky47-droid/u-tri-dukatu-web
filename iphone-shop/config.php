<?php
// === NASTAVENÍ – uprav před nahráním na byethost ===
// Údaje k databázi najdeš ve vPanelu: MySQL Databases (host je např. sql123.byethost7.com).
return [
    // 'sqlite' = databáze se vytvoří sama v data/ (nic nenastavuješ), 'mysql' = vlastní MySQL z vPanelu (pak naimportuj install.sql)
    'db_driver' => 'sqlite',
    'db_file'   => __DIR__ . '/data/shop.sqlite',

    'db_host'   => 'sqlXXX.byethost7.com',
    'db_name'   => 'b7_XXXXXXXX_iphone',
    'db_user'   => 'b7_XXXXXXXX',
    'db_pass'   => 'HESLO_K_DATABAZI',

    'site_name'  => 'Fenix Mobile',
    'site_email' => 'fenixshop@iphone.cz',   // odesílatel a příjemce upozornění na nové objednávky
    'site_phone' => '',                   // na webu se nezobrazuje
    'company'    => 'NoCo, s.r.o., IČO 28130405, DIČ CZ28130405, Masarykovo náměstí 106, 377 01 Jindřichův Hradec, zapsaná v OR vedeném KS v Českých Budějovicích, oddíl C, vložka 19043',

    // '' = web je v kořeni (htdocs), '/obchod' = web je v podsložce
    'base_url'   => '/iphone',
    'currency'   => 'Kč',

    // Platba převodem
    'bank_account' => '',   // doplní se v administraci; prázdné = zákazník dostane účet e-mailem
    'iban'         => '',

    // Doprava: klíč => [název, cena]
    'shipping' => [
        'zasilkovna' => ['Zásilkovna – výdejní místo', 79],
        'ppl'        => ['PPL – doručení na adresu', 129],
        'osobne'     => ['Osobní odběr na prodejně', 0],
    ],
    // Platba: klíč => [název, příplatek]
    'payment' => [
        'prevod'  => ['Bankovní převod předem', 0],
        'dobirka' => ['Dobírka', 39],
        'osobne'  => ['Platba při osobním odběru', 0],
    ],
    'free_shipping_from' => 5000,   // doprava zdarma od částky

    // Akce: sleva na všechny produkty (ceny v DB = běžná cena). percent 0 = vypnuto.
    // použité kusy: cena v adminu = původní cena, zákazník platí o X % méně (0 = vypnuto)
    'used_discount' => 30,
    // použité kusy do Heureka feedu jen s vlastními fotkami kusů, které máte fyzicky skladem
    'heureka_used' => false,
    'sale' => [
        'percent'   => 21,
        'name'      => 'Vánoční akce',
        'until'     => '2026-12-20 23:59',   // po tomto okamžiku se sleva sama vypne (objednávky do 20. 12.)
        'xmas_by'   => '20. 12.',   // do kdy garantujeme doručení do Vánoc
        'gift_wrap' => true,                 // nabídka dárkového balení zdarma v objednávce
    ],

    // Upozornění na novou objednávku. Free hosting často neumí mail(), proto se upozornění
    // posílá i z prohlížeče zákazníka přes FormSubmit.co (první objednávka pošle aktivační e-mail – klikněte na Activate).
    // Adresa se doplňuje z config.local.php (GitHub secret NOTIFY_EMAIL), aby nebyla ve veřejném repozitáři.
    'notify_email' => '',

    'debug' => false,               // true jen při ladění
];
