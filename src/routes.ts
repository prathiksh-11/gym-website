import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('about', 'routes/about.tsx'),
  route('gyms', 'routes/gyms.tsx'),
  route('gyms/:slug', 'routes/gym.tsx'),
  route('locations', 'routes/locations.tsx'),
  route('careers', 'routes/careers.tsx'),
  route('contact', 'routes/contact.tsx'),
  route('download', 'routes/download.tsx'),
  route('success', 'routes/success.tsx'),
  route('privacy', 'routes/privacy.tsx'),
  route('membership-terms', 'routes/membership-terms.tsx'),
  route('account-deletion', 'routes/account-deletion.tsx'),
  route('delete-account', 'routes/delete-account.tsx'),
  // Admin dashboard paths and unknown URLs (404).
  route('*', 'routes/catchall.tsx'),
] satisfies RouteConfig;
