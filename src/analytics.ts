/**
 * Lightweight analytics for AEO/GEO measurement.
 *
 * - Google Ads (AW-18403934534) stays as before; its conversion now fires only
 *   when the contact form is submitted (see Contact.tsx), not on every page load.
 * - GA4 is enabled when VITE_GA4_MEASUREMENT_ID is set at build time.
 * - Lead actions (WhatsApp, call, directions, app store) are tracked by one
 *   delegated click listener, so components need no changes.
 * - Visits referred by AI assistants are tagged with an `ai_referral` event.
 */

export const GOOGLE_ADS_ID = 'AW-18403934534';
export const GA4_ID: string | undefined = import.meta.env.VITE_GA4_MEASUREMENT_ID || undefined;

type Gtag = (...args: unknown[]) => void;

function gtag(...args: unknown[]) {
  const fn = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof fn === 'function') fn(...args);
}

/** Inline bootstrap placed in <head>; config calls for Ads and (optionally) GA4. */
export function gtagBootstrap(): string {
  const configs = [`gtag('config', '${GOOGLE_ADS_ID}');`];
  if (GA4_ID) configs.push(`gtag('config', '${GA4_ID}');`);
  return [
    'window.dataLayer = window.dataLayer || [];',
    'function gtag(){dataLayer.push(arguments);}',
    "gtag('js', new Date());",
    ...configs,
  ].join('\n');
}

const AI_REFERRERS: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/, 'chatgpt'],
  [/(^|\.)perplexity\.ai$/, 'perplexity'],
  [/(^|\.)gemini\.google\.com$|(^|\.)bard\.google\.com$/, 'gemini'],
  [/(^|\.)copilot\.microsoft\.com$/, 'copilot'],
  [/(^|\.)claude\.ai$/, 'claude'],
  [/(^|\.)you\.com$/, 'you'],
  [/(^|\.)phind\.com$/, 'phind'],
];

function detectAiSource(): string | null {
  const utm = new URLSearchParams(window.location.search).get('utm_source') ?? '';
  for (const [, name] of AI_REFERRERS) if (utm.toLowerCase().includes(name)) return name;
  if (utm.toLowerCase().includes('openai')) return 'chatgpt';
  if (!document.referrer) return null;
  try {
    const host = new URL(document.referrer).hostname;
    for (const [pattern, name] of AI_REFERRERS) if (pattern.test(host)) return name;
  } catch {
    return null;
  }
  return null;
}

function classifyLink(href: string): string | null {
  if (href.startsWith('https://wa.me/') || href.includes('api.whatsapp.com')) return 'whatsapp_click';
  if (href.startsWith('tel:')) return 'call_click';
  if (href.startsWith('mailto:')) return 'email_click';
  if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps/.test(href)) return 'directions_click';
  if (href.includes('apps.apple.com') || href.includes('play.google.com')) return 'app_store_click';
  return null;
}

let installed = false;

/** Call once on the client after hydration. */
export function installAnalytics() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const aiSource = detectAiSource();
  if (aiSource) gtag('event', 'ai_referral', { ai_source: aiSource, page_path: window.location.pathname });

  document.addEventListener(
    'click',
    (event) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const name = classifyLink(anchor.href);
      if (!name) return;
      gtag('event', name, { link_url: anchor.href, page_path: window.location.pathname });
    },
    { capture: true },
  );
}
