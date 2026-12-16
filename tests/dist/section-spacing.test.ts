import { describe, expect, it } from 'vitest';
import { attrs, readDist } from './html';

const TAG_REST = `(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`;

function classes(tag: string): string[] {
  return (attrs(tag).get('class') ?? '').split(/\s+/).filter(Boolean);
}

function sectionById(
  html: string,
  id: string,
): { tag: string; body: string } {
  const re = new RegExp(`<section${TAG_REST}`, 'gi');
  const sections = [...html.matchAll(re)].filter(
    (m) => attrs(m[0]).get('id') === id,
  );
  if (sections.length === 0) {
    throw new Error(`Section with id="${id}" not found`);
  }
  const m = sections[0];
  const close = html.indexOf('</section', m.index);
  const body = close === -1 ? '' : html.slice(m.index, close);
  return { tag: m[0], body };
}

const IDS = ['projects', 'about', 'timeline', 'articles'];

describe('dist/index.html: セクションの余白と見出し統一', () => {
  const html = readDist('index.html');

  it('各セクションが共通の上下余白(py-16 sm:py-20)を持つ', () => {
    for (const id of IDS) {
      const { tag } = sectionById(html, id);
      expect(classes(tag)).toEqual(
        expect.arrayContaining(['py-16', 'sm:py-20']),
      );
    }
  });

  it('各セクションの h2 が1つあり、見出しクラスがすべて統一されている', () => {
    const h2ClassStrings: string[] = [];
    for (const id of IDS) {
      const { body } = sectionById(html, id);
      const h2s = [...body.matchAll(new RegExp(`<h2${TAG_REST}`, 'gi'))];
      expect(h2s).toHaveLength(1);
      const classAttr = attrs(h2s[0][0]).get('class') ?? '';
      h2ClassStrings.push(classAttr);
      expect(classes(h2s[0][0])).toEqual(
        expect.arrayContaining(['text-2xl', 'font-bold', 'tracking-tight']),
      );
    }
    expect(new Set(h2ClassStrings).size).toBe(1);
  });

  it('セクションと h2 にグラデーション禁止クラスがない', () => {
    const forbidden = /^(bg-gradient-|bg-linear-|from-|via-|to-)/;
    for (const id of IDS) {
      const { tag, body } = sectionById(html, id);
      const h2s = [...body.matchAll(new RegExp(`<h2${TAG_REST}`, 'gi'))];
      for (const cls of [...classes(tag), ...classes(h2s[0][0])]) {
        const base = cls.slice(cls.lastIndexOf(':') + 1);
        expect(base).not.toMatch(forbidden);
      }
    }
  });
});
