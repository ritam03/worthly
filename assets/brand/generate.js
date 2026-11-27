// Regenerates the Worthly icon set from vector source (not part of the app bundle).
// Run from a scratch folder that has @resvg/resvg-js installed:
//   npm i @resvg/resvg-js && node <path>/assets/brand/generate.js <outDir>
// then copy the PNGs into assets/images. Brand guide: docs/BRAND.md.
// Generates Worthly brand PNGs from SVG. Usage: node brand.js <outDir>
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

// Brand palette
const deep = '#022C22'; // emerald-950
const mid = '#065F46'; // emerald-800
const glow = '#10B981'; // emerald-500
const gold1 = '#FDE68A';
const gold2 = '#E0A82E';

// The mark: a W whose last stroke rises higher than the first (growth), ending in a gold coin.
// Geometry is in a 1024 box, centered, inside the Android adaptive-icon safe circle (r ~ 313).
function mark({ scale = 1, mono = false } = {}) {
  const s = scale;
  // Raw geometry, then shifted so the whole mark (strokes + coin) is optically centered.
  const dx = -40;
  const dy = 58;
  const tx = (x) => 512 + (x + dx - 512) * s;
  const ty = (y) => 512 + (y + dy - 512) * s;
  const t = (x, y) => `${tx(x)},${ty(y)}`;
  const w = 84 * s;
  // Last stroke rises above the first: a rising line
  const p4 = [632, 650];
  const p5 = [738, 372];
  const d = `M${t(290, 440)} L${t(396, 650)} L${t(514, 470)} L${t(...p4)} L${t(...p5)}`;
  // Coin continues along the last stroke's direction, after a small gap
  const len = Math.hypot(p5[0] - p4[0], p5[1] - p4[1]);
  const dir = [(p5[0] - p4[0]) / len, (p5[1] - p4[1]) / len];
  const r = 54;
  const reach = 42 + 30 + r;
  const coin = { x: tx(p5[0] + dir[0] * reach), y: ty(p5[1] + dir[1] * reach), r: r * s };
  const stroke = mono ? '#FFFFFF' : 'url(#ink)';
  const coinFill = mono ? '#FFFFFF' : 'url(#gold)';
  return `
    <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${coin.x}" cy="${coin.y}" r="${coin.r}" fill="${coinFill}"/>
    ${mono ? '' : `<circle cx="${coin.x - coin.r * 0.3}" cy="${coin.y - coin.r * 0.32}" r="${coin.r * 0.28}" fill="#FFFFFF" opacity="0.55"/>`}`;
}

const defs = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${mid}"/>
      <stop offset="1" stop-color="${deep}"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.3" cy="0.22" r="0.75">
      <stop offset="0" stop-color="${glow}" stop-opacity="0.45"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#C7F9E5"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${gold1}"/>
      <stop offset="1" stop-color="${gold2}"/>
    </linearGradient>
  </defs>`;

const background = `<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#halo)"/>`;

const svgs = {
  // Full-bleed square icon (no transparency, no rounded corners): Expo `icon`
  'icon.png': [1024, `${defs}${background}${mark({ scale: 1.12 })}`],
  // Adaptive icon layers (same size). Foreground stays inside the safe circle.
  'android-icon-background.png': [1024, `${defs}${background}`],
  'android-icon-foreground.png': [1024, `${defs}${mark({ scale: 0.86 })}`],
  'android-icon-monochrome.png': [1024, `${mark({ scale: 0.86, mono: true })}`],
  // Splash: transparent mark, shown on the deep emerald splash background
  'splash-icon.png': [1024, `${defs}${mark({ scale: 1.25 })}`],
  // In-app logo: rounded tile with soft depth
  'logo.png': [
    512,
    `${defs}<clipPath id="r"><rect width="1024" height="1024" rx="232"/></clipPath><g clip-path="url(#r)">${background}${mark({ scale: 1.12 })}</g>`,
  ],
  'favicon.png': [48, `${defs}${background}${mark({ scale: 1.2 })}`],
};

for (const [name, [size, body]] of Object.entries(svgs)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${body}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(out, name), png);
  if (name === 'logo.png' || name === 'icon.png')
    fs.writeFileSync(path.join(out, name.replace('.png', '.svg')), svg);
  console.log(name, size, png.length);
}
