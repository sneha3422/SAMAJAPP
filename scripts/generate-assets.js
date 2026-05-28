// Generates branded icon and splash images for SamajApp
// Run: node scripts/generate-assets.js
const sharp = require('sharp');
const path = require('path');

const OUT = path.join(__dirname, '../assets/images');
const MAROON = '#7b1c1c';
const GOLD = '#ffd700';

function lotusGroup(cx, cy, outerPetalDist, innerPetalDist, outerRx, outerRy, innerRx, innerRy) {
  const outerPetals = Array.from({ length: 8 }, (_, i) => `
    <ellipse cx="0" cy="${-outerPetalDist}" rx="${outerRx}" ry="${outerRy}"
      fill="${GOLD}" opacity="0.88" transform="rotate(${i * 45}, 0, 0)"/>`).join('');

  const innerPetals = Array.from({ length: 8 }, (_, i) => `
    <ellipse cx="0" cy="${-innerPetalDist}" rx="${innerRx}" ry="${innerRy}"
      fill="${GOLD}" opacity="0.65" transform="rotate(${i * 45 + 22.5}, 0, 0)"/>`).join('');

  const cr = outerRx * 1.85;
  return `
  <g transform="translate(${cx}, ${cy})">
    ${outerPetals}
    ${innerPetals}
    <circle cx="0" cy="0" r="${cr + 8}" fill="${MAROON}"/>
    <circle cx="0" cy="0" r="${cr}" fill="none" stroke="${GOLD}" stroke-width="${cr * 0.06}" opacity="0.85"/>
    <circle cx="0" cy="0" r="${cr * 0.72}" fill="rgba(255,215,0,0.12)"/>
    <circle cx="0" cy="0" r="${cr * 0.5}" fill="${GOLD}" opacity="0.92"/>
    <circle cx="0" cy="0" r="${cr * 0.34}" fill="${MAROON}"/>
    <circle cx="0" cy="0" r="${cr * 0.18}" fill="${GOLD}" opacity="0.85"/>
  </g>`;
}

function iconSVG(size) {
  const cx = size / 2, cy = size / 2;
  const r = size * 0.18;
  const pd = { outer: size * 0.175, inner: size * 0.115 };
  const rOuter = { rx: size * 0.056, ry: size * 0.112 };
  const rInner = { rx: size * 0.038, ry: size * 0.076 };
  const corner = size * 0.038;
  const cornerD = size * 0.115;

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="${MAROON}" rx="${size * 0.195}"/>
  <rect x="${size * 0.04}" y="${size * 0.04}" width="${size * 0.92}" height="${size * 0.92}"
    rx="${size * 0.17}" fill="none" stroke="${GOLD}" stroke-width="${size * 0.0078}" opacity="0.55"/>
  <rect x="${size * 0.075}" y="${size * 0.075}" width="${size * 0.85}" height="${size * 0.85}"
    rx="${size * 0.145}" fill="none" stroke="${GOLD}" stroke-width="${size * 0.003}" opacity="0.25"/>
  <circle cx="${cx}" cy="${cy}" r="${size * 0.44}" fill="rgba(255,215,0,0.04)"/>
  <circle cx="${cx}" cy="${cy}" r="${size * 0.32}" fill="rgba(255,215,0,0.05)"/>
  ${lotusGroup(cx, cy, pd.outer, pd.inner, rOuter.rx, rOuter.ry, rInner.rx, rInner.ry)}
  <circle cx="${cornerD}" cy="${cornerD}" r="${corner}" fill="${GOLD}" opacity="0.3"/>
  <circle cx="${size - cornerD}" cy="${cornerD}" r="${corner}" fill="${GOLD}" opacity="0.3"/>
  <circle cx="${cornerD}" cy="${size - cornerD}" r="${corner}" fill="${GOLD}" opacity="0.3"/>
  <circle cx="${size - cornerD}" cy="${size - cornerD}" r="${corner}" fill="${GOLD}" opacity="0.3"/>
</svg>`;
}

function foregroundSVG(size) {
  const cx = size / 2, cy = size / 2;
  const pd = { outer: size * 0.175, inner: size * 0.115 };
  const rOuter = { rx: size * 0.056, ry: size * 0.112 };
  const rInner = { rx: size * 0.038, ry: size * 0.076 };

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  ${lotusGroup(cx, cy, pd.outer, pd.inner, rOuter.rx, rOuter.ry, rInner.rx, rInner.ry)}
</svg>`;
}

function backgroundSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="${MAROON}"/>
  <rect x="${size*0.04}" y="${size*0.04}" width="${size*0.92}" height="${size*0.92}"
    fill="none" stroke="${GOLD}" stroke-width="${size*0.006}" opacity="0.4"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.4}" fill="rgba(255,215,0,0.05)"/>
</svg>`;
}

function monochromaticSVG(size) {
  const cx = size / 2, cy = size / 2;
  const pd = { outer: size * 0.175, inner: size * 0.115 };
  const rOuter = { rx: size * 0.056, ry: size * 0.112 };
  const rInner = { rx: size * 0.038, ry: size * 0.076 };
  const cr = rOuter.rx * 1.85;

  const outerPetals = Array.from({ length: 8 }, (_, i) => `
    <ellipse cx="0" cy="${-pd.outer}" rx="${rOuter.rx}" ry="${rOuter.ry}"
      fill="white" opacity="0.9" transform="rotate(${i * 45}, 0, 0)"/>`).join('');
  const innerPetals = Array.from({ length: 8 }, (_, i) => `
    <ellipse cx="0" cy="${-pd.inner}" rx="${rInner.rx}" ry="${rInner.ry}"
      fill="white" opacity="0.7" transform="rotate(${i * 45 + 22.5}, 0, 0)"/>`).join('');

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(${cx}, ${cy})">
    ${outerPetals}
    ${innerPetals}
    <circle cx="0" cy="0" r="${cr + 8}" fill="black"/>
    <circle cx="0" cy="0" r="${cr}" fill="none" stroke="white" stroke-width="${cr * 0.06}" opacity="0.9"/>
    <circle cx="0" cy="0" r="${cr * 0.5}" fill="white" opacity="0.95"/>
    <circle cx="0" cy="0" r="${cr * 0.34}" fill="black"/>
    <circle cx="0" cy="0" r="${cr * 0.18}" fill="white" opacity="0.9"/>
  </g>
</svg>`;
}

function splashIconSVG(size) {
  const cx = size / 2, cy = size / 2;
  const pd = { outer: size * 0.19, inner: size * 0.125 };
  const rOuter = { rx: size * 0.062, ry: size * 0.124 };
  const rInner = { rx: size * 0.042, ry: size * 0.084 };

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  ${lotusGroup(cx, cy, pd.outer, pd.inner, rOuter.rx, rOuter.ry, rInner.rx, rInner.ry)}
</svg>`;
}

async function generate() {
  const tasks = [
    { svg: iconSVG(1024),         out: 'icon.png',                    size: 1024 },
    { svg: foregroundSVG(1024),   out: 'android-icon-foreground.png', size: 1024 },
    { svg: backgroundSVG(1024),   out: 'android-icon-background.png', size: 1024 },
    { svg: monochromaticSVG(1024),out: 'android-icon-monochrome.png', size: 1024 },
    { svg: splashIconSVG(512),     out: 'splash-icon.png',             size: 512  },
    { svg: iconSVG(48),            out: 'favicon.png',                 size: 48   },
  ];

  for (const { svg, out, size } of tasks) {
    await sharp(Buffer.from(svg))
      .resize(size, size)
      .png()
      .toFile(path.join(OUT, out));
    console.log(`✓ Generated ${out} (${size}x${size})`);
  }

  console.log('\nAll assets generated successfully!');
  console.log('Rebuild the app: npx expo run:android (or use EAS Build)');
}

generate().catch(err => { console.error('Error:', err); process.exit(1); });
