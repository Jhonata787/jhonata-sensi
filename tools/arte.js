/* Gera o ícone 11.0 (SVG -> PNG em todos os tamanhos). Uso: node tools/arte.js */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..');
const arte = (k, raio) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".55" stop-color="#3b82f6"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>
<radialGradient id="f" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#1a2a58"/><stop offset="1" stop-color="#070a12"/></radialGradient></defs>
<rect width="512" height="512" rx="${raio}" fill="url(#f)"/>
<g transform="translate(256 256) scale(${k}) translate(-256 -256)">
<g fill="none" stroke="url(#g)" stroke-linecap="round">
<path stroke-width="20" d="M256 66a190 190 0 0 1 190 190M256 446A190 190 0 0 1 66 256"/>
<path stroke-width="6" opacity=".45" d="M446 256a190 190 0 0 1-190 190M66 256A190 190 0 0 1 256 66"/>
<path stroke-width="20" d="M256 34v62M256 416v62M34 256h62M416 256h62"/></g>
<path fill="none" stroke="#fff" stroke-width="46" stroke-linecap="round" stroke-linejoin="round" d="M228 162h88v136a62 62 0 0 1-122 14"/>
<circle cx="228" cy="162" r="23" fill="#22d3ee"/></g></svg>`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  async function png(file, size, k, raio) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<style>body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>` + arte(k, raio));
    fs.writeFileSync(path.join(R, file), await p.screenshot({ omitBackground: true }));
  }
  await png('icons/icon-192.png', 192, .92, 112); await png('icons/icon-512.png', 512, .92, 112);
  await png('icons/icon-maskable-192.png', 192, .7, 0); await png('icons/icon-maskable-512.png', 512, .7, 0);
  await png('icons/apple-touch-icon.png', 180, .85, 0); await png('icons/favicon-32.png', 32, 1, 112);
  await png('images/logo.png', 256, .92, 112);
  fs.mkdirSync(path.join(R, 'android/app/src/main/res/mipmap-xxxhdpi'), { recursive: true });
  await png('android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', 192, .85, 112);
  await b.close();
})();
