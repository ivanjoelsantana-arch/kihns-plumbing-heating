// tools/build-logo.mjs
// Rebuilds the Kihn's Plumbing & Heating logo (chrome pipe lettering, water-drop
// apostrophe, flame emblem) as SVG, recreated from the shop sign at 845 Main St.
//
// Outputs:
//   site/assets/img/kihns-logo.svg      standalone lockup (emblem + wordmark + tagline)
//   site/assets/img/kihns-emblem.svg    emblem only (favicon / avatar)
//   tools/logo-defs.html                inline <symbol> defs, injected into site/index.html
//
// Run: node tools/build-logo.mjs

import { writeFileSync, readFileSync } from 'node:fs';

const W = 15; // pipe diameter in wordmark units

// ---------- Wordmark geometry (cap height 12 to 108) ----------
const pipes = [
  // K: stem, stub to the wye, two arms
  'M12 10V110', 'M12 60H30', 'M30 60L60 14', 'M30 60L61 108',
  // I
  'M82 10V110',
  // H: two stems and a tee crossbar
  'M104 10V110', 'M144 10V110', 'M104 60H144',
  // N: serpentine pipe (up, over, down, under, up)
  'M166 110V34A14 14 0 0 1 194 34V86A14 14 0 0 0 222 86V10',
  // S: elbowed pipe
  'M294 20H268A16 16 0 0 0 252 36V44A16 16 0 0 0 268 60H276A16 16 0 0 1 292 76V84A16 16 0 0 1 276 100H248',
];

// coupling rings: short segments along the pipe direction, drawn fatter
const seg = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;
const along = (ax, ay, bx, by, from, len) => {
  // ring on segment a->b, starting `from` units before b, length len
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const sx = bx - ux * from, sy = by - uy * from;
  return seg(+sx.toFixed(2), +sy.toFixed(2), +(sx + ux * len).toFixed(2), +(sy + uy * len).toFixed(2));
};
const rings = [
  // K
  seg(12, 10, 12, 17), seg(12, 103, 12, 110), seg(12, 50, 12, 70),
  along(30, 60, 60, 14, 7, 7), along(30, 60, 61, 108, 7, 7),
  along(30, 60, 60, 14, 22, 3.5), along(30, 60, 61, 108, 22, 3.5),
  // I
  seg(82, 10, 82, 17), seg(82, 103, 82, 110), seg(82, 58, 82, 62),
  // H
  seg(104, 10, 104, 17), seg(104, 103, 104, 110), seg(144, 10, 144, 17), seg(144, 103, 144, 110),
  seg(104, 50, 104, 70), seg(144, 50, 144, 70),
  // N
  seg(166, 103, 166, 110), seg(222, 10, 222, 17),
  seg(166, 36, 166, 40), seg(194, 36, 194, 40), seg(194, 80, 194, 84), seg(222, 80, 222, 84),
  // S
  seg(294, 20, 287, 20), seg(248, 100, 255, 100), seg(270, 60, 274, 60),
];

// ---------- Emblem geometry (viewBox -70 -70 140 140) ----------
// crescent on the side opposite `deg`, outer radius R, inner circle offset d
function crescent(R, d, deg, cx = 0, cy = 0) {
  const t = (deg * Math.PI) / 180;
  const h = Math.sqrt(R * R - (d * d) / 4);
  // build in local frame (inner offset along +x), then rotate by t and translate
  const pts = [[d / 2, -h], [d / 2, h]].map(([x, y]) => [
    +(cx + x * Math.cos(t) - y * Math.sin(t)).toFixed(2),
    +(cy + x * Math.sin(t) + y * Math.cos(t)).toFixed(2),
  ]);
  const [a, b] = pts;
  return `M${a[0]} ${a[1]}A${R} ${R} 0 1 0 ${b[0]} ${b[1]}A${R} ${R} 0 0 1 ${a[0]} ${a[1]}Z`;
}
// Swooshes hug the sun's lower-left edge (inner circle pushed up-right), slightly
// rotated against each other so the bands read as a swirl of heat, not rings.
const flames = [
  { d: crescent(63, 25, -28, -2, 3), cls: 'kf1' },
  { d: crescent(63, 15.5, -44, -2, 3), cls: 'kf2' },
  { d: crescent(63, 7.5, -62, -2, 3), cls: 'kf3' },
];

const drop = 'M238 1C238 1 226.5 15.5 226.5 23.5A11.5 11.5 0 0 0 249.5 23.5C249.5 15.5 238 1 238 1Z';

const p = pipes.map(d => `<path d="${d}"/>`).join('');
const r = rings.map(d => `<path d="${d}"/>`).join('');

// Colours (OKLCH). Chrome is a cool neutral; flame and water are the sign's own.
const C = {
  halo: 'oklch(0.14 0.02 25)', edge: 'oklch(0.3 0.008 250)', body: 'oklch(0.67 0.01 250)',
  shade: 'oklch(0.44 0.012 250)', hi: 'oklch(0.88 0.006 250)', spec: 'oklch(0.985 0.003 250)',
  ringBody: 'oklch(0.74 0.01 250)',
};

const defs = `
<svg class="kihns-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">
<defs>
  <g id="kw-pipes">${p}</g>
  <g id="kw-rings">${r}</g>
  <mask id="kw-mask-p" maskUnits="userSpaceOnUse" x="-10" y="-10" width="320" height="140"><use href="#kw-pipes" fill="none" stroke="white" stroke-width="${W}" stroke-linejoin="round"/></mask>
  <mask id="kw-mask-r" maskUnits="userSpaceOnUse" x="-10" y="-10" width="320" height="140"><use href="#kw-rings" fill="none" stroke="white" stroke-width="${W + 4}"/></mask>
  <filter id="kw-soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter>
  <linearGradient id="kw-drop" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="oklch(0.9 0.07 225)"/><stop offset="0.55" stop-color="oklch(0.72 0.13 235)"/><stop offset="1" stop-color="oklch(0.52 0.15 250)"/></linearGradient>
  <radialGradient id="ke-sun" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="oklch(0.97 0.045 85)"/><stop offset="0.32" stop-color="oklch(0.9 0.11 78)"/><stop offset="0.7" stop-color="oklch(0.77 0.17 58)"/><stop offset="1" stop-color="oklch(0.66 0.19 42)"/></radialGradient>
  <linearGradient id="ke-f1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.84 0.13 75)"/><stop offset="1" stop-color="oklch(0.72 0.17 55)"/></linearGradient>
  <linearGradient id="ke-f2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.72 0.18 48)"/><stop offset="1" stop-color="oklch(0.6 0.2 35)"/></linearGradient>
  <linearGradient id="ke-f3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.6 0.21 30)"/><stop offset="1" stop-color="oklch(0.5 0.19 25)"/></linearGradient>

  <symbol id="kihns-word" viewBox="-4 -2 306 122">
    <g fill="none" stroke-linejoin="round">
      <use href="#kw-pipes" stroke="${C.halo}" stroke-width="${W + 7}" opacity=".55" filter="url(#kw-soft)"/>
      <use href="#kw-rings" stroke="${C.halo}" stroke-width="${W + 11}" opacity=".45" filter="url(#kw-soft)"/>
      <use href="#kw-pipes" stroke="${C.edge}" stroke-width="${W + 1.6}"/>
      <use href="#kw-pipes" stroke="${C.body}" stroke-width="${W}"/>
      <g mask="url(#kw-mask-p)">
        <use href="#kw-pipes" stroke="${C.shade}" stroke-width="${W * 0.6}" transform="translate(3.6 3.6)"/>
        <use href="#kw-pipes" stroke="${C.hi}" stroke-width="${W * 0.42}" transform="translate(-2.6 -2.6)"/>
        <use href="#kw-pipes" stroke="${C.spec}" stroke-width="${W * 0.13}" transform="translate(-3.7 -3.7)"/>
      </g>
      <use href="#kw-rings" stroke="${C.edge}" stroke-width="${W + 5.6}"/>
      <use href="#kw-rings" stroke="${C.ringBody}" stroke-width="${W + 4}"/>
      <g mask="url(#kw-mask-r)">
        <use href="#kw-rings" stroke="${C.shade}" stroke-width="${(W + 4) * 0.55}" transform="translate(4.2 4.2)"/>
        <use href="#kw-rings" stroke="${C.hi}" stroke-width="${(W + 4) * 0.4}" transform="translate(-3 -3)"/>
        <use href="#kw-rings" stroke="${C.spec}" stroke-width="${(W + 4) * 0.12}" transform="translate(-4.4 -4.4)"/>
      </g>
    </g>
    <path d="${drop}" fill="url(#kw-drop)" stroke="oklch(0.32 0.06 250)" stroke-width="1.2"/>
    <path d="M233.5 21.5C233.5 17 236 12.5 238 9.5" fill="none" stroke="oklch(0.97 0.02 220)" stroke-width="2" stroke-linecap="round" opacity=".85"/>
    <path d="M248.5 30.5l2.2-4.2 1 4.6 4.2-1.2-3.4 3.2 3 2.8-4.3-.6-.9 4.4-1.6-4.2-4 1.6z" fill="oklch(0.95 0.09 90)" opacity=".9"/>
  </symbol>

  <symbol id="kihns-emblem" viewBox="-70 -70 140 140">
    <g class="kf">${flames.map((f, i) => `<path class="${f.cls}" d="${f.d}" fill="url(#ke-f${i + 1})"/>`).join('')}</g>
    <circle class="ksun" cx="7" cy="-5" r="51" fill="url(#ke-sun)"/>
  </symbol>

  <symbol id="kihns-lockup" viewBox="0 0 330 140">
    <use href="#kihns-emblem" x="0" y="4" width="132" height="132"/>
    <use href="#kihns-word" x="30" y="14" width="296" height="118"/>
  </symbol>
</defs>
</svg>`.trim();

writeFileSync('tools/logo-defs.html', defs + '\n');

// standalone files (defs + a use), for favicon, socials, print
const standalone = (vb, body, w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb}" width="${w}" height="${h}">` +
  defs.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + body + '</svg>\n';

writeFileSync('site/assets/img/kihns-emblem.svg', standalone('-70 -70 140 140', '<use href="#kihns-emblem" x="-70" y="-70" width="140" height="140"/>', 140, 140));
writeFileSync('site/assets/img/kihns-logo.svg', standalone('0 0 560 140',
  '<use href="#kihns-lockup" x="0" y="0" width="330" height="140"/>' +
  '<text x="340" y="66" font-family="Archivo Narrow, Arial Narrow, Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="1" fill="oklch(0.95 0.01 75)">PLUMBING</text>' +
  '<text x="340" y="106" font-family="Archivo Narrow, Arial Narrow, Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="1" fill="oklch(0.95 0.01 75)">&amp; HEATING</text>', 560, 140));

// inject into index.html between markers if present
try {
  const f = 'site/index.html';
  const html = readFileSync(f, 'utf8');
  // the loader animates the emblem's parts, so it gets its own inline copy (not a <use>)
  const loaderEmblem = `<svg class="ld-emblem" viewBox="-70 -70 140 140" aria-hidden="true">` +
    `<g class="kf">${flames.map((f, i) => `<path class="${f.cls}" d="${f.d}" fill="url(#ke-f${i + 1})"/>`).join('')}</g>` +
    `<circle class="ksun" cx="7" cy="-5" r="51" fill="url(#ke-sun)"/></svg>`;
  const out = html
    .replace(/<!--LOGO-DEFS-->[\s\S]*?<!--\/LOGO-DEFS-->/, `<!--LOGO-DEFS-->\n${defs}\n<!--/LOGO-DEFS-->`)
    .replace(/<!--LOADER-EMBLEM-->[\s\S]*?<!--\/LOADER-EMBLEM-->/, `<!--LOADER-EMBLEM-->${loaderEmblem}<!--/LOADER-EMBLEM-->`);
  if (out !== html) { writeFileSync(f, out); console.log('injected logo defs into site/index.html'); }
} catch { /* index.html not written yet */ }
console.log('logo built');
