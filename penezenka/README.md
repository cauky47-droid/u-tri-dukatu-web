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
