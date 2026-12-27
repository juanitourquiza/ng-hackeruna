#!/usr/bin/env node
/**
 * Genera los iconos de la app instalada, las pantallas de inicio de iPhone y iPad y las imágenes
 * para compartir. Solo hace falta si cambia la marca; el resultado se guarda en el repositorio.
 *
 *   PLAYWRIGHT=/ruta/a/playwright-core node scripts/brand-images.cjs
 *
 * Al cambiar un dibujo conviene cambiar también su nombre: WhatsApp y los móviles guardan
 * la imagen anterior por dirección.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');

const ROOT = path.join(__dirname, '..');
const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(ROOT, file), 'base64')}`;
const KEY = (height, fill = '#0A1216') =>
  `<svg viewBox="22 14 56 88" style="height:${height};display:block;flex:none"><path d="M50 14a26 26 0 0 1 13 48.5L72 102H28l9-39.5A26 26 0 0 1 50 14z" fill="${fill}"/></svg>`;
const CSS = `@font-face{font-family:A;src:url(${data('public/fonts/archivo.woff2', 'font/woff2')});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{height:100vh;font-family:A;color:#0A1216;background:#19C3E6;display:flex;align-items:center;justify-content:center;overflow:hidden}
.marca{font-weight:900;font-stretch:125%;letter-spacing:-.04em;line-height:1}
.t{font-weight:800;font-stretch:75%;letter-spacing:-.015em;line-height:1}`;

/** Ancho, alto y densidad de cada pantalla. Los enlaces están en src/index.html. */
const SCREENS = [[440, 956, 3], [430, 932, 3], [428, 926, 3], [420, 912, 3], [414, 896, 3], [414, 896, 2], [402, 874, 3],
  [393, 852, 3], [390, 844, 3], [375, 812, 3], [375, 667, 2],
  [1032, 1376, 2], [1024, 1366, 2], [834, 1210, 2], [834, 1194, 2], [820, 1180, 2], [810, 1080, 2], [768, 1024, 2], [744, 1133, 2]];

const foot = `<div style="display:flex;align-items:center;gap:16px">${KEY('46px')}<span class="marca" style="font-size:34px">HACKERUNA</span></div>`;
const services = (title, text) => `<div style="width:100%;height:100%;padding:64px;display:flex;flex-direction:column;justify-content:space-between">
<p class="t" style="font-size:148px;word-spacing:.06em">${title}</p><div style="display:flex;justify-content:space-between;align-items:end"><p style="font-size:34px;font-weight:600">${text}</p>${foot}</div></div>`;

const book = (first, second) => `<div style="width:420px;height:560px;background:#0A1216;color:#EAF1F2;padding:36px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:14px 14px 0 rgba(10,18,22,.22)">
<p class="t" style="font-size:70px">${first} <span style="color:#3AD0EF">${second}</span></p><div style="display:flex;justify-content:space-between;align-items:end"><p style="font-weight:700;font-size:26px">Juan Urquiza</p>${KEY('80px', '#3AD0EF')}</div></div>`;

/** 1200×630. Lo importante queda en el cuadrado central: WhatsApp a veces recorta la miniatura. */
const SHARE = {
  'hackeruna': `<div style="display:flex;flex-direction:column;align-items:center;gap:44px">${KEY('270px')}<span class="marca" style="font-size:78px">HACKERUNA</span></div>`,
  'juan-urquiza': `<div style="display:flex;width:100%;height:100%"><div style="flex:1;padding:64px 40px 64px 64px;display:flex;flex-direction:column;justify-content:space-between"><p class="t" style="font-size:128px">Juan<br>Urquiza</p>${foot}</div>
<img src="${data('src/assets/juan-urquiza.jpg', 'image/jpeg')}" style="width:630px;height:630px;object-fit:cover"></div>`,
  'libro': book('Programar con IA,', 'Programar para la IA'),
  'book': book('Build with AI,', 'Build for AI'),
  'servicios': services('IA, MCP y desarrollo web', 'Trabaja con Juan Urquiza'),
  'services': services('AI, MCP and web development', 'Work with Juan Urquiza')
};

(async () => {
  const browser = await chromium.launch();
  const shot = async (width, height, html, file, { scale = 1, background = '#19C3E6' } = {}) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.setContent(`<style>${CSS}body{background:${background}}</style>${html}`);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(image => image.decode())]));
    await page.screenshot({ path: path.join(ROOT, file), ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
    await page.close();
  };

  await shot(180, 180, KEY('62%'), 'public/icons/apple-touch-icon-v3.png');
  for (const size of [192, 512]) {
    await shot(size, size, KEY('66%'), `public/icons/icon-${size}-v3.png`);
    // Android recorta en círculo: el dibujo cabe en el 80 % central.
    await shot(size, size, KEY('50%'), `public/icons/maskable-${size}-v3.png`);
  }
  for (const [width, height, scale] of SCREENS)
    await shot(width, height, KEY('150px'), `public/icons/splash-${width * scale}x${height * scale}.png`, { scale });
  for (const [name, html] of Object.entries(SHARE)) await shot(1200, 630, html, `src/assets/share/${name}.jpg`);
  await browser.close();
})();
