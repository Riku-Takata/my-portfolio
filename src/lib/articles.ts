import { formatDate } from './format';
import type { Article } from './schemas';

export type ArticleRow = {
  media: Article['media'];
  badge: string;
  date: string;
  datetime: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  emoji?: string;
  category?: string;
  excerpt?: string;
  readingMinutes?: number;
};

const BADGES: Record<Article['media'], string> = {
  zenn: 'Zenn / Tech',
  note: 'note / Log',
};

// Zenn と note の記事を1つの一覧の行にする。publishedAt の新しい順、同じ時刻は zenn → note の元の順
export function buildArticleRows(
  zenn: Article[] = [],
  note: Article[] = [],
  maxTotal?: number,
): ArticleRow[] {
  const zennList = Array.isArray(zenn) ? zenn : [];
  const noteList = Array.isArray(note) ? note : [];
  const rows = [...zennList, ...noteList]
    .map((a, i) => ({
      a,
      i,
      ms: Number.isNaN(Date.parse(a.publishedAt))
        ? 0
        : Date.parse(a.publishedAt),
    }))
    .sort((x, y) => y.ms - x.ms || x.i - y.i)
    .map(({ a }) => {
      const row: ArticleRow = {
        media: a.media,
        badge:
          BADGES[a.media] ??
          (a.media === 'zenn' ? 'Zenn / Tech' : 'note / Log'),
        date: formatDate(a.publishedAt),
        datetime: a.publishedAt,
        title: a.title,
        url: a.url,
      };
      if (a.thumbnailUrl) row.thumbnailUrl = a.thumbnailUrl;
      if (a.emoji) row.emoji = a.emoji;
      if (a.category) row.category = a.category;
      if (a.excerpt) row.excerpt = a.excerpt;
      if (a.readingMinutes) row.readingMinutes = a.readingMinutes;
      return row;
    });

  return typeof maxTotal === 'number' && maxTotal > 0
    ? rows.slice(0, maxTotal)
    : rows;
}
