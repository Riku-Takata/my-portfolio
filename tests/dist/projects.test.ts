// 新 IA の #projects（Hero 直下・アーキテクチャ図・ハイライト・詳細ページ導線）をビルド後 HTML で確かめる
import { describe, expect, it } from 'vitest';
import { loadFeaturedProjects } from '../../src/lib/content';
import { formatTimelinePeriod } from '../../src/lib/format';
import { attrs, decode, readDist } from './html';

const TAG_REST = `(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`;

function text(s: string): string {
  return decode(s.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

describe('dist/index.html の #projects', () => {
  const html = readDist('index.html');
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

  it('詳細ページとアーキテクチャ図が存在するプロジェクトに導線と図が出る', () => {
    projects.forEach((p, i) => {
      const card = articles[i];
      const hrefs = [...card.matchAll(new RegExp(`<a${TAG_REST}`, 'gi'))].map(
        (m) => attrs(m[0]).get('href') ?? '',
      );
      expect(hrefs).toContain(`/projects/${p.id}/`);
      const imgs = [...card.matchAll(new RegExp(`<img${TAG_REST}`, 'gi'))];
      expect(imgs.length).toBeGreaterThanOrEqual(1);
    });
  });
});
