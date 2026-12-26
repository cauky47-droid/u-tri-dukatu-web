# Ruka – most mezi chatem Claude a telefonem

Malý server pro aplikaci Ruka. Předává příkazy z chatu Claude do telefonu s Androidem a výsledky zpátky. Běží zdarma na Cloudflare Workers, s webem v ostatních větvích nesouvisí.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cauky47-droid/u-tri-dukatu-web/tree/ruka-most/worker)

## Nasazení

1. Klepni na tlačítko nahoře, přihlas se do Cloudflare a povol přístup ke GitHubu.
2. Nech předvyplněné hodnoty a potvrď nasazení.
3. Otevři adresu nového Workeru (končí na `workers.dev`). Ukáže přesnou adresu, kterou vložíš do aplikace Ruka.

Aplikaci spáruj hned po nasazení. První telefon, který se připojí, si most zamkne pro sebe.

## Bezpečnost

- V kódu nejsou žádné klíče. Vytvoří je telefon při párování a most ukládá jen jejich otisky.
- Obsah obrazovky mostem jen prochází, nikam se neukládá ani neloguje.
- Adresa konektoru, kterou aplikace vytvoří pro Claude, je jako heslo. Nikam ji nevkládej, ani sem.

## Nové párování

V nastavení Workeru změň proměnnou `PAIRING` na jiné číslo a v aplikaci vlož adresu znovu.

## Vývoj

```bash
cd worker
npm install
npm run dev
```
