import { XMLParser, XMLValidator } from 'fast-xml-parser';
import {
  articlesConfig,
  type SourceFilterRule,
} from '../content/articles-filter';
import { resume } from '../content/resume';
import {
  filterArticles,
  resolveNoteRssUrl,
  stripHtmlAndTruncate,
} from './articles-filter';
import { articleSchema, type Article } from './schemas';

const TIMEOUT_MS = 10000;

function extractThumbnailUrl(
  item: Record<string, unknown>,
): string | undefined {
  const thumb = item['media:thumbnail'];
  if (typeof thumb === 'string' && thumb.trim() !== '') {
    return thumb.trim();
  }
  if (typeof thumb === 'object' && thumb !== null) {
    const rec = thumb as Record<string, unknown>;
    const candidate = rec['#text'] ?? rec['@_url'];
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate.trim();
    }
  }
  const enclosure = item.enclosure;
  if (typeof enclosure === 'object' && enclosure !== null) {
    const rec = enclosure as Record<string, unknown>;
    if (typeof rec['@_url'] === 'string' && rec['@_url'].trim() !== '') {
      return rec['@_url'].trim();
    }
  }
  return undefined;
}

function defaultNoteRssUrl(): string {
  return resolveNoteRssUrl(
    resume.profile.links.note,
    articlesConfig.noteRssUrl,
    process.env.NOTE_RSS_URL,
  );
}

// ビルド時に note の最新記事を RSS(ユーザーまたはマガジン)から取る。失敗したら warn を1回出して [] を返す。NOTE_OFFLINE=1 なら取得せず []
export async function fetchLatestNotes(
  rssUrl: string = defaultNoteRssUrl(),
  count: number = 5,
  filterRule?: SourceFilterRule,
): Promise<Article[]> {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`count は 1 以上の整数にする: ${JSON.stringify(count)}`);
  }

  // NOTE_OFFLINE=1 のときは取得しない
  if (process.env.NOTE_OFFLINE === '1') {
    return [];
  }

  try {
    const res = await fetch(rssUrl, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(`note の RSS が HTTP ${res.status} を返しました`);
      return [];
    }
    // 元の Response は読まずに残す(同じ Response を何度読んでも本文が取れるように)
    const body = typeof res.clone === 'function' ? res.clone() : res;
    const xml = await body.text();
    if (XMLValidator.validate(xml) !== true) {
      console.warn('note の RSS が正しい XML ではありません');
      return [];
    }
    const parsed = new XMLParser({
      parseTagValue: false,
      ignoreAttributes: false,
    }).parse(xml);
    const raw: unknown = parsed?.rss?.channel?.item;
    const items: unknown[] =
      raw === undefined || raw === null ? [] : Array.isArray(raw) ? raw : [raw];
    if (items.length === 0) {
      console.warn('note の RSS に記事がありません');
      return [];
    }

    const found: { ms: number; article: Article }[] = [];
    for (const it of items) {
      if (typeof it !== 'object' || it === null) continue;
      const rec = it as Record<string, unknown>;
      const { title, link, pubDate, description } = rec;
      if (
        typeof title !== 'string' ||
        typeof link !== 'string' ||
        typeof pubDate !== 'string'
      ) {
        continue;
      }
      const ms = Date.parse(pubDate);
      if (Number.isNaN(ms)) continue;

      const candidate: Record<string, unknown> = {
        media: 'note',
        title,
        url: link,
        publishedAt: new Date(ms).toISOString(),
      };

      const thumbnailUrl = extractThumbnailUrl(rec);
      if (thumbnailUrl) {
        try {
          if (new URL(thumbnailUrl).protocol === 'https:') {
            candidate.thumbnailUrl = thumbnailUrl;
          }
        } catch {
          // 無効なサムネイル URL は無視して記事自体は残す
        }
      }

      if (typeof description === 'string') {
        const excerpt = stripHtmlAndTruncate(description, 96);
        if (excerpt) candidate.excerpt = excerpt;
      }

      const r = articleSchema.safeParse(candidate);
      if (r.success) found.push({ ms, article: r.data });
    }
    const sorted = found.sort((a, b) => b.ms - a.ms).map((f) => f.article);
    return filterArticles(sorted, filterRule).slice(0, count);
  } catch (e) {
    console.warn('note の記事を取得できませんでした', e);
    return [];
  }
}
