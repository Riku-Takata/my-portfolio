import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../src/lib/site';
import { allFiles, distDir, htmlFiles, metas, readDist } from './html';

function header(file: string): Buffer {
  const fd = openSync(file, 'r');
  try {
    const buf = Buffer.alloc(24);
    readSync(fd, buf, 0, 24, 0);
    return buf;
  } finally {
    closeSync(fd);
  }
}

describe('OGP 画像', () => {
  it('dist の PNG は og/index.png だけ', () => {
    const pngs = allFiles().filter((file) => file.endsWith('.png')).sort();
    expect(pngs, 'dist の PNG 一覧').toEqual(['og/index.png']);
  });

  it('og/index.png は 1200x630 の PNG', () => {
    const file = path.join(distDir, 'og/index.png');
    expect(existsSync(file), `${file} がない`).toBe(true);
    const buf = header(file);
    expect([...buf.subarray(0, 8)]).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
  });

  it.each(htmlFiles())('%s の og:image は共通画像を指す', (file) => {
    const images = metas(readDist(file), 'property', 'og:image');
    const context = `${file}: og:image = ${JSON.stringify(images)}`;
    expect(images, context).toHaveLength(1);
    expect(images[0].startsWith(`${SITE_URL}/`), context).toBe(true);
    const pathname = new URL(images[0]).pathname;
    expect(pathname, context).toBe('/og/index.png');
    expect(existsSync(path.join(distDir, pathname)), context).toBe(true);
  });

  it('フォント(.otf / NotoSansJP)が dist に出ていない', () => {
    const fonts = allFiles().filter(
      (f) => f.endsWith('.otf') || f.includes('NotoSansJP'),
    );
    expect(fonts).toEqual([]);
  });
});
