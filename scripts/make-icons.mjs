// Erzeugt die App-Icons aus public/icons/icon.svg (Kofferanhänger mit Kompass, Altrosa).
// Nutzt das vorinstallierte Playwright-Chromium, kein Paket im Projekt nötig. Aufruf: NODE_PATH=$(npm root -g) node scripts/make-icons.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// require statt import, damit auch ein global installiertes Playwright (NODE_PATH) gefunden wird
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/icons/${name}.png`, import.meta.url).pathname });
}
await browser.close();
console.log('Icons geschrieben');
