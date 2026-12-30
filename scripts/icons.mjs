// Regenerates the PNG app icons from the SVG design. Requires `npm i -D sharp` (optional).
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const mark = (s = 1, o = 0) => `
  <g transform="translate(${o} ${o}) scale(${s})">
    <circle cx="146" cy="206" r="15" fill="#34D15C"/>
    <rect x="180" y="178" width="140" height="56" rx="28" fill="#F5F5F7"/>
    <rect x="336" y="178" width="52" height="56" rx="18" fill="#F5F5F7"/>
    <rect x="180" y="278" width="104" height="56" rx="28" fill="#F5F5F7" fill-opacity=".38"/>
    <rect x="336" y="278" width="52" height="56" rx="18" fill="#F5F5F7" fill-opacity=".38"/>
  </g>`;

export const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="114" fill="#0D0D0F"/>${mark(1.18, -46)}</svg>`;
// Maskable: full bleed, artwork inside the 80% safe zone.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0D0D0F"/>${mark(0.92, 20.5)}</svg>`;
const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0D0D0F"/>${mark(1.18, -46)}</svg>`;

await writeFile('public/icons/icon.svg', iconSvg);
await sharp(Buffer.from(iconSvg)).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(Buffer.from(iconSvg)).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile('public/icons/icon-maskable-512.png');
await sharp(Buffer.from(full)).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
console.log('Icons written to public/icons');
