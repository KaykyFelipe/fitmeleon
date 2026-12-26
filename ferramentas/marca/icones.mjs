// Gera a logo (SVG) e os ícones do app a partir de um desenho só.
// Uso: npm install --no-save playwright@1 && npx playwright install chromium && node ferramentas/marca/icones.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ASSETS = fileURLToPath(new URL('../../assets/', import.meta.url));
/** As duas folhas, a espiral e o sorriso: os mesmos traços de `src/components/opening/drawing.ts`. */
const LEFT = 'M325 292A176 176 0 0 1 501 467V608A176 174 0 0 1 325 435Z';
const RIGHT = 'M699 292A176 176 0 0 0 523 467V608A176 174 0 0 0 699 435Z';
const TAIL = 'M503 577C474 535 462 490 458 424L456.4 415.0L453.4 406.6L449.1 398.9L443.6 392.1L437.1 386.5L429.8 382.1L422.1 379.1L414.1 377.5L406.1 377.2L398.2 378.3L390.8 380.7L384.1 384.3L378.1 388.9L373.1 394.3L369.2 400.4L366.5 406.9L364.9 413.7L364.5 420.5L365.3 427.2L367.1 433.5L370.0 439.2L373.7 444.3L378.1 448.6L383.1 452.0L388.5 454.4L394.1 455.8L399.7 456.2L405.2 455.7L410.4 454.2L415.1 452.0L419.2 449.0L422.7 445.5L425.5 441.5L427.4 437.3L428.6 432.8L428.9 428.4L428.5 424.2L427.4 420.1L425.7 416.5L423.4 413.3L420.7 410.7L417.7 408.7L414.5 407.3L411.2 406.5L408.0 406.3L404.9 406.7L402.0 407.6L399.5 408.9L397.4 410.6L395.7 412.5L394.4 414.7L393.6 416.9L393.3 419.0L393.4 421.1L393.9 423.0L394.6 424.7L395.7 426.1L396.9 427.1L398.2 427.9L399.5 428.3';
const SMILE = 'M519 549C580 555 628 530 663 490';
const both = LEFT + RIGHT;
const C = ['#2fd873', '#2f86ff', '#9a5cff', '#ff4545', '#ff9a1f'], AT = [0, 0.24, 0.5, 0.76, 1];
const mix = (a, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
const grad = (id, k) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="325" x2="699" y1="0" y2="0">${C.map((c, i) => `<stop offset="${AT[i]}" stop-color="${mix(c, k)}"/>`).join('')}</linearGradient>`;
const blur = (id, n) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const mask = `<mask id="m" maskUnits="userSpaceOnUse" x="200" y="200" width="620" height="520"><rect x="200" y="200" width="620" height="520" fill="#fff"/><g fill="none" stroke="#000" stroke-width="15.5" stroke-linecap="round" stroke-linejoin="round"><path d="${TAIL}"/><path d="${SMILE}"/></g><circle cx="620" cy="415" r="51" fill="#000"/></mask>`;
const svg = (half, inner, defs = '', y = 450) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${512 - half} ${y - half} ${half * 2} ${half * 2}"><defs>${defs}</defs>${inner}</svg>`;
const defs = `${grad('g', 0)}${grad('gl', 0.22)}${blur('b40', 30)}${blur('b10', 9)}${blur('b1', 1)}${mask}<clipPath id="cl"><path d="${both}"/></clipPath><radialGradient id="wall" gradientUnits="userSpaceOnUse" cx="512" cy="450" r="320"><stop offset="0" stop-color="#14161a"/><stop offset="1" stop-color="#08090a"/></radialGradient>`;
const face = `<path d="${both}" fill="url(#g)" filter="url(#b40)" opacity=".38"/><path d="${both}" fill="url(#g)" stroke="url(#g)" stroke-width="6" filter="url(#b10)" opacity=".7"/><path d="${both}" fill="#08090b"/><g mask="url(#m)"><path d="${both}" fill="url(#g)"/><g clip-path="url(#cl)"><path d="${both}" fill="none" stroke="url(#gl)" stroke-width="22" filter="url(#b10)" opacity=".6"/></g></g><path d="${both}" fill="none" stroke="url(#gl)" stroke-width="13" stroke-linejoin="round"/><path d="${both}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" filter="url(#b1)" opacity=".95"/><circle cx="631" cy="405" r="24" fill="#fff"/>`;
/** As anilhas dos dois lados: o rosto é o meio do halter. Distâncias e proporções da logo verde, com um pouco mais de respiro para o brilho. As medidas são as de `src/components/opening/opening.tsx`. */
const PLATES = [[745, 298, 76, 428], [867, 417, 41, 190]];
const plates = (attrs) => PLATES.flatMap(([x, y, w, h]) => [x, 1024 - x - w].map((left) => `<rect x="${left}" y="${y}" width="${w}" height="${h}" rx="11" ${attrs}/>`)).join('');
const halter = (fill) => `<g filter="url(#b40)" opacity="0.35">${plates('fill="#fff"')}</g><g filter="url(#b10)" opacity="0.75">${plates('fill="none" stroke="#fff" stroke-width="16"')}</g>${plates(`fill="${fill}" stroke="#fff" stroke-width="12"`)}${face}`;
const logo = halter('#dde2e8');
const files = {
  'images/icon.png': [1024, svg(490, `<rect width="1024" height="1024" fill="url(#wall)"/>${logo}`, defs, 500)],
  'images/android-icon-foreground.png': [1024, svg(700, logo, defs, 500)],
  'images/android-icon-monochrome.png': [1024, svg(700, `${plates('fill="#fff"')}<g mask="url(#m)"><path d="${both}" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></g><circle cx="631" cy="405" r="24" fill="#fff"/>`, mask, 500)],
  // Os tubos apagados: a abertura do app começa neste mesmo desenho e acende.
  'images/splash-icon.png': [1024, svg(260, `<path d="${both}" fill="#121518" stroke="#2c3238" stroke-width="7" stroke-linejoin="round"/>`)],
  'images/favicon.png': [96, svg(470, `<rect x="42" y="30" width="940" height="940" rx="210" fill="#0b0c0d"/>${logo}`, defs, 500)],
  'brand/fitmeleon-halter.png': [336, svg(470, logo, defs, 500)],
  // Só o rosto, sem folga: ele cabe atrás do furo da câmera do Android e só aparece no print.
  'brand/fitmeleon-rosto.png': [96, svg(200, face, defs)],
  // No fundo branco, a anilha branca sumiria.
  'brand/fitmeleon-halter-claro.png': [336, svg(470, halter('#34383c'), defs, 500)],
};
writeFileSync(`${ASSETS}brand/fitmeleon-halter-preenchido.svg`, svg(490, logo, defs, 500));
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, [size, drawing]] of Object.entries(files)) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent">${drawing.replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
  await page.screenshot({ path: ASSETS + name, omitBackground: true });
}
await browser.close();
