import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildArticleRows } from '../../src/lib/articles';
import type { Article } from '../../src/lib/schemas';

const z = (title: string, publishedAt: string): Article => ({
  media: 'zenn',
  title,
  url: `https://zenn.dev/riku_takata/articles/${title}`,
  publishedAt,
});

const n = (title: string, publishedAt: string): Article => ({
  media: 'note',
  title,
  url: `https://note.com/riku_takata/n/${title}`,
  publishedAt,
});

describe('buildArticleRows', () => {
  it('AC-2: 戻り値の各要素はちょうど6つのキーを持ち、title と url は元の値と同じ', () => {
    const zenn = [z('z1', '2025-01-01T00:00:00Z')];
    const note = [n('n1', '2025-01-02T00:00:00Z')];
    const rows = buildArticleRows(zenn, note);
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual([
        'badge',
        'date',
        'datetime',
        'media',
        'title',
        'url',
      ]);
    }
    const noteRow = rows.find((r) => r.media === 'note');
    expect(noteRow?.title).toBe('n1');
    expect(noteRow?.url).toBe('https://note.com/riku_takata/n/n1');
  });

  it('AC-3: badge は zenn なら Zenn / Tech、note なら note / Log', () => {
    const rows = buildArticleRows(
      [z('z1', '2025-01-01T00:00:00Z')],
      [n('n1', '2025-01-02T00:00:00Z')],
    );
    expect(rows.find((r) => r.media === 'zenn')?.badge).toBe('Zenn / Tech');
    expect(rows.find((r) => r.media === 'note')?.badge).toBe('note / Log');
  });

  it('AC-4: datetime は入力と同じ文字列、date は formatDate と同じ YYYY.MM.DD', () => {
    const rows = buildArticleRows(
      [z('z1', '2025-01-01T00:30:00+09:00')],
      [n('n1', '2024-12-31T15:30:00Z')],
    );
    expect(rows[0].datetime).toBe('2025-01-01T00:30:00+09:00');
    expect(rows[0].date).toBe('2025.01.01');
    expect(rows[1].datetime).toBe('2024-12-31T15:30:00Z');
    expect(rows[1].date).toBe('2025.01.01');
  });

  it('AC-5: 媒体をまたいで publishedAt の新しい順に並び、件数は切り詰めない', () => {
    const zennItem = z('z1', '2025-03-01T08:00:00+09:00'); // 2025-02-28T23:00:00Z
    const noteItem = n('n1', '2025-02-28T23:30:00Z'); // 30分新しい
    const rows1 = buildArticleRows([zennItem], [noteItem]);
    expect(rows1[0].title).toBe('n1');
    expect(rows1[1].title).toBe('z1');

    // 交互に並ぶケース
    const zennList = [
      z('z-new', '2025-05-01T00:00:00Z'),
      z('z-old', '2025-03-01T00:00:00Z'),
    ];
    const noteList = [
      n('n-mid', '2025-04-01T00:00:00Z'),
      n('n-oldest', '2025-02-01T00:00:00Z'),
    ];
    const rows2 = buildArticleRows(zennList, noteList);
    expect(rows2.map((r) => r.title)).toEqual([
      'z-new',
      'n-mid',
      'z-old',
      'n-oldest',
    ]);

    // 5件 + 5件 = 10件 (切り詰めない)
    const zenn5 = [
      z('z5', '2025-01-05T00:00:00Z'),
      z('z4', '2025-01-04T00:00:00Z'),
      z('z3', '2025-01-03T00:00:00Z'),
      z('z2', '2025-01-02T00:00:00Z'),
      z('z1', '2025-01-01T00:00:00Z'),
    ];
    const note5 = [
      n('n5', '2025-02-05T00:00:00Z'),
      n('n4', '2025-02-04T00:00:00Z'),
      n('n3', '2025-02-03T00:00:00Z'),
      n('n2', '2025-02-02T00:00:00Z'),
      n('n1', '2025-02-01T00:00:00Z'),
    ];
    const rows10 = buildArticleRows(zenn5, note5);
    expect(rows10).toHaveLength(10);
  });

  it('AC-6: publishedAt が同じ時刻なら [...zenn, ...note] の順を保つ', () => {
    const sameTime = '2025-01-01T12:00:00Z';
    const zennList = [z('z1', sameTime), z('z2', sameTime)];
    const noteList = [n('n1', sameTime), n('n2', sameTime)];
    const rows = buildArticleRows(zennList, noteList);
    expect(rows.map((r) => r.title)).toEqual(['z1', 'z2', 'n1', 'n2']);
  });

  it('AC-7: 片方が空なら他方だけで行ができ、両方空なら空配列', () => {
    const zenn = [z('z1', '2025-01-01T00:00:00Z')];
    const note = [n('n1', '2025-01-02T00:00:00Z')];

    const zennOnly = buildArticleRows(zenn, []);
    expect(zennOnly).toHaveLength(1);
    expect(zennOnly[0].title).toBe('z1');

    const noteOnly = buildArticleRows([], note);
    expect(noteOnly).toHaveLength(1);
    expect(noteOnly[0].title).toBe('n1');

    const empty = buildArticleRows([], []);
    expect(empty).toEqual([]);

    expect(buildArticleRows()).toEqual([]);
    expect(buildArticleRows(undefined, undefined)).toEqual([]);
    expect(buildArticleRows(zenn)).toHaveLength(1);
    expect(buildArticleRows(undefined, note)).toHaveLength(1);
  });

  it('AC-8: 引数の配列とその要素を書き換えない', () => {
    const zenn = [z('z1', '2025-01-01T00:00:00Z')];
    const note = [n('n1', '2025-01-02T00:00:00Z')];
    const zennClone = structuredClone(zenn);
    const noteClone = structuredClone(note);

    buildArticleRows(zenn, note);

    expect(zenn).toEqual(zennClone);
    expect(note).toEqual(noteClone);
  });
});

describe('articles.ts のモジュール境界', () => {
  it('astro: で始まるモジュールを import しない', () => {
    const source = readFileSync(
      new URL('../../src/lib/articles.ts', import.meta.url),
      'utf8',
    );
    const matches = [
      ...source.matchAll(/(?:from\s+|import\s*\(\s*)['"](astro:[^'"]*)['"]/g),
    ].map((m) => m[1]);
    expect(matches).toEqual([]);
  });

  it('src/content を import しない', () => {
    const source = readFileSync(
      new URL('../../src/lib/articles.ts', import.meta.url),
      'utf8',
    );
    const matches = [
      ...source.matchAll(
        /(?:from\s+|import\s*\(\s*)['"]([^'"]*content[^'"]*)['"]/g,
      ),
    ].map((m) => m[1]);
    expect(matches).toEqual([]);
  });
});
