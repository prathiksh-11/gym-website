import { useEffect } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  type LinksFunction,
  type MetaFunction,
} from 'react-router';
import './config/logger';
import './index.css';
import { GOOGLE_ADS_ID, gtagBootstrap, installAnalytics } from './analytics';
import { seo } from './seo/meta';

export const links: LinksFunction = () => [
  { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
  { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
  { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
  { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap',
  },
];

/** Defaults for the client-only shell (admin routes and any page not pre-rendered). */
export const meta: MetaFunction = () =>
  seo({
    title: 'Game On Fitness | Gyms in Bengaluru',
    description:
      'Game On Fitness runs Luxury, Premium and Standard gyms across Bengaluru. Find your nearest branch, timings and membership prices.',
    path: '/',
  });

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#ff5000" />
        <Meta />
        <Links />
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`} />
        <script dangerouslySetInnerHTML={{ __html: gtagBootstrap() }} />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Root() {
  useEffect(() => {
    installAnalytics();
  }, []);

  return <Outlet />;
}

/** Shown while the client-only shell loads (admin routes). */
export function HydrateFallback() {
  return <div className="min-h-screen bg-[#f7f8fb]" aria-busy="true" />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong.';
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold text-[#16181f]">{message}</h1>
      <a href="/" className="text-[#ff5000] font-semibold underline">
        Go to the Game On Fitness homepage
      </a>
    </main>
  );
}
