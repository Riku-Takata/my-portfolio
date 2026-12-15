import process from 'node:process';

export type DeployEnv = 'production' | 'preview' | 'development';

export interface EnvInput {
  SITE_ENV?: string;
  VERCEL_ENV?: string;
  PUBLIC_SITE_URL?: string;
  VERCEL_URL?: string;
  VERCEL_GIT_COMMIT_REF?: string;
  DEV?: boolean;
}

function normalizeDeployEnv(value: string | undefined): DeployEnv | undefined {
  const normalized = value?.trim().toLowerCase();
  if (
    normalized === 'production' ||
    normalized === 'preview' ||
    normalized === 'development'
  ) {
    return normalized;
  }
  return undefined;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function getProcessEnv(overrides: Partial<EnvInput> = {}): EnvInput {
  return {
    SITE_ENV: process.env.SITE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL,
    VERCEL_URL: process.env.VERCEL_URL,
    VERCEL_GIT_COMMIT_REF: process.env.VERCEL_GIT_COMMIT_REF,
    ...overrides,
  };
}

/**
 * ビルド／実行環境を production / preview / development に判定する。
 * 優先順位: SITE_ENV > VERCEL_ENV > Vite DEV フラグ > production (既定の静的ビルド)
 */
export function resolveDeployEnv(env: EnvInput = getProcessEnv()): DeployEnv {
  const explicit = normalizeDeployEnv(env.SITE_ENV);
  if (explicit) return explicit;

  const vercelEnv = normalizeDeployEnv(env.VERCEL_ENV);
  if (vercelEnv) return vercelEnv;

  if (env.DEV === true) return 'development';

  return 'production';
}

export function isProductionEnv(deployEnv: DeployEnv): boolean {
  return deployEnv === 'production';
}

/**
 * canonical / OGP / sitemap / robots で使うサイト URL を解決する(末尾 / なし)。
 * 優先順位: PUBLIC_SITE_URL > (非本番時の VERCEL_URL) > productionUrl
 */
export function resolveSiteUrl(
  productionUrl: string,
  env: EnvInput = getProcessEnv(),
): string {
  const explicit = env.PUBLIC_SITE_URL?.trim();
  if (explicit) {
    try {
      const parsed = new URL(explicit);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return stripTrailingSlash(parsed.origin + parsed.pathname);
      }
    } catch {
      // 無効な URL はフォールバックする
    }
  }

  const deployEnv = resolveDeployEnv(env);
  const vercelUrl = env.VERCEL_URL?.trim();
  if (!isProductionEnv(deployEnv) && vercelUrl) {
    const withoutScheme = vercelUrl.replace(/^https?:\/\//i, '');
    if (withoutScheme) {
      return stripTrailingSlash(`https://${withoutScheme}`);
    }
  }

  return stripTrailingSlash(productionUrl);
}

export function resolveBranchName(
  env: EnvInput = getProcessEnv(),
): string | undefined {
  const ref = env.VERCEL_GIT_COMMIT_REF?.trim();
  return ref ? ref : undefined;
}
