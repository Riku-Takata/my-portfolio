import { describe, expect, it } from 'vitest';
import {
  filterArticles,
  isPlaceholderNoteRssUrl,
  resolveNoteRssUrl,
  stripHtmlAndTruncate,
} from '../../src/lib/articles-filter';
import type { Article } from '../../src/lib/schemas';

const sample = (overrides: Partial<Article>): Article => ({
  media: 'note',
  title: 'サンプル記事',
  url: 'https://note.com/riku/n/n1',
  publishedAt: '2026-10-01T00:00:00.000Z',
  ...overrides,
});

describe('resolveNoteRssUrl', () => {
  it('profile URL に /rss を自動補完する', () => {
    expect(resolveNoteRssUrl('https://note.com/riku/')).toBe(
      'https://note.com/riku/rss',
    );
    expect(resolveNoteRssUrl('https://note.com/riku/rss')).toBe(
      'https://note.com/riku/rss',
    );
  });

  it('マガジン URL が設定されていれば優先し、/rss を補完する', () => {
    expect(
      resolveNoteRssUrl(
        'https://note.com/riku',
        'https://note.com/riku/m/m123456',
      ),
    ).toBe('https://note.com/riku/m/m123456/rss');
  });

  it('環境変数 NOTE_RSS_URL を最優先で使う', () => {
    expect(
      resolveNoteRssUrl(
        'https://note.com/riku',
        'https://note.com/riku/m/m123456',
        'https://note.com/riku/m/m999999/rss',
      ),
    ).toBe('https://note.com/riku/m/m999999/rss');
  });
});

describe('stripHtmlAndTruncate', () => {
  it('HTML タグと「続きをみる」リンクを除き、指定長で省略する', () => {
    const html =
      '<p>自分の研究と&amp;開発の振り返りです。</p><br/><a href="https://note.com/x">続きをみる</a>';
    expect(stripHtmlAndTruncate(html, 50)).toBe(
      '自分の研究と&開発の振り返りです。',
    );
    expect(stripHtmlAndTruncate('<p>あいうえおかきくけこ</p>', 6)).toBe(
      'あいうえお…',
    );
  });
});

describe('filterArticles', () => {
  const list: Article[] = [
    sample({
      title: '【AI】毎日のニュースまとめ',
      url: 'https://note.com/riku/n/nai1',
      excerpt: 'AI生成の要約記事です',
    }),
    sample({
      title: '衛星 InSAR 研究の振り返り',
      url: 'https://note.com/riku/n/npersonal1',
      excerpt: '自分で設計した解析パイプラインの話',
    }),
    sample({
      media: 'zenn',
      title: 'RAG 検索の設計メモ',
      url: 'https://zenn.dev/riku_takata/articles/rag-memo',
      category: 'tech',
    }),
    sample({
      media: 'zenn',
      title: 'アイデア雑記',
      url: 'https://zenn.dev/riku_takata/articles/idea-note',
      category: 'idea',
    }),
  ];

  it('excludeKeywords で AI 生成記事を除外できる(大文字小文字無視・抜粋も対象)', () => {
    const filtered = filterArticles(list, {
      excludeKeywords: ['【ai】', 'AI生成'],
    });
    expect(filtered.map((a) => a.title)).toEqual([
      '衛星 InSAR 研究の振り返り',
      'RAG 検索の設計メモ',
      'アイデア雑記',
    ]);
  });

  it('includeKeywords で特定キーワードを含む記事だけ抽出できる', () => {
    const filtered = filterArticles(list, {
      includeKeywords: ['insar', 'rag'],
    });
    expect(filtered.map((a) => a.title)).toEqual([
      '衛星 InSAR 研究の振り返り',
      'RAG 検索の設計メモ',
    ]);
  });

  it('excludeUrls で特定記事を URL 指定で除外できる', () => {
    const filtered = filterArticles(list, {
      excludeUrls: ['https://note.com/riku/n/nai1', '/idea-note'],
    });
    expect(filtered.map((a) => a.title)).toEqual([
      '衛星 InSAR 研究の振り返り',
      'RAG 検索の設計メモ',
    ]);
  });

  it('allowedCategories で Zenn の記事種別を絞れる', () => {
    const zennOnly = list.filter((a) => a.media === 'zenn');
    const filtered = filterArticles(zennOnly, {
      allowedCategories: ['tech'],
    });
    expect(filtered.map((a) => a.title)).toEqual(['RAG 検索の設計メモ']);
  });
});

describe('isPlaceholderNoteRssUrl', () => {
  it('アカウント未指定の note.com/rss を未設定と判定する', () => {
    expect(isPlaceholderNoteRssUrl('https://note.com/rss')).toBe(true);
    expect(isPlaceholderNoteRssUrl('https://note.com/')).toBe(true);
    expect(isPlaceholderNoteRssUrl('https://note.com/riku/rss')).toBe(false);
    expect(isPlaceholderNoteRssUrl('https://note.com/riku/m/m123/rss')).toBe(
      false,
    );
  });
});
