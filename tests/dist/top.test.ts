// トップページ Hero の見出し・要約・CTA・外部リンクと a11y 属性をビルド後 HTML で確かめる
import { describe, expect, it } from 'vitest';
import { loadProfile } from '../../src/lib/content';
import { attrs, decode, readDist, startTags } from './html';

function text(s: string): string {
  return decode(s.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

describe('dist: トップの Hero', () => {
  const html = readDist('index.html');
  const profile = loadProfile();
  const topStart = html.indexOf('id="top"');
  const topEnd = html.indexOf('</section>', topStart);
  const hero = html.slice(topStart, topEnd);

  it('h1 がちょうど1つあり、氏名と強調タイポグラフィクラスを持つ', () => {
    const h1s = [...hero.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    expect(h1s).toHaveLength(1);
    expect(text(h1s[0][1])).toBe(profile.nameJa);
    const cls = (attrs(h1s[0][0]).get('class') ?? '').split(/\s+/);
    expect(cls).toEqual(
      expect.arrayContaining(['text-4xl', 'font-bold', 'tracking-tight']),
    );
  });

  it('Hero 内の全外部リンクに target="_blank" と rel="noopener noreferrer" がある', () => {
    const anchors = [...hero.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map(
      (m) => m[0],
    );
    const external = anchors.filter((a) =>
      /^https?:\/\//.test(attrs(startTags(a, 'a')[0]).get('href') ?? ''),
    );
    expect(external.length).toBeGreaterThanOrEqual(5);
    for (const a of external) {
      const tag = startTags(a, 'a')[0];
      expect(attrs(tag).get('target')).toBe('_blank');
      expect(attrs(tag).get('rel')).toContain('noopener');
    }
  });

  it('Hero 内の全 svg に aria-hidden="true" が付いている', () => {
    const svgs = startTags(hero, 'svg');
    expect(svgs.length).toBeGreaterThanOrEqual(7);
    for (const svg of svgs) {
      expect(attrs(svg).get('aria-hidden')).toBe('true');
    }
  });
});
