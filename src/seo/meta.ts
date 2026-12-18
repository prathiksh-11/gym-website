import type { MetaDescriptor } from 'react-router';
import { SITE_URL } from '../data/branches';

const DEFAULT_IMAGE = '/logo.png';

interface SeoInput {
  title: string;
  description: string;
  /** Path of the canonical URL, e.g. `/gyms/arekere`. */
  path: string;
  /** Absolute URL or site-relative path of the share image. */
  image?: string;
  /** Keep the page out of search indexes (thank-you pages, 404s). */
  noindex?: boolean;
}

const absolute = (url: string) => (url.startsWith('http') ? url : `${SITE_URL}${url}`);

/**
 * Title, description, canonical, Open Graph and Twitter tags for one page.
 * Every public route builds its `meta` export with this, so tags stay uniform.
 */
export function seo({ title, description, path, image = DEFAULT_IMAGE, noindex }: SeoInput): MetaDescriptor[] {
  const url = `${SITE_URL}${path === '/' ? '/' : path}`;
  const tags: MetaDescriptor[] = [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'Game On Fitness' },
    { property: 'og:locale', content: 'en_IN' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: absolute(image) },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: absolute(image) },
  ];
  if (noindex) tags.push({ name: 'robots', content: 'noindex, follow' });
  return tags;
}
