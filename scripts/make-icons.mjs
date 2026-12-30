#!/usr/bin/env node
// Rasterizes the NUZAZE emblem into PWA icon sizes using sharp (librsvg).
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

mkdirSync('public/icons', { recursive: true });

const svg = readFileSync('public/icon.svg', 'utf8');
const body = svg
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="512" height="512" rx="116" fill="url\(#bg\)"\/>/, '')
  .replace(/<rect width="512" height="512" rx="116" fill="url\(#glow\)"\/>/, '');
const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? '';
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}<rect width="512" height="512" fill="#4A1424"/><g transform="translate(256 256) scale(0.74) translate(-256 -252)">${body}</g></svg>`;

const jobs = [
  ['public/icons/icon-192.png', 192, svg],
  ['public/icons/icon-512.png', 512, svg],
  ['public/icons/apple-touch-icon.png', 180, svg],
  ['public/icons/maskable-512.png', 512, maskable],
  ['public/favicon-32.png', 32, svg],
];

for (const [out, size, source] of jobs) {
  await sharp(Buffer.from(source), { density: 384 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log('wrote', out);
}
