import type { Config } from '@react-router/dev/config';
import { BRANCH_SLUG_LIST, PUBLIC_STATIC_PATHS } from './src/data/branch-slugs';

/**
 * Public pages are pre-rendered to static HTML at build time so search engines
 * and AI crawlers (which often skip JavaScript) can read them. Admin routes stay
 * a client-only app served from the SPA shell.
 */
export default {
  appDirectory: 'src',
  buildDirectory: 'build',
  ssr: false,
  prerender: [...PUBLIC_STATIC_PATHS, ...BRANCH_SLUG_LIST.map((slug) => `/gyms/${slug}`), '/404'],
  // Opt in to React Router v8 behaviour now (none of these features are used by
  // this static site), which also silences the future-flag warnings.
  future: {
    v8_middleware: true,
    v8_splitRouteModules: true,
    v8_viteEnvironmentApi: true,
    v8_passThroughRequests: true,
    v8_trailingSlashAwareDataRequests: true,
  },
} satisfies Config;
