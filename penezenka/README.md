# Truhla – nekustodiální bitcoinová peněženka

Samostatná aplikace, **nesouvisí s e-shopem** U Tří dukátů (leží jen ve stejném repu).
Běží na testovací síti (signet). Stav: jádro peněženky + testy.

## Zásady (nezměnitelné)
- **Seed a privátní klíče nikdy neopustí telefon** v čitelné podobě – ani na server, ani do databáze, ani jako „záloha“.
- Volitelná cloudová záloha (připravuje se) ukládá **jen šifru** seedu, kterou lze otevřít pouze heslem uživatele (XChaCha20-Poly1305, modul `src/core/vault.ts`).
- Portál může sledovat zůstatek jen přes **veřejný klíč účtu (xpub)** – z něj nelze podepsat platbu.

## Technologie
TypeScript, Vite, Preact, Capacitor (Android). Kryptografie: `@scure/*`, `@noble/*` (auditované knihovny).

## Vývoj
```
npm install
npm test          # jádro peněženky proti oficiálním vektorům BIP84
npm run build     # produkční web do dist/
```

## Jádro (`src/core/`)
- `keys.ts` – seed, odvození adres (BIP84 i Electrum), kontrola zálohy
- `vault.ts` – šifrování seedu PINem
- `esplora.ts` – klient blockchain API (odolný vůči výpadkům)
- `wallet.ts` – synchronizace adres, zůstatky, historie
- `tx.ts` – sestavení, kontrola a podpis platby (ověřuje data ze serveru, RBF)
- `address.ts`, `amount.ts`, `network.ts` – adresy, částky, volba sítě

## Cloudová záloha (volitelná) a správcovský přehled
Samostatný PHP backend ve `server/` (běží na tvém hostingu, SQLite).

**Co se ukládá:** jen **šifra seedu** (otevře ji pouze heslo majitele) a **veřejný klíč účtu (xpub)**.
Server ani správce se k seedu nedostanou – univerzální dešifrovací klíč neexistuje.

- `src/core/vault.ts` – šifrování (XChaCha20-Poly1305, scrypt). Záloha používá silnější parametry a vynucené dlouhé heslo (modul `weakBackupPassword`), protože na serveru není zpomalování pokusů.
- `src/core/remote.ts` – klient backendu (nahrání/obnova zálohy, seznam pro správce).
- `server/api.php` – úložiště: `put`/`get`/`remove` (majitel přes token) a `adminList` (správce – vrací jen xpub a metadata).
- `admin.html` + `src/admin/` – **watch-only** přehled: z xpubů spočítá zůstatky testerů. Nelze z něj odeslat platbu ani zobrazit seed.

### Nasazení backendu
1. Nahrát `server/` na hosting jako samostatnou složku (web root).
2. `config.example.php` → `config.php`, vyplnit cestu k SQLite **mimo veřejnou složku**, otisk správcovského tokenu (`php -r "echo hash('sha256','TOKEN');"`) a povolené originy.
3. Sestavit aplikaci (`npm run build`), obsah `dist/` nahrát vedle. Správcovský panel je na `admin.html`.

## Android aplikace (APK)
Obal zajišťuje Capacitor (`capacitor.config.ts`, appId `cz.truhla.penezenka`). Složka `android/` se generuje a není v gitu.
```
npm install
VITE_NETWORK=signet npx vite build
npx cap add android            # jen poprvé
cd android && ./gradlew :app:assembleDebug
# výsledek: android/app/build/outputs/apk/debug/app-debug.apk
```
Debug APK lze nainstalovat přímo do telefonu (povolit instalaci z neznámých zdrojů). Pro ostrou verzi je potřeba podepsat vlastním klíčem a (zatím) přepnout na mainnet až po auditu.
