import type { SourceFilterRule } from '../content/articles-filter';
import type { Article } from './schemas';

function normalizeUrlToRss(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/rss') ? trimmed : `${trimmed}/rss`;
}

/**
 * note の RSS URL を解決する。
 * 優先順位: 環境変数 NOTE_RSS_URL > articlesConfig.noteRssUrl > profile.links.note + '/rss'
 * マガジン URL (`https://note.com/<user>/m/<id>`) をそのまま書いても自動で `/rss` を補う。
 */
export function resolveNoteRssUrl(
  profileNoteUrl: string,
  configuredRssUrl?: string,
  envRssUrl?: string,
): string {
  const candidate =
    envRssUrl?.trim() || configuredRssUrl?.trim() || profileNoteUrl.trim();
  return normalizeUrlToRss(candidate);
}

/**
 * note RSS の HTML `<description>` からプレーンテキストの短い抜粋を作る。
 */
/**
 * 仮 URL (`https://note.com/` -> `https://note.com/rss`) は note 全体の注目記事 RSS を
 * 返してしまうため、アカウント ID やマガジン ID を含まない URL を未設定として判定する。
 */
export function isPlaceholderNoteRssUrl(rssUrl: string): boolean {
  try {
    const parsed = new URL(rssUrl);
    if (parsed.hostname !== 'note.com' && parsed.hostname !== 'www.note.com') {
      return false;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return cleanPath === '' || cleanPath === '/rss';
  } catch {
    return true;
  }
}

export function stripHtmlAndTruncate(
  html: string,
  maxLength: number = 96,
): string {
  const withoutReadMore = html.replace(/<a\b[^>]*>\s*続きをみる\s*<\/a>/gi, '');
  const plain = withoutReadMore
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  if (!plain) return '';
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

export function hasActiveFilter(rule?: SourceFilterRule): boolean {
  if (!rule) return false;
  return Boolean(
    (rule.includeKeywords && rule.includeKeywords.length > 0) ||
    (rule.excludeKeywords && rule.excludeKeywords.length > 0) ||
    (rule.excludeUrls && rule.excludeUrls.length > 0) ||
    (rule.allowedCategories && rule.allowedCategories.length > 0),
  );
}

/**
 * 媒体ごとのフィルタリングルール（キーワード抽出/除外・URL 除外・カテゴリ制限）を適用する。
 */
export function filterArticles(
  articles: readonly Article[],
  rule?: SourceFilterRule,
): Article[] {
  if (!rule || !hasActiveFilter(rule)) return [...articles];

  const include = (rule.includeKeywords ?? [])
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  const exclude = (rule.excludeKeywords ?? [])
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  const excludeUrls = (rule.excludeUrls ?? [])
    .map((u) => u.trim().replace(/\/+$/, '').toLowerCase())
    .filter(Boolean);
  const allowedCategories = (rule.allowedCategories ?? [])
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);

  return articles.filter((article) => {
    if (allowedCategories.length > 0) {
      const cat = article.category?.trim().toLowerCase() ?? '';
      if (!allowedCategories.includes(cat)) return false;
    }

    if (excludeUrls.length > 0) {
      const normalizedUrl = article.url.replace(/\/+$/, '').toLowerCase();
      if (
        excludeUrls.some(
          (u) => normalizedUrl === u || normalizedUrl.includes(u),
        )
      ) {
        return false;
      }
    }

    const haystack = `${article.title} ${article.excerpt ?? ''}`.toLowerCase();

    if (exclude.length > 0 && exclude.some((k) => haystack.includes(k))) {
      return false;
    }

    if (include.length > 0 && !include.some((k) => haystack.includes(k))) {
      return false;
    }

    return true;
  });
}
