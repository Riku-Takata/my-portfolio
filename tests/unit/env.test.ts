import { describe, expect, it } from 'vitest';
import {
  isProductionEnv,
  resolveBranchName,
  resolveDeployEnv,
  resolveSiteUrl,
} from '../../src/lib/env';

describe('resolveDeployEnv', () => {
  it('未指定の静的ビルドは production を返す', () => {
    expect(resolveDeployEnv({})).toBe('production');
    expect(isProductionEnv(resolveDeployEnv({}))).toBe(true);
  });

  it('VERCEL_ENV に応じて production / preview / development を返す', () => {
    expect(resolveDeployEnv({ VERCEL_ENV: 'production' })).toBe('production');
    expect(resolveDeployEnv({ VERCEL_ENV: 'preview' })).toBe('preview');
    expect(resolveDeployEnv({ VERCEL_ENV: 'development' })).toBe('development');
  });

  it('SITE_ENV は VERCEL_ENV と DEV より優先される', () => {
    expect(
      resolveDeployEnv({
        SITE_ENV: 'preview',
        VERCEL_ENV: 'production',
        DEV: false,
      }),
    ).toBe('preview');
    expect(
      resolveDeployEnv({
        SITE_ENV: 'production',
        VERCEL_ENV: 'preview',
        DEV: true,
      }),
    ).toBe('production');
  });

  it('DEV=true のローカル開発サーバーは development を返す', () => {
    expect(resolveDeployEnv({ DEV: true })).toBe('development');
    expect(isProductionEnv(resolveDeployEnv({ DEV: true }))).toBe(false);
  });
});

describe('resolveSiteUrl', () => {
  const prod = 'https://my-portfolio-riku-takata.vercel.app';

  it('本番環境では productionUrl を返す(末尾 / は除く)', () => {
    expect(resolveSiteUrl(`${prod}/`, { VERCEL_ENV: 'production' })).toBe(prod);
  });

  it('プレビュー環境で VERCEL_URL があるときは https://VERCEL_URL を返す', () => {
    expect(
      resolveSiteUrl(prod, {
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'my-portfolio-git-renewal.vercel.app',
      }),
    ).toBe('https://my-portfolio-git-renewal.vercel.app');
  });

  it('本番環境では VERCEL_URL より productionUrl を優先する', () => {
    expect(
      resolveSiteUrl(prod, {
        VERCEL_ENV: 'production',
        VERCEL_URL: 'my-portfolio-abc123.vercel.app',
      }),
    ).toBe(prod);
  });

  it('PUBLIC_SITE_URL が明示されていれば最優先で使う', () => {
    expect(
      resolveSiteUrl(prod, {
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'my-portfolio-git-renewal.vercel.app',
        PUBLIC_SITE_URL: 'https://staging.example.com/',
      }),
    ).toBe('https://staging.example.com');
  });
});

describe('resolveBranchName', () => {
  it('VERCEL_GIT_COMMIT_REF をトリムして返し、空なら undefined', () => {
    expect(resolveBranchName({ VERCEL_GIT_COMMIT_REF: ' renewal ' })).toBe(
      'renewal',
    );
    expect(resolveBranchName({ VERCEL_GIT_COMMIT_REF: '   ' })).toBeUndefined();
    expect(resolveBranchName({})).toBeUndefined();
  });
});
