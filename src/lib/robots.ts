export interface RobotsOptions {
  allowIndex?: boolean;
}

// robots.txt の本文。本番は Allow + Sitemap、開発・プレビュー環境は Disallow: / で検索非公開にする
export function buildRobotsTxt(
  siteUrl: string,
  options: RobotsOptions = {},
): string {
  const allowIndex = options.allowIndex ?? true;
  if (!allowIndex) {
    return 'User-agent: *\nDisallow: /\n';
  }
  const lines = [
    'User-agent: *',
    'Allow: /',
    `Sitemap: ${siteUrl}/sitemap-index.xml`,
  ];
  return `${lines.join('\n')}\n`;
}
