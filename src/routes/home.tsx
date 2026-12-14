import type { MetaFunction } from 'react-router';
import App from '../App';
import { BRANCH_SLUGS, branchData, branchMeta } from '../data/branches';
import { seo } from '../seo/meta';

const lowestMonthlyPrice = BRANCH_SLUGS.map((slug) => branchData[slug].pricing?.[0]?.price)
  .filter((p): p is string => !!p)
  .sort((a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, '')))[0];

export const meta: MetaFunction = () =>
  seo({
    title: 'Game On Fitness | Gyms in Bengaluru – BTM, Arekere, Akshayanagar & more',
    description: `Game On Fitness runs Luxury, Premium and Standard gyms across Bengaluru: ${BRANCH_SLUGS.map(
      (slug) => branchMeta[slug].shortName,
    ).join(', ')}. Open 5 AM–11 PM. Memberships from ${lowestMonthlyPrice}/month.`,
    path: '/',
  });

export default function Home() {
  return <App />;
}
