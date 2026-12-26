# Servis na dálku

Technik z jednoho telefonu (Android 7+, např. Huawei P10 lite) vidí a ovládá telefon klienta. Klient každé připojení potvrzuje.

| Složka | Co to je |
|---|---|
| `android/` | Aplikace, jedna pro technika i klienta. Kotlin, bez Google služeb. |
| `relay/` | Přepojovací server a stránka pro klienty. Cloudflare Worker, stačí bezplatný tarif. |

Hosting pro PHP (Byethost) server neutáhne, neumí WebSocket.

## Zprovoznění serveru (jednou)

Potřebujete účet na cloudflare.com a Node.js.

```bash
cd relay
npm install
npx wrangler login
npx wrangler deploy                 # vypíše adresu, např. servis-na-dalku.vasejmeno.workers.dev
npx wrangler secret put TECH_KEY    # zvolte dlouhý klíč technika, zadáte ho v P10 lite
```

Pak nahrajte podepsané APK jako `relay/public/servis-na-dalku.apk` a spusťte `npx wrangler deploy` znovu. Klientům posíláte jen adresu serveru.

## Použití

1. **P10 lite:** nainstalovat, „Jsem technik“, adresa serveru, klíč, jméno.
2. **Klient:** otevře adresu serveru, stáhne aplikaci, klepne na „Otevřít a nastavit“ a projde „Co povolit“.
3. **Spárování (jednou):** klient nadiktuje devítimístné číslo, oba porovnají šestimístný kód, klient ho potvrdí.
4. **Připojení:** technik klepne na „Připojit“, klient na „Povolit připojení“ a potvrdí systémové sdílení obrazovky.

## Restart telefonu

- Po zapnutí a prvním odemčení se aplikace klienta sama připojí k serveru.
- Technik nechá obrazovku otevřenou, žádost odejde znovu sama. Klient ji potvrdí.
- Bez potvrzení to nejde: Android chce souhlas se sdílením obrazovky pro každé spojení a aplikace ho neobchází.

## Omezení

- Bankovnictví a další chráněné aplikace jsou v obrazu černé.
- Zamčená obrazovka nejde ovládat, klient telefon odemyká sám. Novější Androidy sdílení při zamčení ukončí.
- Android 13+: u aplikace mimo Google Play je přepínač ovládání nejdřív zamčený, aplikace klientovi ukáže, jak ho povolit.
- Některé značky (Xiaomi, Huawei, Oppo, Vivo…) blokují start po restartu, dokud klient nepovolí automatické spuštění.

## Zabezpečení

- Obraz a pokyny šifruje telefon klienta pro telefon technika (ECDH P-256, AES-256-GCM, nové klíče pro každé spojení). Server obsah nevidí.
- Porovnání kódu odhalí, kdyby se server nebo kdokoli po cestě vydával za druhou stranu.
- Jako technik se k serveru přihlásí jen ten, kdo zná `TECH_KEY`. Klient s klientem mluvit nemůže.
- Klient vidí po celou dobu červený štítek nebo oznámení s tlačítkem Ukončit a má seznam posledních spojení.

## Vývoj

```bash
cd relay && echo 'TECH_KEY=test-key' > .dev.vars && npm run dev     # server na ws://localhost:8787
cd relay && npm test
cd android && ./gradlew testDebugUnitTest -Drelay=ws://127.0.0.1:8787
cd android && ./gradlew assembleRelease
```

Ladicí verze umí i `ws://` v místní síti, ostrá jen `wss://`. Podpis ostré verze se bere z `android/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`), který do repozitáře nepatří.
