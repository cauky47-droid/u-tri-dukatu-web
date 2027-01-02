import { defineConfig } from 'vite';

// CSP jen do sestavené aplikace; vývojový server Vite potřebuje vložené skripty.
// script-src zůstává přísně 'self' (to chrání před XSS); inline styly jsou povolené (nízké riziko, ušetří externí soubor).
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; " +
  "media-src 'self' blob:; connect-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base: './',
  // P10 Lite a jiné telefony s Androidem 8 mívají starší WebView.
  build: { target: ['chrome87', 'safari15'], assetsInlineLimit: 0,
    rollupOptions: { input: { main: 'index.html', admin: 'admin.html' } } },
  plugins: [{
    name: 'csp', apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }],
  }],
});
