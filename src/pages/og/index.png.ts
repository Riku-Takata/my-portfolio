import type { APIRoute } from 'astro';
import { resume } from '../../content/resume';
import { renderOgPng } from '../../lib/og';

export const GET: APIRoute = async () => {
  const png = await renderOgPng({
    title: resume.profile.nameEn,
    summary: resume.profile.summary,
  });
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
