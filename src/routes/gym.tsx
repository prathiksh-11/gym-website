import { useParams, type MetaFunction } from 'react-router';
import BranchDetail from '../components/BranchDetail';
import Footer from '../components/Footer';
import NotFound from '../components/NotFound';
import {
  branchMeta,
  branchPath,
  getBranch,
  isBranchSlug,
  tierLabel,
} from '../data/branches';
import { seo } from '../seo/meta';

export const meta: MetaFunction = ({ params }) => {
  const slug = params.slug;
  const branch = getBranch(slug);
  if (!branch || !isBranchSlug(slug)) {
    return seo({
      title: 'Gym not found | Game On Fitness',
      description: 'This Game On Fitness branch page does not exist.',
      path: '/gyms',
      noindex: true,
    });
  }
  const { shortName, locality, cardImage } = branchMeta[slug];
  const weekday = branch.hours.find((h) => h.day === 'Monday')?.time;
  const sunday = branch.hours.find((h) => h.day === 'Sunday')?.time;
  const is24x7 = weekday === 'Open 24 Hours' && sunday === 'Open 24 Hours';
  const month = branch.pricing?.find((p) => p.duration === '1 Month')?.price;
  const year = branch.pricing?.find((p) => p.duration === '12 Months')?.price;
  const classes = branch.programs.find((p) => p.category === 'Group Classes')?.items.slice(0, 4);

  const parts = [
    `${tierLabel(branch)} gym in ${locality}, Bengaluru.`,
    is24x7
      ? 'Open 24/7.'
      : weekday && `Open ${weekday} Mon–Sat${sunday ? `, ${sunday} Sun` : ''}.`,
    month
      ? `Membership ${month}/month${year ? `, ${year} for 12 months` : ''}.`
      : year && `Annual membership ${year}.`,
    classes?.length && `Classes include ${classes.join(', ')}.`,
    `Call ${branch.phone}.`,
  ].filter(Boolean);

  return seo({
    title: `Game On Fitness ${shortName} | Gym Fees & Timings, Bengaluru`,
    description: parts.join(' '),
    path: branchPath(slug),
    image: cardImage,
  });
};

export default function Gym() {
  const { slug } = useParams();
  if (!isBranchSlug(slug)) return <NotFound />;
  return (
    <>
      <BranchDetail branchId={slug} />
      <Footer />
    </>
  );
}
