# Servis na dálku

Technik z jednoho telefonu (Android 7+, např. Huawei P10 lite) vidí a ovládá telefon klienta. Klient dá souhlas — buď ke každému spojení zvlášť, nebo jednou provždy („připojovat kdykoli"). Telefon je taky možné ovládat přímo z Claude přes konektor.

| Složka | Co to je |
|---|---|
| `android/` | Aplikace, jedna pro technika i klienta. Kotlin, bez Google služeb. |
| `relay/` | Přepojovací server, stránka pro klienty a konektor pro Claude. Cloudflare Worker, stačí bezplatný tarif. |

Hosting pro PHP (Byethost) server neutáhne, neumí WebSocket.

## Zprovoznění serveru (jednou)

Potřebujete účet na cloudflare.com a Node.js.

```bash
cd relay
npm install
npx wrangler login
npx wrangler deploy                 # vypíše adresu, např. servis-na-dalku.vasejmeno.workers.dev
npx wrangler secret put TECH_KEY    # zvolte dlouhý klíč technika, zadáte ho v P10 lite i do konektoru
```

Wrangler při prvním `deploy` sám založí úložiště `OAUTH_KV` (přihlášení konektoru). Pak nahrajte podepsané APK jako `relay/public/servis-na-dalku.apk` a spusťte `npx wrangler deploy` znovu. Klientům posíláte jen adresu serveru.

## Použití z druhého telefonu

1. **P10 lite:** nainstalovat, „Jsem technik", adresa serveru, klíč, jméno.
2. **Klient:** otevře adresu serveru, stáhne aplikaci, klepne na „Otevřít a nastavit" a projde „Co povolit" (hlavně **Ovládání technikem** — accessibility).
3. **Spárování (jednou):** klient nadiktuje devítimístné číslo, oba porovnají šestimístný kód, klient ho potvrdí.
4. **Připojení:** technik klepne na „Připojit". Klient zvolí:
   - **Připojovat kdykoli** — trvalý souhlas. Od té chvíle se technik připojí i po restartu telefonu bez jediného doteku klienta (viz níže).
   - **Jen teď** — jednorázově.

## Nepřítomný přístup (připojit kdykoli bez asistence)

Když klient jednou zvolí **Připojovat kdykoli**, další připojení (i po restartu) proběhnou samy:

- Obraz se snímá přes **AccessibilityService.takeScreenshot()** (Android 11+). Nepotřebuje MediaProjection ani systémový dialog, takže funguje i hned po restartu, jakmile se telefon odemkne.
- Po restartu accessibility služba naběhne sama, telefon se ohlásí serveru a technikova žádost se potvrdí automaticky.
- Klient o tom ví: po celou dobu je na kraji obrazovky **červený proužek**; klepnutím se rozbalí tlačítko **Ukončit**. Spojení je i v oznámení a v seznamu posledních spojení.
- Zrušit přístup: klient technika odebere ze seznamu, nebo vypne „Vzdálenou pomoc".
- **Android 7–10** (např. P10 lite jako *klient*) `takeScreenshot` neumí — tam se obraz snímá přes MediaProjection a klient potvrzuje sdílení u každého spojení. Pro nepřítomný přístup používejte jako ovládaný telefon Android 11+.

## Ovládání z Claude (konektor)

Telefon klienta jde ovládat přímo z chatu s Claude — Claude je pro telefon „další technik".

1. V Claude: Nastavení → Konektory → vlastní konektor, adresa `https://VAŠE-ADRESA/mcp`.
2. Claude otevře přihlašovací stránku: zadáte **klíč technika** (`TECH_KEY`) a své jméno. Klient uvidí „jméno přes Claude".
3. Nástroje: `list_phones`, `pair_phone`, `connect`, `read_screen`, `tap`, `swipe`, `type_text`, `press`, `open_app`, `disconnect`. Párování a připojení potvrzuje klient stejně jako u P10 lite (nebo jednou „kdykoli").

Claude čte obrazovku jako **text prvků** (strom accessibility) a podle něj klepe a píše — obrázek je jen doplněk. Proto Claude obslouží i aplikaci, jejíž obraz je chráněný (viz Bankovnictví). Hesla a potvrzení plateb zadává vždy člověk u telefonu.

> Pozor: u připojení přes Claude prochází obsah obrazovky serverem do služby Claude. Mezi dvěma telefony je obsah šifrovaný a server ho nevidí; konektor je výjimka, protože jednou ze stran je sám server.

## Bankovnictví a jiné chráněné aplikace

Bankovní aplikace nastavují oknu `FLAG_SECURE`. **Pixely takového okna na stock (nerootnutém) Androidu nezachytí žádná aplikace** — MediaProjection, `takeScreenshot()` i `screencap` vrátí černou. Je to ochrana systému (SurfaceFlinger), ne této aplikace. Co s tím:

- **Webové internetové bankovnictví v prohlížeči** (George, mojeBanka, IB KB…) `FLAG_SECURE` většinou nemá → vidíte i ovládáte ho plně, bez čehokoli navíc.
- **Claude** ovládá i bankovní aplikaci — nečte pixely, ale strom prvků (tlačítka, pole, texty). Hodí se na proklikání; na zakládání účtu, kde je potřeba přesně vidět, je ale pohodlnější prohlížeč nebo následující krok.
- **Plný obraz bankovní aplikace na telefonu, který vlastníte:** root (Magisk) + modul **LSPosed „DisableFlagSecure"**. Ten `FLAG_SECURE` odstraní a naše běžné snímání pak banku ukáže normálně, včetně plného ovládání. Bez rootu to nejde a tato aplikace se o to nepokouší. (Bez rootu existuje ještě Shizuku s privilegii ADB, ale zachycení chráněných vrstev je verzově vrtkavé — doporučená cesta je DisableFlagSecure.)
- Když se během spojení otevře banka, telefon klienta na to **upozorní** pruhem přes obrazovku; technik dostane poznámku.

## Omezení

- Zamčená obrazovka nejde ovládat, klient telefon odemyká sám. Některé novější Androidy sdílení při zamčení ukončí.
- Android 13+: u aplikace mimo Google Play je přepínač ovládání nejdřív zamčený, aplikace klientovi ukáže, jak ho povolit.
- Některé značky (Xiaomi, Huawei, Oppo, Vivo…) blokují start po restartu, dokud klient nepovolí automatické spuštění.
- `takeScreenshot` zvládne na Androidu 11 jeden snímek za sekundu, od Androidu 12 víc — obraz je plynulý, ne však jako video.
- Od roku 2027 Google globálně zavádí povinné ověření vývojářů i pro aplikace mimo Play; pro trvalé rozdávání klientům s tím počítejte ([blog](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html), [support](https://support.google.com/android-developer-console/answer/16561738)).

## Zabezpečení

- Obraz a pokyny šifruje telefon klienta pro telefon technika (ECDH P-256, AES-256-GCM, nové klíče pro každé spojení). Server obsah **mezi dvěma telefony** nevidí. U konektoru je výjimka — obsah jde přes server do Claude.
- Porovnání šestimístného kódu odhalí, kdyby se server nebo kdokoli po cestě vydával za druhou stranu.
- Jako technik (i přes Claude) se k serveru přihlásí jen ten, kdo zná `TECH_KEY`. Klient s klientem mluvit nemůže.
- Klient vidí po celou dobu červený proužek/štítek nebo oznámení s tlačítkem Ukončit a má seznam posledních spojení (včetně toho, že se otevřela banka).
- Trvalý souhlas („připojovat kdykoli") je vázaný na konkrétního technika a klient ho kdykoli zruší odebráním technika nebo vypnutím pomoci.

## Vývoj

```bash
cd relay && echo 'TECH_KEY=test-key' > .dev.vars && npm run dev     # server na ws://localhost:8787
cd relay && npm test                                                # relay + konektor (MCP)
cd android && ./gradlew testDebugUnitTest
cd android && ./gradlew lintDebug assembleRelease
```

Podpisový klíč (`android/keystore.properties` + `*.jks`) je mimo git. Bez něj nepůjdou aktualizace přes už nainstalovanou aplikaci, proto si ho uschovejte.
