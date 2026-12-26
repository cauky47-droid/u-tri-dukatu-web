import { AuthorizationError, CimdFetchError } from '@cloudflare/workers-oauth-provider';
import { hmac, utf8 } from './crypto.js';

/** Přihlášení konektoru: klíč technika a jméno, které uvidí klient. */
export async function authorize(request, env) {
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === 'GET') {
      const asked = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(asked);
      const consent = await oauth.beginConsent(asked);
      return page(consent.headers, details, consent.handle);
    }
    if (request.method !== 'POST') return new Response(null, { status: 405 });

    const form = await request.formData();
    const handle = String(form.get('handle'));
    if (form.get('decision') !== 'approve') {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    // Stránka platí na jedno odeslání, takže i hádání klíče začíná pokaždé znovu.
    const approved = await oauth.approveConsent(request, handle, { scope: ['phones'] });
    const name = String(form.get('name') ?? '').trim().slice(0, 40);
    if (!name || !(await sameKey(String(form.get('key') ?? ''), env.TECH_KEY))) {
      return message('Klíč technika nesouhlasí', 'Vraťte se do Claude a připojte konektor znovu.', 403);
    }
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request, userId: 'technik', metadata: {}, scope: approved.request.scope, props: { name },
    });
    approved.headers.set('Location', redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return Response.redirect(error.redirectTo, 302);
    if (error instanceof AuthorizationError || error instanceof CimdFetchError) {
      return message('Přihlášení vypršelo', 'Vraťte se do Claude a připojte konektor znovu.', 400);
    }
    throw error;
  }
}

async function sameKey(given, expected) {
  if (!expected) return false;
  // Porovnávají se otisky, délka klíče se tak neprozradí.
  const [a, b] = await Promise.all([given, expected].map((key) => hmac(utf8('servis-na-dalku'), utf8(key))));
  return crypto.subtle.timingSafeEqual(a, b);
}

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const layout = (title, body) => `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
</head>
<body>${body}</body>
</html>`;

function page(headers, details, handle) {
  headers.set('Content-Type', 'text/html; charset=utf-8');
  const who = escape(details.clientDomain ?? details.clientName);
  const local = details.redirectIsLoopback
    ? '<p class="notice">Přístup dostane aplikace na tomto počítači. Pokračujte, jen pokud jste přihlášení právě sami spustili.</p>' : '';
  return new Response(layout('Připojit konektor', `
<header>
  <img src="/icon.svg" width="56" height="56" alt="">
  <h1>Ovládání telefonů přes Claude</h1>
  <p>Aplikace ${who} žádá o přístup, odešle se na ${escape(details.redirectHost)}. Bude moct ovládat telefony, které si s ní klient spáruje a pokaždé potvrdí.</p>
</header>
<main>
  ${local}
  <form method="post">
    <input type="hidden" name="handle" value="${escape(handle)}">
    <label for="key">Klíč technika</label>
    <input id="key" name="key" type="password" autocomplete="current-password" required autofocus>
    <label for="name">Vaše jméno nebo servis</label>
    <input id="name" name="name" autocomplete="name" maxlength="40" required aria-describedby="name-help">
    <p id="name-help">Klient uvidí „jméno přes Claude“.</p>
    <button class="button" name="decision" value="approve">Připojit</button>
    <button class="button second" name="decision" value="deny" formnovalidate>Zrušit</button>
  </form>
</main>`), { headers });
}

const message = (title, body, status) => new Response(
  layout(title, `<header><img src="/icon.svg" width="56" height="56" alt=""><h1>${title}</h1><p>${body}</p></header>`),
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
