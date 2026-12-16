import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resume } from '../../src/content/resume';
import * as jsonld from '../../src/lib/jsonld';
import * as schemas from '../../src/lib/schemas';

const retiredPaths = [
  'src/pages/projects/',
  'src/layouts/ProjectLayout.astro',
  'src/components/mdx/',
  'src/content.config.ts',
  'src/content/projects/',
  'src/assets/diagrams/',
  'scripts/build-diagrams.mjs',
  'scripts/lib/diagrams.mjs',
  'mermaid.config.json',
  'docs/project-template.mdx',
];

describe('詳細ページ廃止', () => {
  it.each(retiredPaths)('%s が存在しない', (file) => {
    expect(existsSync(new URL(`../../${file}`, import.meta.url))).toBe(false);
  });

  it('src 以下に MDX 原稿が存在しない', () => {
    const src = new URL('../../src/', import.meta.url);
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' });
    expect(files.filter((file) => file.endsWith('.mdx'))).toEqual([]);
  });

  it('詳細ページ用の依存関係と書き出しコマンドが存在しない', () => {
    const manifest = new URL('../../package.json', import.meta.url);
    const { dependencies, devDependencies, scripts } = JSON.parse(
      readFileSync(manifest, 'utf8'),
    );
    const packages = { ...dependencies, ...devDependencies };

    expect(packages).not.toHaveProperty('@astrojs/mdx');
    expect(packages).not.toHaveProperty('@tailwindcss/typography');
    expect(packages).not.toHaveProperty('@mermaid-js/mermaid-cli');
    expect(scripts).not.toHaveProperty('diagrams');
  });

  it.each([
    ['astro.config.mjs', /@astrojs\/mdx|\bshikiConfig\b/],
    ['src/styles/global.css', /@tailwindcss\/typography|\.astro-code\b/],
  ])('%s に詳細ページ用の設定が存在しない', (file, retired) => {
    const source = readFileSync(
      new URL(`../../${file}`, import.meta.url),
      'utf8',
    );
    expect(source.match(retired), file).toBeNull();
  });

  it('README.md の原稿作成手順は TypeScript 原稿を案内する', () => {
    const file = 'README.md';
    const source = readFileSync(
      new URL(`../../${file}`, import.meta.url),
      'utf8',
    );
    const instructions = source
      .split('## 原稿の書き方\n')[1]
      ?.split('\n## ')[0];

    const contentFields = {
      resume: [
        'profile.nameJa',
        'profile.nameEn',
        'affiliation',
        'coreTags',
        'summary',
        'profile.links',
        'domains',
        'mediaPolicy',
      ],
      projects: [
        'id',
        'context.label',
        'context.period',
        'title',
        'summary',
        'highlight',
        'techStack',
        'links',
        'featured: true',
        'order',
      ],
      timeline: ['kind', 'period', 'title', 'org', 'links'],
    };
    const sections = instructions?.split('\n### ') ?? [];

    for (const [name, fields] of Object.entries(contentFields)) {
      const path = `src/content/${name}.ts`;
      const section = sections.find((section) =>
        section.includes(`\`${path}\``),
      );
      for (const field of fields) {
        expect(section, `${file} の ${path} の編集手順`).toContain(
          `\`${field}\``,
        );
      }
    }
    expect(instructions, file).not.toMatch(/\.mdx\b|Mermaid|npm run diagrams/i);
  });

  it('詳細ページ用のスキーマと構造化データの関数を公開しない', () => {
    expect(schemas).not.toHaveProperty('projectSchema');
    expect(jsonld).not.toHaveProperty('buildCreativeWorkJsonLd');
  });

  it('プロフィール原稿に廃止した項目が存在しない', () => {
    for (const field of ['about', 'skills', 'experience']) {
      expect(resume).not.toHaveProperty(field);
    }
    expect(resume.profile).not.toHaveProperty('focus');
  });
});
