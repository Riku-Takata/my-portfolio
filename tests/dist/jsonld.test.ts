import { describe, expect, it } from 'vitest';
import { resume } from '../../src/content/resume';
import { SITE_URL } from '../../src/lib/site';
import { htmlFiles, readDist, scripts } from './html';

function ldScripts(html: string) {
  return scripts(html).filter(
    (s) => s.attrs.get('type') === 'application/ld+json',
  );
}

function jsonLds(html: string): Record<string, unknown>[] {
  return ldScripts(html).map((s) => JSON.parse(s.body));
}

describe('dist: トップの Person', () => {
  const html = readDist('index.html');
  const persons = jsonLds(html).filter((j) => j['@type'] === 'Person');

  it('JSON.parse できる', () => {
    expect(() => jsonLds(html)).not.toThrow();
  });
  it('Person がちょうど1つ', () => {
    expect(persons).toHaveLength(1);
  });
  it('値が resume と一致する', () => {
    const p = persons[0];
    expect(p['@context']).toBe('https://schema.org');
    expect(p.name).toBe(resume.profile.nameEn);
    expect(p.alternateName).toBe(resume.profile.nameJa);
    expect(p.url).toBe(`${SITE_URL}/`);
    expect(p.sameAs).toEqual([
      resume.profile.links.github,
      resume.profile.links.x,
    ]);
  });
  it('affiliation は Organization', () => {
    const a = persons[0].affiliation as Record<string, unknown>;
    expect(typeof a).toBe('object');
    expect(a).not.toBeNull();
    expect(a['@type']).toBe('Organization');
    expect(a.name).toBe(resume.profile.affiliation);
  });
});

describe('dist: 出力範囲', () => {
  it('404 に JSON-LD がない', () => {
    expect(ldScripts(readDist('404.html'))).toHaveLength(0);
  });
  it('JSON-LD を含むのはトップだけ', () => {
    const withLd = htmlFiles()
      .filter((f) => ldScripts(readDist(f)).length > 0)
      .sort();
    expect(withLd, 'JSON-LD を含む HTML 一覧').toEqual(['index.html']);
  });
});
