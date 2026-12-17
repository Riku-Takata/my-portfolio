export interface SourceFilterRule {
  /** 指定した場合、タイトルまたは抜粋にいずれかのキーワードを含む記事だけを表示(大文字・小文字を区別しない) */
  includeKeywords?: readonly string[];
  /** タイトルまたは抜粋にいずれかのキーワードを含む記事を除外(例: AI生成記事の目印など) */
  excludeKeywords?: readonly string[];
  /** 指定 URL(またはパス部分一致)の記事を除外 */
  excludeUrls?: readonly string[];
  /** 許可する記事カテゴリ(Zenn の 'tech' | 'idea' など) */
  allowedCategories?: readonly string[];
}

export interface ArticlesConfig {
  /**
   * note の取得元 RSS URL。
   * ご自身の記事だけを掲載用マガジンにまとめて `https://note.com/<ID>/m/<マガジンID>/rss`
   * （末尾 `/rss` なしでも自動補完）を指定すると、AI 生成記事と最も確実に分離できます。
   * 未指定(undefined)の場合は `resume.profile.links.note` + `/rss` を使用します。
   */
  noteRssUrl?: string;
  /** 各媒体から取得する最大件数 */
  maxPerSource: number;
  /** Articles セクションに表示する最大合計件数 */
  maxTotal: number;
  /** 媒体ごとのフィルタリングルール */
  filters: {
    note: SourceFilterRule;
    zenn: SourceFilterRule;
  };
}

// TODO(content): note の掲載用マガジン URL や AI 記事除外キーワードを運用に合わせて調整する
export const articlesConfig: ArticlesConfig = {
  noteRssUrl: undefined,
  maxPerSource: 6,
  maxTotal: 6,
  filters: {
    note: {
      // AI が書いた記事のタイトル・本文に含まれる目印があればここに追加すると自動で除外されます
      excludeKeywords: ['[AI]', '【AI】', 'AI生成', '#AI生成'],
      excludeUrls: [],
    },
    zenn: {
      excludeKeywords: [],
      excludeUrls: [],
    },
  },
};
