/**
 * Branch URL slugs, in display order. Kept free of imports so build tooling
 * (react-router.config.ts, sitemap script) can read it without bundling images.
 * `branches.ts` is typed against this list, so the two cannot drift.
 */
export const BRANCH_SLUG_LIST = [
  'arekere',
  'vijaya-bank-layout',
  'btm-layout-1',
  'btm-layout-2',
  'wilson-garden',
  'vijayanagar',
  'akshayanagar',
  'sarjapur-road',
  'kasavanahalli',
  'bellandur',
] as const;

export type BranchSlug = (typeof BRANCH_SLUG_LIST)[number];

/** Public pages that are pre-rendered to static HTML at build time. */
export const PUBLIC_STATIC_PATHS = [
  '/',
  '/about',
  '/gyms',
  '/careers',
  '/contact',
  '/download',
  '/privacy',
  '/membership-terms',
  '/account-deletion',
] as const;
