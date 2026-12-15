import { describe, expect, it } from 'vitest';
import { attrs, readDist } from './html';

const TAG_REST = `(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`;

function classes(tag: string): string[] {
  return (attrs(tag).get('class') ?? '').split(/\s+/).filter(Boolean);
}

function sectionTags(html: string, id: string): string[] {
  const re = new RegExp(`<section${TAG_REST}`, 'gi');
  return [...html.matchAll(re)]
    .map((m) => m[0])
    .filter((tag) => attrs(tag).get('id') === id);
}

const IDS = ['projects', 'about', 'timeline', 'articles'];

describe('Hero と各セクションの余白リズム', () => {
  const html = readDist('index.html');

  it('id="top" の section がちょうど1つあり、上下余白クラスを持つ', () => {
    const topSections = sectionTags(html, 'top');
    expect(topSections).toHaveLength(1);
    expect(classes(topSections[0])).toEqual(
      expect.arrayContaining(['py-12', 'sm:py-20']),
    );
  });

  it('projects, about, timeline, articles の section が揃った上下余白を持つ', () => {
    for (const id of IDS) {
      const sections = sectionTags(html, id);
      expect(sections, id).toHaveLength(1);
      expect(classes(sections[0]), id).toEqual(
        expect.arrayContaining(['py-16', 'sm:py-20']),
      );
    }
  });
});
