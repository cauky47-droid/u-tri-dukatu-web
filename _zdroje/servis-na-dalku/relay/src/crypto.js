/** Stejný protokol jako v aplikaci (Crypto.kt a Protocol.kt), tady z pohledu technika. */

const P256 = { name: 'ECDH', namedCurve: 'P-256' };
const ECDSA = { name: 'ECDSA', hash: 'SHA-256' };
const ECDSA_KEY = { name: 'ECDSA', namedCurve: 'P-256' };

export const utf8 = (s) => new TextEncoder().encode(s);
export const text = (bytes) => new TextDecoder().decode(bytes);
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function b64(bytes) {
  let out = '';
  for (let at = 0; at < bytes.length; at += 0x8000) out += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(out);
}

export function concat(...parts) {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export const randomBytes = (size) => crypto.getRandomValues(new Uint8Array(size));

const sha256 = async (bytes) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));

/** Každá část je uvozená délkou, takže dva různé vstupy nedají stejný otisk. */
export function hash(label, ...parts) {
  const framed = [utf8(label), ...parts].flatMap((part) => {
    const length = new Uint8Array(4);
    new DataView(length.buffer).setUint32(0, part.length);
    return [length, part];
  });
  return sha256(concat(...framed));
}

const firstLong = (bytes) => new DataView(bytes.buffer, bytes.byteOffset).getBigUint64(0);

/** Devítimístné ID odvozené z veřejného klíče. */
export const deviceId = async (pub) => Number(firstLong(await sha256(pub)) % 900_000_000n) + 100_000_000;

/** Šest číslic k porovnání při párování. */
export const shortCode = (transcript) => String(firstLong(transcript) % 1_000_000n).padStart(6, '0');

export async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

export async function verify(pub, data, signature) {
  try {
    const key = await crypto.subtle.importKey('spki', pub, ECDSA_KEY, false, ['verify']);
    return await crypto.subtle.verify(ECDSA, key, derToRaw(signature), data);
  } catch {
    return false;
  }
}

export async function newIdentity() {
  const pair = await crypto.subtle.generateKey(ECDSA_KEY, true, ['sign', 'verify']);
  return exportPair(pair);
}

export async function sign(identity, data) {
  const key = await crypto.subtle.importKey('pkcs8', unb64(identity.priv), ECDSA_KEY, false, ['sign']);
  return rawToDer(new Uint8Array(await crypto.subtle.sign(ECDSA, key, data)));
}

export async function newEphemeral() {
  return exportPair(await crypto.subtle.generateKey(P256, true, ['deriveBits']));
}

/** Jednorázové ECDH a HKDF; vrací klíče pro oba směry v base64, aby šly uložit. */
export async function channelKeys(ephemeral, theirs, transcript) {
  const mine = await crypto.subtle.importKey('pkcs8', unb64(ephemeral.priv), P256, false, ['deriveBits']);
  const pub = await crypto.subtle.importKey('spki', theirs, P256, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, mine, 256));
  const prk = await hmac(transcript, secret);
  const label = (name) => concat(utf8(name), new Uint8Array([1]));
  return { receive: b64(await hmac(prk, label('client'))), send: b64(await hmac(prk, label('tech'))) };
}

export async function seal(key, counter, plain) {
  const k = await crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt']);
  const iv = nonce(counter);
  return concat(iv.subarray(4), new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, plain)));
}

export const counterOf = (sealed) => Number(firstLong(sealed));

export async function open(key, sealed) {
  const k = await crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['decrypt']);
  const iv = nonce(counterOf(sealed));
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, sealed.subarray(8)));
}

function nonce(counter) {
  const iv = new Uint8Array(12);
  new DataView(iv.buffer).setBigUint64(4, BigInt(counter));
  return iv;
}

async function exportPair(pair) {
  return {
    pub: b64(new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey))),
    priv: b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))),
  };
}

/** Java podepisuje v DER, WebCrypto chce r||s po 32 bajtech. */
export function derToRaw(der) {
  if (der[0] !== 0x30) throw new Error('bad DER');
  const out = new Uint8Array(64);
  let at = 2;
  for (let part = 0; part < 2; part++) {
    if (der[at] !== 0x02) throw new Error('bad DER');
    const length = der[at + 1];
    let value = der.subarray(at + 2, at + 2 + length);
    while (value.length > 32 && value[0] === 0) value = value.subarray(1);
    if (value.length > 32) throw new Error('bad DER');
    out.set(value, 32 * part + 32 - value.length);
    at += 2 + length;
  }
  return out;
}

export function rawToDer(raw) {
  const integer = (bytes) => {
    let at = 0;
    while (at < bytes.length - 1 && bytes[at] === 0) at++;
    const trimmed = bytes.subarray(at);
    const value = trimmed[0] & 0x80 ? concat(new Uint8Array([0]), trimmed) : trimmed;
    return concat(new Uint8Array([0x02, value.length]), value);
  };
  const body = concat(integer(raw.subarray(0, 32)), integer(raw.subarray(32)));
  return concat(new Uint8Array([0x30, body.length]), body);
}
