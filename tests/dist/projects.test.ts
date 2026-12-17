import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadFeaturedProjects } from '../../src/lib/content';
import { formatTimelinePeriod } from '../../src/lib/format';
import { linkLabel, sortLinks } from '../../src/lib/links';
import { attrs, decode, distDir, readDist, startTags } from './html';

const html = readDist('index.html');

function text(s: string): string {
  return decode(s.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

describe('dist/index.html の #projects', () => {
  const projects = loadFeaturedProjects();
  const start = html.indexOf('id="projects"');
  const end = html.indexOf('</section>', start);
  const section = html.slice(start, end);
  const articles = [
    ...section.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/gi),
  ].map((m) => m[0]);

  it('#projects が #top より後ろ・#about より前に配置されている', () => {
    const topPos = html.indexOf('id="top"');
    const projectsPos = html.indexOf('id="projects"');
    const aboutPos = html.indexOf('id="about"');
    expect(topPos).toBeGreaterThan(-1);
    expect(projectsPos).toBeGreaterThan(topPos);
    expect(aboutPos).toBeGreaterThan(projectsPos);
  });

  it('代表プロジェクトの件数・タイトル・期間・概要・ハイライト・技術タグが揃っている', () => {
    expect(articles).toHaveLength(projects.length);
    projects.forEach((p, i) => {
      const body = text(articles[i]);
      expect(body).toContain(p.title);
      expect(body).toContain(p.context.label);
      expect(body).toContain(formatTimelinePeriod(p.context.period));
      expect(body).toContain(p.summary);
      expect(body).toContain(p.highlight);
      for (const tech of p.techStack) {
        expect(body).toContain(tech);
      }
    });
  });

  it('外部リンクの順序、ラベル、属性が原稿と一致する', () => {
    articles.forEach((article, i) => {
      const links = [...article.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
      const expected = sortLinks(projects[i].links);
      expect(links).toHaveLength(expected.length);
      expected.forEach((link, j) => {
        const [, attributes, label] = links[j];
        const anchor = attrs(`<a ${attributes}>`);
        expect(anchor.get('href')).toBe(link.url);
        expect(text(label)).toContain(link.label ?? linkLabel(link.media));
        expect(anchor.get('target')).toBe('_blank');
        expect(anchor.get('rel')).toContain('noopener');
      });
    });
  });

  it('AC-11: links が空のプロジェクトには <a> がない', () => {
    articles.forEach((article, i) => {
      const p = projects[i];
      if (p.links.length === 0) {
        expect(startTags(article, 'a')).toHaveLength(0);
      }
    });
  });

  it('AC-12: <article> が <a> の中に入っておらず、<h3> の中に <a> がない', () => {
    for (const article of articles) {
      const h3s = [...article.matchAll(/<h3\b[\s\S]*?<\/h3>/g)];
      for (const h3 of h3s) {
        expect(h3[0]).not.toContain('<a');
      }
    }

    let aDepth = 0;
    for (const m of html.matchAll(/<(?:\/?a\b|article\b)[^>]*>/g)) {
      const tag = m[0];
      if (tag.startsWith('<article')) {
        expect(aDepth).toBe(0);
      } else if (tag.startsWith('</a')) {
        aDepth--;
      } else if (tag.startsWith('<a')) {
        aDepth++;
      }
    }
  });

  it('AC-13: dist/index.html に /projects/ へのリンクと「技術解説を読む」がない', () => {
    const allAHrefs = startTags(html, 'a').map(
      (t) => attrs(t).get('href') ?? '',
    );
    expect(allAHrefs.filter((h) => h.startsWith('/projects/'))).toHaveLength(0);
    expect(html).not.toContain('技術解説を読む');
  });

  it('dist/projects が存在しない', () => {
    const dir = path.join(distDir, 'projects');
    expect(existsSync(dir), `${dir} が存在する`).toBe(false);
  });
});

describe('dist/index.html 全体', () => {
  it('<a> の入れ子がない', () => {
    let depth = 0;
    let max = 0;
    for (const m of html.matchAll(/<a(?=[\s>])|<\/a>/g)) {
      depth += m[0] === '</a>' ? -1 : 1;
      max = Math.max(max, depth);
    }
    expect(max).toBeLessThanOrEqual(1);
  });

  it('target="_blank" の <a> は rel に noopener を含む', () => {
    for (const tag of startTags(html, 'a')) {
      const a = attrs(tag);
      if (a.get('target') === '_blank') {
        expect(a.get('rel') ?? '').toContain('noopener');
      }
    }
  });
});
