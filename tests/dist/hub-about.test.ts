// 新 IA での Hero（要約・30秒マップ・外部リンク）、About & Media Policy、Skills 非表示をビルド後 HTML で確かめる
import { describe, expect, it } from 'vitest';
import { resume } from '../../src/content/resume';
import { loadProfile } from '../../src/lib/content';
import { attrs, decode, htmlFiles, readDist } from './html';

const TAG_REST = `(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`;

function text(s: string): string {
  return decode(s.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function sectionBody(html: string, id: string): string {
  const re = new RegExp(`<section${TAG_REST}`, 'gi');
  const m = [...html.matchAll(re)].find((x) => attrs(x[0]).get('id') === id);
  expect(m, `section#${id}`).toBeDefined();
  const start = m!.index;
  const end = html.indexOf('</section>', start);
  return html.slice(start, end);
}

describe('dist: Hero・About & Media Policy・Nav', () => {
  const html = readDist('index.html');
  const profile = loadProfile();

  it('Hero にプロフィール要約・コアタグ・主要 CTA・外部リンク・30秒マップがある', () => {
    const hero = sectionBody(html, 'top');
    const heroText = text(hero);
    expect(heroText).toContain(profile.nameJa);
    expect(heroText).toContain(profile.summary);
    for (const tag of profile.coreTags) {
      expect(heroText).toContain(tag);
    }
    const anchors = [...hero.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map(
      (m) => attrs(m[0]).get('href') ?? '',
    );
    expect(anchors).toEqual(
      expect.arrayContaining([
        '#projects',
        '#about',
        '#timeline',
        '#articles',
        '/resume.pdf',
        profile.links.github,
        profile.links.zenn,
        profile.links.note,
        profile.links.speakerDeck,
        profile.links.x,
        `mailto:${profile.links.email}`,
      ]),
    );
  });

  it('About に全 domains と Media Policy の4媒体カードがあり、各媒体に role と外部リンクがある', () => {
    const about = sectionBody(html, 'about');
    const aboutText = text(about);
    for (const d of resume.domains) {
      expect(aboutText).toContain(d.title);
      expect(aboutText).toContain(d.description);
    }
    expect(aboutText).toContain('Media Policy');
    for (const m of resume.mediaPolicy) {
      expect(aboutText).toContain(m.role);
      expect(aboutText).toContain(m.description);
    }
    const hrefs = [...about.matchAll(/<a\b[^>]*>/gi)].map(
      (m) => attrs(m[0]).get('href') ?? '',
    );
    expect(hrefs).toEqual([
      profile.links.github,
      profile.links.zenn,
      profile.links.note,
      profile.links.speakerDeck,
    ]);
  });

  it('Skills セクションがなく、全ページの header nav が Projects / About / Timeline / Articles の順', () => {
    expect(html).not.toContain('id="skills"');
    for (const file of htmlFiles()) {
      const pageHtml = readDist(file);
      const navStart = pageHtml.indexOf('<nav');
      const navEnd = pageHtml.indexOf('</nav>', navStart);
      const nav = pageHtml.slice(navStart, navEnd);
      const labels = [...nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map(
        (m) => text(m[1]),
      );
      expect(labels, file).toEqual(['Projects', 'About', 'Timeline', 'Articles']);
    }
  });
});
