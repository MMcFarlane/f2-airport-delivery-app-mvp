import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PNG } from 'pngjs';

/**
 * Builds the app icon, Android adaptive icon, splash image, favicon and Home header logo
 * from the stakeholder's gold wings logo. Re-run after replacing the source file:
 *   npm run brand:assets
 */
const SOURCE = resolve('artboards/brand/Wingsnack wings logo.png');
const OUT = resolve('assets/images');

/** The round "W" medallion inside the source, measured on the 2061 × 763 file. */
const MEDALLION = { centerX: 1030, centerY: 390, radius: 311 };
const INK: Rgb = [0x11, 0x11, 0x11];

type Rgb = [number, number, number];
type Image = { width: number; height: number; data: Float64Array }; // premultiplied RGBA, 0..1

const source = toImage(PNG.sync.read(readFileSync(SOURCE)));
const scale = source.width / 2061;
const medallion = cropCircle(source, {
  centerX: MEDALLION.centerX * scale,
  centerY: MEDALLION.centerY * scale,
  radius: MEDALLION.radius * scale,
});
const wings = trim(source);

// iOS: opaque, no alpha channel.
write('icon.png', place(canvas(1024, INK), medallion, 820), { opaque: true });
// Android adaptive icon: the medallion stays inside the 66% safe zone.
write('android-icon-foreground.png', place(canvas(512), medallion, 290));
write('android-icon-background.png', canvas(512, INK), { opaque: true });
write('android-icon-monochrome.png', place(canvas(432), monochrome(medallion), 245));
write('favicon.png', place(canvas(48), medallion, 46));
// Splash: the full wings, trimmed so `imageWidth` sizes the logo itself.
write('splash-icon.png', resize(wings, 1024, Math.round((1024 * wings.height) / wings.width)));
// Home header: drawn 30 pt tall, stored at 3×.
write('wingsnack-wings.png', resize(wings, Math.round((90 * wings.width) / wings.height), 90));

function toImage(png: PNG): Image {
  const data = new Float64Array(png.width * png.height * 4);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = png.data[i + 3] / 255;
    data[i] = (png.data[i] / 255) * alpha;
    data[i + 1] = (png.data[i + 1] / 255) * alpha;
    data[i + 2] = (png.data[i + 2] / 255) * alpha;
    data[i + 3] = alpha;
  }
  return { width: png.width, height: png.height, data };
}

function canvas(size: number, color?: Rgb): Image {
  const data = new Float64Array(size * size * 4);
  if (color) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = color[0] / 255;
      data[i + 1] = color[1] / 255;
      data[i + 2] = color[2] / 255;
      data[i + 3] = 1;
    }
  }
  return { width: size, height: size, data };
}

/** Keeps the pixels inside the circle, with a one-pixel soft edge, in a square image. */
function cropCircle(image: Image, circle: { centerX: number; centerY: number; radius: number }): Image {
  const size = Math.ceil(circle.radius * 2);
  const left = circle.centerX - circle.radius;
  const top = circle.centerY - circle.radius;
  const out: Image = { width: size, height: size, data: new Float64Array(size * size * 4) };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const distance = Math.hypot(x + 0.5 - circle.radius, y + 0.5 - circle.radius);
      const mask = Math.min(1, Math.max(0, circle.radius - distance));
      const sx = Math.round(left + x);
      const sy = Math.round(top + y);
      if (mask === 0 || sx < 0 || sy < 0 || sx >= image.width || sy >= image.height) continue;
      const from = (sy * image.width + sx) * 4;
      const to = (y * size + x) * 4;
      for (let c = 0; c < 4; c += 1) out.data[to + c] = image.data[from + c] * mask;
    }
  }
  return out;
}

/** Crops to the visible pixels, ignoring faint glow. */
function trim(image: Image): Image {
  let minX = image.width;
  let minY = image.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (image.data[(y * image.width + x) * 4 + 3] < 0.1) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const data = new Float64Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const from = ((minY + y) * image.width + minX) * 4;
    data.set(image.data.subarray(from, from + width * 4), y * width * 4);
  }
  return { width, height, data };
}

/** Area-average downscale, which keeps the gold detail without aliasing. */
function resize(image: Image, width: number, height: number): Image {
  const data = new Float64Array(width * height * 4);
  const sx = image.width / width;
  const sy = image.height / height;
  for (let y = 0; y < height; y += 1) {
    const y0 = y * sy;
    const y1 = y0 + sy;
    for (let x = 0; x < width; x += 1) {
      const x0 = x * sx;
      const x1 = x0 + sx;
      const sum = [0, 0, 0, 0];
      let weight = 0;
      for (let py = Math.floor(y0); py < Math.min(Math.ceil(y1), image.height); py += 1) {
        const wy = Math.min(py + 1, y1) - Math.max(py, y0);
        for (let px = Math.floor(x0); px < Math.min(Math.ceil(x1), image.width); px += 1) {
          const w = wy * (Math.min(px + 1, x1) - Math.max(px, x0));
          const i = (py * image.width + px) * 4;
          for (let c = 0; c < 4; c += 1) sum[c] += image.data[i + c] * w;
          weight += w;
        }
      }
      const o = (y * width + x) * 4;
      for (let c = 0; c < 4; c += 1) data[o + c] = sum[c] / weight;
    }
  }
  return { width, height, data };
}

/** Draws `image` scaled to `size` wide, centered, over `base`. */
function place(base: Image, image: Image, size: number): Image {
  const scaled = resize(image, size, Math.round((size * image.height) / image.width));
  const left = Math.round((base.width - scaled.width) / 2);
  const top = Math.round((base.height - scaled.height) / 2);
  for (let y = 0; y < scaled.height; y += 1) {
    for (let x = 0; x < scaled.width; x += 1) {
      const from = (y * scaled.width + x) * 4;
      const to = ((top + y) * base.width + left + x) * 4;
      const alpha = scaled.data[from + 3];
      for (let c = 0; c < 4; c += 1) base.data[to + c] = scaled.data[from + c] + base.data[to + c] * (1 - alpha);
    }
  }
  return base;
}

/** Android themed icons use only alpha: brightness becomes coverage, so the W and rim read. */
function monochrome(image: Image): Image {
  const data = new Float64Array(image.data.length);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = image.data[i + 3];
    if (alpha === 0) continue;
    const luma = (0.299 * image.data[i] + 0.587 * image.data[i + 1] + 0.114 * image.data[i + 2]) / alpha;
    const coverage = Math.min(1, Math.max(0, (luma - 0.45) * 2.5)) * alpha;
    data[i] = coverage;
    data[i + 1] = coverage;
    data[i + 2] = coverage;
    data[i + 3] = coverage;
  }
  return { width: image.width, height: image.height, data };
}

function write(name: string, image: Image, options: { opaque?: boolean } = {}) {
  const png = new PNG({
    width: image.width,
    height: image.height,
    colorType: options.opaque ? 2 : 6,
    inputHasAlpha: true,
  });
  for (let i = 0; i < image.data.length; i += 4) {
    const alpha = image.data[i + 3];
    for (let c = 0; c < 3; c += 1) {
      const straight = alpha > 0 ? image.data[i + c] / alpha : 0;
      png.data[i + c] = Math.round(Math.min(1, straight) * 255);
    }
    png.data[i + 3] = Math.round(alpha * 255);
  }
  writeFileSync(resolve(OUT, name), PNG.sync.write(png, { colorType: options.opaque ? 2 : 6 }));
  console.log(`${name} ${image.width}×${image.height}`);
}
