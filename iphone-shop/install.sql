SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS order_items, orders, variants, products, admin_users, login_attempts;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL,
  name VARCHAR(120) NOT NULL,
  brand VARCHAR(60) NOT NULL DEFAULT 'Apple',
  category ENUM('phone','accessory','used') NOT NULL DEFAULT 'phone',
  series VARCHAR(40) NOT NULL DEFAULT '',
  body_type ENUM('pro','air','std','acc') NOT NULL DEFAULT 'std',
  opt1_label VARCHAR(40) NOT NULL DEFAULT 'Úložiště',
  opt2_label VARCHAR(40) NOT NULL DEFAULT 'Barva',
  tagline VARCHAR(200) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  specs TEXT NOT NULL,
  image VARCHAR(200) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_slug (slug),
  KEY ix_active (is_active, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE variants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  storage VARCHAR(20) NOT NULL,
  color VARCHAR(60) NOT NULL,
  color_hex CHAR(7) NOT NULL DEFAULT '#888888',
  price INT UNSIGNED NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  sku VARCHAR(40) NULL,
  image VARCHAR(200) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_variant (product_id, storage, color),
  UNIQUE KEY uq_sku (sku),
  CONSTRAINT fk_var_prod FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(12) NULL,
  token CHAR(32) NOT NULL,
  status ENUM('new','paid','shipped','done','cancelled') NOT NULL DEFAULT 'new',
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  street VARCHAR(160) NOT NULL DEFAULT '',
  city VARCHAR(100) NOT NULL DEFAULT '',
  zip VARCHAR(12) NOT NULL DEFAULT '',
  shipping_method VARCHAR(40) NOT NULL,
  payment_method VARCHAR(40) NOT NULL,
  shipping_price INT UNSIGNED NOT NULL DEFAULT 0,
  payment_price INT UNSIGNED NOT NULL DEFAULT 0,
  total INT UNSIGNED NOT NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_number (number),
  UNIQUE KEY uq_token (token),
  KEY ix_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  variant_id INT UNSIGNED NULL,
  name VARCHAR(200) NOT NULL,
  variant_label VARCHAR(140) NOT NULL,
  price INT UNSIGNED NOT NULL,
  qty INT UNSIGNED NOT NULL,
  CONSTRAINT fk_item_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL,
  pass_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_ip (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ukázkové produkty (ceny a sklad uprav v administraci)
INSERT INTO products (id,slug,name,series,body_type,tagline,description,specs,is_featured,sort_order) VALUES (1,'iphone-17-pro-max','iPhone 17 Pro Max','Pro','pro','Největší displej, nejdelší výdrž.','Nejvýkonnější iPhone ve velkém těle. Vhodný pro ty, kdo na telefonu pracují, fotí a natáčejí a chtějí největší displej a baterii.','Displej|6,9" Super Retina XDR OLED, 120 Hz
Čip|A19 Pro
Fotoaparát|Trojitý 48 Mpx systém
Konektivita|5G, Wi-Fi 7, USB-C
Odolnost|IP68',1,1);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,sku,sort_order) VALUES
(1,'256 GB','Kosmická oranžová','#c86a3b',31990,3,'IP17-PRO-MAX-256-1',0),
(1,'256 GB','Tmavě modrá','#2f3d57',31990,0,'IP17-PRO-MAX-256-2',1),
(1,'256 GB','Stříbrná','#dfe0e3',31990,9,'IP17-PRO-MAX-256-3',2),
(1,'512 GB','Kosmická oranžová','#c86a3b',36990,1,'IP17-PRO-MAX-512-1',10),
(1,'512 GB','Tmavě modrá','#2f3d57',36990,4,'IP17-PRO-MAX-512-2',11),
(1,'512 GB','Stříbrná','#dfe0e3',36990,2,'IP17-PRO-MAX-512-3',12),
(1,'1 TB','Kosmická oranžová','#c86a3b',42090,7,'IP17-PRO-MAX-1T-1',20),
(1,'1 TB','Tmavě modrá','#2f3d57',42090,6,'IP17-PRO-MAX-1T-2',21),
(1,'1 TB','Stříbrná','#dfe0e3',42090,3,'IP17-PRO-MAX-1T-3',22);
INSERT INTO products (id,slug,name,series,body_type,tagline,description,specs,is_featured,sort_order) VALUES (2,'iphone-17-pro','iPhone 17 Pro','Pro','pro','Pro výkon v kompaktním těle.','Stejný výkon jako Pro Max, ale do jedné ruky. Profesionální foťák a rychlý čip bez kompromisů ve velikosti.','Displej|6,3" Super Retina XDR OLED, 120 Hz
Čip|A19 Pro
Fotoaparát|Trojitý 48 Mpx systém
Konektivita|5G, Wi-Fi 7, USB-C
Odolnost|IP68',0,2);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,sku,sort_order) VALUES
(2,'256 GB','Kosmická oranžová','#c86a3b',27990,9,'IP17-PRO-256-1',0),
(2,'256 GB','Tmavě modrá','#2f3d57',27990,1,'IP17-PRO-256-2',1),
(2,'256 GB','Stříbrná','#dfe0e3',27990,4,'IP17-PRO-256-3',2),
(2,'512 GB','Kosmická oranžová','#c86a3b',32890,2,'IP17-PRO-512-1',10),
(2,'512 GB','Tmavě modrá','#2f3d57',32890,7,'IP17-PRO-512-2',11),
(2,'512 GB','Stříbrná','#dfe0e3',32890,6,'IP17-PRO-512-3',12),
(2,'1 TB','Kosmická oranžová','#c86a3b',37890,3,'IP17-PRO-1T-1',20),
(2,'1 TB','Tmavě modrá','#2f3d57',37890,0,'IP17-PRO-1T-2',21),
(2,'1 TB','Stříbrná','#dfe0e3',37890,9,'IP17-PRO-1T-3',22);
INSERT INTO products (id,slug,name,series,body_type,tagline,description,specs,is_featured,sort_order) VALUES (3,'iphone-air','iPhone Air','Air','air','Nejtenčí a nejlehčí iPhone.','Extrémně tenký telefon s velkým displejem, který skoro necítíte v kapse. Volba pro ty, kdo chtějí lehkost a design.','Displej|6,5" Super Retina XDR OLED, 120 Hz
Čip|A19 Pro
Fotoaparát|Jeden 48 Mpx
Konektivita|5G, Wi-Fi 7, eSIM
Odolnost|IP68',0,3);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,sku,sort_order) VALUES
(3,'256 GB','Vesmírně černá','#2b2b2e',21490,4,'IPAIR-256-1',0),
(3,'256 GB','Bílá jako oblak','#efeee8',21490,2,'IPAIR-256-2',1),
(3,'256 GB','Světle zlatá','#d8c7a1',21490,7,'IPAIR-256-3',2),
(3,'256 GB','Nebesky modrá','#b7cce0',21490,6,'IPAIR-256-4',3),
(3,'512 GB','Vesmírně černá','#2b2b2e',25790,3,'IPAIR-512-1',10),
(3,'512 GB','Bílá jako oblak','#efeee8',25790,0,'IPAIR-512-2',11),
(3,'512 GB','Světle zlatá','#d8c7a1',25790,9,'IPAIR-512-3',12),
(3,'512 GB','Nebesky modrá','#b7cce0',25790,1,'IPAIR-512-4',13),
(3,'1 TB','Vesmírně černá','#2b2b2e',30090,4,'IPAIR-1T-1',20),
(3,'1 TB','Bílá jako oblak','#efeee8',30090,2,'IPAIR-1T-2',21),
(3,'1 TB','Světle zlatá','#d8c7a1',30090,7,'IPAIR-1T-3',22),
(3,'1 TB','Nebesky modrá','#b7cce0',30090,6,'IPAIR-1T-4',23);
INSERT INTO products (id,slug,name,series,body_type,tagline,description,specs,is_featured,sort_order) VALUES (4,'iphone-17','iPhone 17','iPhone','std','Nejlepší volba pro většinu lidí.','Vyvážený telefon s plynulým displejem, výborným foťákem a výdrží na celý den. Rozumný poměr ceny a výbavy.','Displej|6,3" Super Retina XDR OLED, 120 Hz
Čip|A19
Fotoaparát|Duální 48 Mpx systém
Konektivita|5G, Wi-Fi 7, USB-C
Odolnost|IP68',0,4);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,sku,sort_order) VALUES
(4,'256 GB','Černá','#26262a',19490,0,'IP17-256-1',0),
(4,'256 GB','Bílá','#f1f0ec',19490,9,'IP17-256-2',1),
(4,'256 GB','Mlžně modrá','#9fb4cc',19490,1,'IP17-256-3',2),
(4,'256 GB','Šalvějová','#a9b99d',19490,4,'IP17-256-4',3),
(4,'256 GB','Levandulová','#b9aed0',19490,2,'IP17-256-5',4),
(4,'512 GB','Černá','#26262a',24190,7,'IP17-512-1',10),
(4,'512 GB','Bílá','#f1f0ec',24190,6,'IP17-512-2',11),
(4,'512 GB','Mlžně modrá','#9fb4cc',24190,3,'IP17-512-3',12),
(4,'512 GB','Šalvějová','#a9b99d',24190,0,'IP17-512-4',13),
(4,'512 GB','Levandulová','#b9aed0',24190,9,'IP17-512-5',14);
INSERT INTO products (id,slug,name,series,body_type,tagline,description,specs,is_featured,sort_order) VALUES (5,'iphone-16','iPhone 16','iPhone','std','Předchozí generace za výhodnější cenu.','Spolehlivý iPhone minulé generace. Pro ty, kdo nepotřebují nejnovější čip a chtějí ušetřit.','Displej|6,1" Super Retina XDR OLED, 60 Hz
Čip|A18
Fotoaparát|Duální 48 Mpx systém
Konektivita|5G, Wi-Fi 7, USB-C
Odolnost|IP68',0,5);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,sku,sort_order) VALUES
(5,'128 GB','Černá','#2a2a2d',16490,4,'IP16-128-1',0),
(5,'128 GB','Bílá','#f0efea',16490,2,'IP16-128-2',1),
(5,'128 GB','Růžová','#e9b9c4',16490,7,'IP16-128-3',2),
(5,'128 GB','Modrozelená','#9cc3c0',16490,6,'IP16-128-4',3),
(5,'128 GB','Ultramarínová','#6f86d6',16490,3,'IP16-128-5',4),
(5,'256 GB','Černá','#2a2a2d',18990,0,'IP16-256-1',10),
(5,'256 GB','Bílá','#f0efea',18990,9,'IP16-256-2',11),
(5,'256 GB','Růžová','#e9b9c4',18990,1,'IP16-256-3',12),
(5,'256 GB','Modrozelená','#9cc3c0',18990,4,'IP16-256-4',13),
(5,'256 GB','Ultramarínová','#6f86d6',18990,2,'IP16-256-5',14),
(5,'512 GB','Černá','#2a2a2d',23890,7,'IP16-512-1',20),
(5,'512 GB','Bílá','#f0efea',23890,6,'IP16-512-2',21),
(5,'512 GB','Růžová','#e9b9c4',23890,3,'IP16-512-3',22),
(5,'512 GB','Modrozelená','#9cc3c0',23890,0,'IP16-512-4',23),
(5,'512 GB','Ultramarínová','#6f86d6',23890,9,'IP16-512-5',24);

-- Příslušenství (jen pro iPhone)
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (6,'apple-silikonovy-kryt-magsafe-17','Silikonový kryt s MagSafe','Apple','accessory','Kryty','acc','Pro model','Barva','Originální kryt Apple, měkký na dotek.','Silikonový kryt od Applu s magnety MagSafe. Vnitřek je z mikrovlákna, které chrání záda telefonu. Drží na něm nabíječky i peněženka MagSafe.','Materiál|Silikon, vnitřek z mikrovlákna
MagSafe|Ano
Kompatibilita|iPhone 17, 17 Pro, 17 Pro Max','apple-silikonovy-kryt-magsafe-17-7775378.jpg',0,100);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(6,'iPhone 17','Černá','#1d1d1f',1490,6,'apple-silikonovy-kryt-magsafe-17-7775378.jpg',0),
(6,'iPhone 17','Světle mechová','#9aa585',1490,4,'apple-silikonovy-kryt-magsafe-17-7775388.jpg',1),
(6,'iPhone 17','Mlžně fialová','#a99bb8',1490,3,'apple-silikonovy-kryt-magsafe-17-7775398.jpg',2),
(6,'iPhone 17','Ocelově modrá','#5c7a99',1490,2,'apple-silikonovy-kryt-magsafe-17-7775373.jpg',3),
(6,'iPhone 17 Pro','Černá','#1d1d1f',1490,8,'apple-silikonovy-kryt-magsafe-17-7775595.jpg',4),
(6,'iPhone 17 Pro','Temně inkoustová','#2b3040',1490,5,'apple-silikonovy-kryt-magsafe-17-7775620.jpg',5),
(6,'iPhone 17 Pro','Oranžová','#e0662a',1490,4,'apple-silikonovy-kryt-magsafe-17-7775630.jpg',6),
(6,'iPhone 17 Pro','Terakotová','#b5543c',1490,1,'apple-silikonovy-kryt-magsafe-17-7775650.jpg',7),
(6,'iPhone 17 Pro Max','Černá','#1d1d1f',1490,7,'apple-silikonovy-kryt-magsafe-17-7775526.jpg',8),
(6,'iPhone 17 Pro Max','Temně inkoustová','#2b3040',1490,3,'apple-silikonovy-kryt-magsafe-17-7775541.jpg',9),
(6,'iPhone 17 Pro Max','Oranžová','#e0662a',1490,0,'apple-silikonovy-kryt-magsafe-17-7775547.jpg',10),
(6,'iPhone 17 Pro Max','Mlžně fialová','#a99bb8',1490,2,'apple-silikonovy-kryt-magsafe-17-7775550.jpg',11);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (7,'apple-pruhledny-kryt-magsafe-17','Průhledný kryt s MagSafe','Apple','accessory','Kryty','acc','Pro model','Barva','Ukáže barvu telefonu, nežloutne.','Průhledný kryt Apple z polykarbonátu a pružných materiálů. Nechává vyniknout barvu iPhonu a díky MagSafe funguje s veškerým magnetickým příslušenstvím.','Materiál|Polykarbonát a TPU
MagSafe|Ano','apple-pruhledny-kryt-magsafe-17-7775383.jpg',0,101);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(7,'iPhone 17','Průhledná','#e4eaec',1490,5,'apple-pruhledny-kryt-magsafe-17-7775383.jpg',0),
(7,'iPhone 17 Pro','Průhledná','#e4eaec',1490,6,'apple-pruhledny-kryt-magsafe-17-7775610.jpg',1),
(7,'iPhone 17 Pro Max','Průhledná','#e4eaec',1490,4,'apple-pruhledny-kryt-magsafe-17-7775535.jpg',2);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (8,'apple-kryt-iphone-air-magsafe','Kryt s MagSafe pro iPhone Air','Apple','accessory','Kryty','acc','Pro model','Barva','Tenký kryt, který Air neztloustne.','Originální kryt Apple navržený pro tenké tělo iPhonu Air. Má magnety MagSafe a přesné výřezy.','Materiál|Polykarbonát
MagSafe|Ano
Kompatibilita|iPhone Air','apple-kryt-iphone-air-magsafe-7775266.jpg',0,102);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(8,'iPhone Air','Ledová','#cfe3ea',1290,4,'apple-kryt-iphone-air-magsafe-7775266.jpg',0),
(8,'iPhone Air','Šedavá','#8d8c88',1290,3,'apple-kryt-iphone-air-magsafe-7775276.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (9,'fixed-magpure-kryt','FIXED MagPure průhledný kryt','FIXED','accessory','Kryty','acc','Pro model','Barva','Levnější průhledný kryt s magnety MagSafe.','Odolný průhledný kryt české značky FIXED se zabudovaným magnetickým kroužkem. Zvýšené okraje chrání displej i fotoaparát.','Materiál|TPU + polykarbonát
MagSafe|Ano (magnetický kroužek)','fixed-magpure-kryt-7864972.jpg',0,103);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(9,'iPhone 17','Průhledná','#e4eaec',499,12,'fixed-magpure-kryt-7864972.jpg',0),
(9,'iPhone 17 Pro','Průhledná','#e4eaec',499,10,'fixed-magpure-kryt-7864986.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (10,'apple-finewoven-penezenka-magsafe','FineWoven peněženka s MagSafe','Apple','accessory','Kryty','acc','Provedení','Barva','Na tři karty, přichytí se magnetem.','Peněženka Apple z jemné tkaniny FineWoven. Pojme až tři karty a díky MagSafe drží na zadní straně iPhonu nebo na krytu s MagSafe.','Kapacita|Až 3 karty
Materiál|FineWoven
MagSafe|Ano','apple-finewoven-penezenka-magsafe-7775680.jpg',0,104);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(10,'Standard','Černá','#1d1d1f',1690,5,'apple-finewoven-penezenka-magsafe-7775680.jpg',0),
(10,'Standard','Liškově oranžová','#c8642c',1690,3,'apple-finewoven-penezenka-magsafe-7775685.jpg',1),
(10,'Standard','Námořnicky modrá','#2b3a55',1690,2,'apple-finewoven-penezenka-magsafe-7775700.jpg',2);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (11,'apple-magsafe-nabijecka','MagSafe nabíječka','Apple','accessory','Nabíjení','acc','Délka kabelu','Barva','Bezdrátové nabíjení, které samo zacvakne.','Originální nabíječka Apple MagSafe s pevně připojeným kabelem USB-C. Magneticky se přichytí na zadní stranu iPhonu. Pro nejvyšší výkon použijte adaptér 30 W a více.','Konektor|USB-C
Kompatibilita|iPhone 12 a novější','apple-magsafe-nabijecka-7787470.jpg',0,105);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(11,'1 m','Bílá','#f2f2f0',1190,8,'apple-magsafe-nabijecka-7787470.jpg',0),
(11,'2 m','Bílá','#f2f2f0',1390,4,'apple-magsafe-nabijecka-7787479.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (12,'fixed-magpowerstation-3v1','FIXED MagPowerstation 3v1','FIXED','accessory','Nabíjení','acc','Provedení','Barva','Nabije iPhone, hodinky i sluchátka najednou.','Hliníkový nabíjecí stojan pro iPhone s MagSafe, Apple Watch a AirPods. Ideální na noční stolek.','Výkon|15 W + 3,5 W + 2,5 W
Materiál|Hliník','fixed-magpowerstation-3v1-6936236.jpg',0,106);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(12,'Standard','Šedá','#7d7f83',2490,3,'fixed-magpowerstation-3v1-6936236.jpg',0);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (13,'apple-20w-usb-c-adapter','20W USB-C napájecí adaptér','Apple','accessory','Nabíjení','acc','Výkon','Barva','Rychlé nabíjení iPhonu ze zásuvky.','Originální kompaktní adaptér Apple 20 W s portem USB-C. Nabije iPhone na 50 % zhruba za 30 minut.','Výkon|20 W
Port|1× USB-C','apple-20w-usb-c-adapter-3828131.jpg',0,107);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(13,'20 W','Bílá','#f2f2f0',590,15,'apple-20w-usb-c-adapter-3828131.jpg',0);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (14,'apple-35w-dual-usb-c-adapter','35W adaptér se dvěma USB-C','Apple','accessory','Nabíjení','acc','Výkon','Barva','Nabije dvě zařízení najednou.','Kompaktní adaptér Apple se dvěma porty USB-C a celkovým výkonem 35 W. Hodí se pro iPhone a hodinky nebo sluchátka zároveň.','Výkon|35 W celkem
Porty|2× USB-C','apple-35w-dual-usb-c-adapter-5100159.jpg',0,108);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(14,'35 W','Bílá','#f2f2f0',1590,4,'apple-35w-dual-usb-c-adapter-5100159.jpg',0);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (15,'apple-usb-c-kabel-opleteny','USB-C kabel opletený','Apple','accessory','Kabely','acc','Délka a výkon','Barva','Odolný opletený kabel USB-C na USB-C.','Originální opletený kabel Apple s konektory USB-C na obou koncích. Na nabíjení i přenos dat.','Konektory|USB-C – USB-C
Provedení|Opletený','apple-usb-c-kabel-opleteny-6651580.jpg',0,109);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(15,'1 m · 60 W','Bílá','#f2f2f0',590,14,'apple-usb-c-kabel-opleteny-6651580.jpg',0),
(15,'2 m · 240 W','Bílá','#f2f2f0',990,6,'apple-usb-c-kabel-opleteny-6651575.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (16,'fixed-full-cover-sklo','FIXED Full-Cover tvrzené sklo, 2 ks','FIXED','accessory','Ochrana','acc','Pro model','Barva','Sklo přes celý displej, s aplikátorem.','Dvě tvrzená skla FIXED s černým rámečkem přes celý displej. Součástí je aplikátor, takže sklo nalepíte rovně i bez zkušeností.','Balení|2 ks
Tvrdost|9H
Aplikátor|Ano','fixed-full-cover-sklo-7755105.jpg',0,110);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(16,'iPhone 17','Černá','#1d1d1f',399,20,'fixed-full-cover-sklo-7755105.jpg',0),
(16,'iPhone 17 Pro','Černá','#1d1d1f',399,18,'fixed-full-cover-sklo-7755111.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (17,'apple-airtag-2','AirTag (2. generace)','Apple','accessory','Lokátory','acc','Balení','Barva','Najděte klíče, batoh i kufr v aplikaci Najít.','Lokátor Apple AirTag 2. generace. Připojí se k iPhonu jedním klepnutím a pomocí sítě Najít ukáže, kde vaše věci jsou.','Baterie|CR2032, vyměnitelná
Odolnost|IP67','apple-airtag-2-8065283.jpg',0,111);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(17,'1 ks','Bílá','#f2f2f0',890,10,'apple-airtag-2-8065283.jpg',0),
(17,'4 ks','Bílá','#f2f2f0',2990,4,'apple-airtag-2-8065298.jpg',1);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (18,'apple-magsafe-baterie-iphone-air','MagSafe baterie pro iPhone Air','Apple','accessory','Nabíjení','acc','Pro model','Barva','Tenká přídavná baterie, která drží magnetem.','Originální přídavná baterie Apple navržená pro iPhone Air. Přichytí se magneticky přes MagSafe a dobíjí telefon na cestách. Sama se nabíjí přes USB-C.','Kompatibilita|iPhone Air
Nabíjení baterie|USB-C
MagSafe|Ano','apple-magsafe-baterie-iphone-air-7787702.jpg',0,112);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(18,'iPhone Air','Bílá','#f2f2f0',2690,4,'apple-magsafe-baterie-iphone-air-7787702.jpg',0);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (19,'panzerglass-ceramic-ii','PanzerGlass Ceramic II','PanzerGlass','accessory','Ochrana','acc','Pro model','Barva','Keramické sklo s instalačním rámečkem.','Prémiová ochrana displeje z keramického skla, která je odolnější proti pádům než běžné tvrzené sklo. Instalační rámeček zajistí přesné nalepení.','Materiál|Keramické sklo
Instalace|S rámečkem
Kompatibilita|iPhone 17 Pro','panzerglass-ceramic-ii-7722482.jpg',0,113);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(19,'iPhone 17 Pro','Průhledné','#e4eaec',990,6,'panzerglass-ceramic-ii-7722482.jpg',0);
INSERT INTO products (id,slug,name,brand,category,series,body_type,opt1_label,opt2_label,tagline,description,specs,image,is_featured,sort_order) VALUES (20,'3mk-safecell-magsafe-powerbanka','3mk SafeCell 4v1 powerbanka 10 000 mAh','3mk','accessory','Nabíjení','acc','Provedení','Barva','Powerbanka s MagSafe a nabíječkou na hodinky.','Powerbanka s polopevnými články, která se na iPhone přichytí magnetem. Zvládne nabít i Apple Watch a má výstup USB-C pro další zařízení.','Kapacita|10 000 mAh
Výkon|až 22,5 W
MagSafe|Ano','3mk-safecell-magsafe-powerbanka-8469218.jpg',0,114);
INSERT INTO variants (product_id,storage,color,color_hex,price,stock,image,sort_order) VALUES
(20,'10 000 mAh','Černo-šedá','#3a3b3f',1490,5,'3mk-safecell-magsafe-powerbanka-8469218.jpg',0);

-- Fotky telefonů (podle barvy)
UPDATE variants SET image = 'iphone-17-pro-max-oranzova.jpg' WHERE product_id = 1 AND color = 'Kosmická oranžová';
UPDATE variants SET image = 'iphone-17-pro-max-modra.jpg' WHERE product_id = 1 AND color = 'Tmavě modrá';
UPDATE variants SET image = 'iphone-17-pro-stribrna.jpg' WHERE product_id = 1 AND color = 'Stříbrná';
UPDATE variants SET image = 'iphone-17-pro-oranzova.jpg' WHERE product_id = 2 AND color = 'Kosmická oranžová';
UPDATE variants SET image = 'iphone-17-pro-max-modra.jpg' WHERE product_id = 2 AND color = 'Tmavě modrá';
UPDATE variants SET image = 'iphone-17-pro-stribrna.jpg' WHERE product_id = 2 AND color = 'Stříbrná';
UPDATE variants SET image = 'iphone-air-bila.jpg' WHERE product_id = 3 AND color = 'Bílá jako oblak';
UPDATE variants SET image = 'iphone-air-modra.jpg' WHERE product_id = 3 AND color = 'Nebesky modrá';
UPDATE variants SET image = 'iphone-air-zlata.jpg' WHERE product_id = 3 AND color = 'Světle zlatá';
UPDATE variants SET image = 'iphone-air-cerna.jpg' WHERE product_id = 3 AND color = 'Vesmírně černá';
UPDATE variants SET image = 'iphone-17-bila.jpg' WHERE product_id = 4 AND color = 'Bílá';
UPDATE variants SET image = 'iphone-17-cerna.jpg' WHERE product_id = 4 AND color = 'Černá';
UPDATE variants SET image = 'iphone-17-levandulova.jpg' WHERE product_id = 4 AND color = 'Levandulová';
UPDATE variants SET image = 'iphone-17-mlhove-modra.jpg' WHERE product_id = 4 AND color = 'Mlžně modrá';
UPDATE variants SET image = 'iphone-17-salvejova.jpg' WHERE product_id = 4 AND color = 'Šalvějová';
UPDATE variants SET image = 'iphone-16-cerna.jpg' WHERE product_id = 5 AND color = 'Černá';
UPDATE variants SET image = 'iphone-16-bila.jpg' WHERE product_id = 5 AND color = 'Bílá';
UPDATE variants SET image = 'iphone-16-ruzova.jpg' WHERE product_id = 5 AND color = 'Růžová';
UPDATE variants SET image = 'iphone-16-modrozelena.jpg' WHERE product_id = 5 AND color = 'Modrozelená';
UPDATE variants SET image = 'iphone-16-ultramarinova.jpg' WHERE product_id = 5 AND color = 'Ultramarínová';
UPDATE products SET image = (SELECT v.image FROM variants v WHERE v.product_id = products.id AND v.image IS NOT NULL ORDER BY v.sort_order LIMIT 1) WHERE category = 'phone';

-- Administrátor: uživatel 'admin', heslo 'ZmenMe-2026!' → HNED PO PŘIHLÁŠENÍ ZMĚŇ (Admin → Účet)
INSERT INTO admin_users (username, pass_hash) VALUES ('admin', '$2y$10$1qma1o78fjFM45Z/vd5jce2R7VHkRfBKzzfRE93KujQk7oXxGO/jy');

-- Použité iPhony (pro MySQL spusťte i obsah install_used.sql)
-- Ceny podle Alzy (−21 %) a iPhone 18 Pro / Pro Max: pro MySQL spusťte nakonec update_v5.sql
