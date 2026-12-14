import { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation, type MetaFunction } from 'react-router';
import NotFound from '../components/NotFound';
import { isAdminPath } from '../admin/paths';
import { seo } from '../seo/meta';

// Loaded only on admin URLs, so public pages never download the dashboard code.
const AdminApp = lazy(() => import('../admin/AdminApp').then((m) => ({ default: m.AdminApp })));

export const meta: MetaFunction = ({ location }) =>
  isAdminPath(location.pathname)
    ? [{ title: 'Game On Fitness Admin' }, { name: 'robots', content: 'noindex, nofollow' }]
    : seo({
        title: 'Page not found | Game On Fitness',
        description: 'This page does not exist. Find a Game On Fitness gym in Bengaluru.',
        path: location.pathname,
        noindex: true,
      });

export default function CatchAll() {
  const { pathname } = useLocation();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (isAdminPath(pathname)) {
    if (!mounted) return null;
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#f7f8fb]" aria-busy="true" />}>
        <AdminApp />
      </Suspense>
    );
  }

  return <NotFound />;
}
