import type { APIRoute } from 'astro';
import {
  getProcessEnv,
  isProductionEnv,
  resolveDeployEnv,
  resolveSiteUrl,
} from '../lib/env';
import { buildRobotsTxt } from '../lib/robots';
import { SITE_URL } from '../lib/site';

export const GET: APIRoute = () => {
  const env = getProcessEnv({ DEV: import.meta.env.DEV });
  const allowIndex = isProductionEnv(resolveDeployEnv(env));
  const siteUrl = resolveSiteUrl(SITE_URL, env);

  return new Response(buildRobotsTxt(siteUrl, { allowIndex }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
