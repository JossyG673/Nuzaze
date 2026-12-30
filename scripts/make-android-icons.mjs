#!/usr/bin/env node
/**
 * Rasterizes the NUZAZE emblem into Android launcher icons and splash screens.
 * Run after `npx cap sync android`: `node scripts/make-android-icons.mjs`.
 */
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/icon.svg', 'utf8');
const body = svg
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="512" height="512" rx="116" fill="url\(#bg\)"\/>/, '')
  .replace(/<rect width="512" height="512" rx="116" fill="url\(#glow\)"\/>/, '');
const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? '';

const BG = '#4A1424';

const foregroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}<g transform="translate(256 256) scale(0.56) translate(-256 -252)">${body}</g></svg>`;
const roundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}<defs><clipPath id="c"><circle cx="256" cy="256" r="256"/></clipPath></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#glow)"/><g transform="translate(0 2)">${body}</g></g></svg>`;

const legacy = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const adaptive = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

async function png(source, size, out, background = { r: 0, g: 0, b: 0, alpha: 0 }) {
  await sharp(Buffer.from(source), { density: 512 })
    .resize(size, size, { fit: 'contain', background })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log('wrote', out);
}

for (const [density, size] of Object.entries(legacy)) {
  const dir = `android/app/src/main/res/mipmap-${density}`;
  await png(svg, size, `${dir}/ic_launcher.png`);
  await png(roundSvg, size, `${dir}/ic_launcher_round.png`);
}
for (const [density, size] of Object.entries(adaptive)) {
  await png(foregroundSvg, size, `android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`);
}

// Splash screens keep the existing pixel dimensions and replace the artwork.
const splashFiles = [
  'drawable/splash.png',
  'drawable-port-mdpi/splash.png', 'drawable-port-hdpi/splash.png', 'drawable-port-xhdpi/splash.png',
  'drawable-port-xxhdpi/splash.png', 'drawable-port-xxxhdpi/splash.png',
  'drawable-land-mdpi/splash.png', 'drawable-land-hdpi/splash.png', 'drawable-land-xhdpi/splash.png',
  'drawable-land-xxhdpi/splash.png', 'drawable-land-xxxhdpi/splash.png',
];
for (const file of splashFiles) {
  const path = `android/app/src/main/res/${file}`;
  const meta = await sharp(path).metadata();
  const width = meta.width ?? 2732;
  const height = meta.height ?? 2732;
  const logoSize = Math.round(Math.min(width, height) * 0.32);
  const logo = await sharp(Buffer.from(svg), { density: 512 }).resize(logoSize, logoSize).png().toBuffer();
  await sharp({ create: { width, height, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(path);
  console.log('wrote', path, `${width}x${height}`);
}
