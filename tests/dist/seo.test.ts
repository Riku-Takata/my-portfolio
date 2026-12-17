import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../src/lib/site';
import { distDir, readDist } from './html';

function locsIn(xml: string, parent: string): string[] {
  return [
    ...xml.matchAll(new RegExp(`<${parent}>\\s*<loc>([^<]*)</loc>`, 'g')),
  ].map((m) => m[1].trim());
}

function allLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1].trim());
}

const indexXml = readDist('sitemap-index.xml');
const sitemapLocs = locsIn(indexXml, 'sitemap');
const sitemapFiles = sitemapLocs.map((l) => l.slice(SITE_URL.length));
const urlLocs = sitemapFiles.flatMap((rel) =>
  locsIn(readDist(rel), 'url').map((loc) => ({ file: rel, loc })),
);

describe('sitemap', () => {
  it('AC-1: index の参照先が dist にある', () => {
    expect(sitemapLocs.length).toBeGreaterThan(0);
    const bad = sitemapLocs.filter((l) => !l.startsWith(`${SITE_URL}/`));
    expect(bad).toEqual([]);
    const missing = sitemapFiles.filter(
      (rel) => !existsSync(path.join(distDir, rel)),
    );
    expect(missing).toEqual([]);
  });

  it('全サイトマップにトップページの URL が1件だけある', () => {
    expect(urlLocs.map((u) => u.loc), JSON.stringify(urlLocs)).toEqual([
      `${SITE_URL}/`,
    ]);
  });

  it('AC-4: /og/ を含む loc がない', () => {
    const files = ['sitemap-index.xml', ...sitemapFiles];
    const violations = files.flatMap((file) =>
      allLocs(readDist(file))
        .filter((l) => l.includes('/og/'))
        .map((l) => `${file}: ${l}`),
    );
    expect(violations).toEqual([]);
  });

  it('AC-14: HTML のページだけが入っている', () => {
    const banned = ['/og/', '/fonts/', '/404', 'robots.txt'];
    const violations = urlLocs
      .filter(
        ({ loc }) => !loc.endsWith('/') || banned.some((s) => loc.includes(s)),
      )
      .map(({ file, loc }) => `${file}: ${loc}`);
    expect(violations).toEqual([]);
  });
});

describe('robots.txt', () => {
  it('AC-5: 必要な行がある', () => {
    expect(existsSync(path.join(distDir, 'robots.txt'))).toBe(true);
    const lines = readDist('robots.txt')
      .split(/\r?\n/)
      .map((l) => l.trim());
    expect(lines).toContain('User-agent: *');
    expect(lines).toContain('Allow: /');
    expect(lines).toContain(`Sitemap: ${SITE_URL}/sitemap-index.xml`);
  });
});

describe('本番環境の保護設定', () => {
  it('本番ビルドには noindex と環境バナーを出さない', () => {
    const html = readDist('index.html');
    expect(html).not.toContain('noindex');
    expect(html).not.toContain('data-env-banner=');
  });
});
