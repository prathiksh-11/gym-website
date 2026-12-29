/**
 * URL prefixes served by the staff admin dashboard.
 * Shared by the router (to mount the admin app), robots.txt and the Nginx config.
 */
export const ADMIN_PREFIXES = [
  '/login',
  '/dashboard',
  '/my-activity',
  '/dashbaord',
  '/customers',
  '/trainers',
  '/leads',
  '/expenses',
  '/tickets',
  '/device-requests',
  '/attendance',
  '/overtime',
  '/leave-requests',
  '/branches',
  '/subscriptions',
  '/sessions',
  '/group-classes',
  '/events',
  '/reports',
  '/transactions',
  '/coupons',
  '/offers',
  '/monthly-gift',
  '/notifications',
  '/settings',
  '/profile',
  '/unauthorized',
] as const;

export const isAdminPath = (pathname: string) =>
  ADMIN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
