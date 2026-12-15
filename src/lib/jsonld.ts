import { resume } from '../content/resume';
import { SITE_URL } from './site';

function authorPerson() {
  return { '@type': 'Person' as const, name: resume.profile.nameEn };
}

export function buildPersonJsonLd() {
  return {
    '@context': 'https://schema.org',
    ...authorPerson(),
    alternateName: resume.profile.nameJa,
    url: `${SITE_URL}/`,
    sameAs: [resume.profile.links.github, resume.profile.links.x],
    affiliation: {
      '@type': 'Organization' as const,
      name: resume.profile.affiliation,
    },
  };
}

export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
