import type { MetaFunction } from 'react-router';
import LocationsPage from '../components/LocationsPage';
import { BRANCH_SLUGS, branchMeta } from '../data/branches';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Game On Fitness Gyms in Bengaluru | All Locations, Addresses & Timings',
    description: `Find a Game On Fitness gym near you in Bengaluru: ${BRANCH_SLUGS.map(
      (slug) => branchMeta[slug].shortName,
    ).join(', ')}. Addresses, timings, prices and directions for every branch.`,
    path: '/gyms',
  });

export default function Gyms() {
  return <LocationsPage />;
}
