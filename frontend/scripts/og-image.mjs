// Vorschaubild für geteilte Links (public/og-image.png, 1200 × 630). Ohne Zahlen, damit es nicht veraltet.
// Aufruf in frontend/: node scripts/og-image.mjs   (Chromium über CHROME_PATH, sonst das von Playwright)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const font = (path) => readFileSync(join(here, '..', 'node_modules', '@fontsource', path)).toString('base64');
const prompt = font('prompt/files/prompt-latin-700-normal.woff2');
const promptRegular = font('prompt/files/prompt-latin-400-normal.woff2');
const logo = readFileSync(join(here, '..', '..', 'public', 'favicon.svg'), 'utf8');
const nunito = font('nunito-sans/files/nunito-sans-latin-400-normal.woff2');

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Prompt; font-weight: 400; src: url(data:font/woff2;base64,${promptRegular}) format('woff2'); }
@font-face { font-family: Prompt; font-weight: 700; src: url(data:font/woff2;base64,${prompt}) format('woff2'); }
@font-face { font-family: Nunito; font-weight: 400; src: url(data:font/woff2;base64,${nunito}) format('woff2'); }
html, body { margin: 0; }
body { width: 1200px; height: 630px; background: #1b2a5e; color: #fff; font-family: Nunito; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; padding: 72px 80px; }
.logo { display: flex; align-items: center; gap: 18px; font-family: Prompt; font-weight: 400; font-size: 56px; }
.logo strong { font-weight: 700; }
.logo svg { width: 72px; height: 72px; border-radius: 16px; box-shadow: 0 0 0 2px rgb(255 255 255 / 0.3); }
h1 { font-family: Prompt; font-size: 76px; line-height: 1.08; margin: 0; max-width: 960px; }
h1 em { font-style: normal; color: #abc950; }
.foot { display: flex; justify-content: space-between; font-size: 30px; color: #c2cbe6; }
.boom { height: 44px; margin-left: -80px; width: 1000px; border-radius: 0 22px 22px 0; background: repeating-linear-gradient(115deg, #fff 0 70px, #d8352c 70px 140px); }
.band { position: absolute; left: 0; right: 0; bottom: 0; height: 16px; background: #abc950; }
</style></head><body>
<div class="logo">${logo}<span>Singold<strong>Stau</strong></span></div>
<h1><em>Isch se zu?</em> Die Schranke am Bahnhof Schwabmünchen.</h1>
<div class="boom"></div>
<div class="foot"><span>Prognose für die nächsten 60 Minuten</span><span>singoldstau.de</span></div>
<div class="band"></div>
</body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const target = join(here, '..', '..', 'public', 'og-image.png');
await page.screenshot({ path: target });
await browser.close();
console.log(`geschrieben: ${target}`);
