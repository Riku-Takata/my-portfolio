import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resume } from '../../src/content/resume';
import * as jsonld from '../../src/lib/jsonld';
import * as schemas from '../../src/lib/schemas';

const retiredPaths = [
  'src/pages/projects/',
  'src/layouts/ProjectLayout.astro',
  'src/components/mdx/',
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
