import type { MetaFunction } from 'react-router';
import CareersPage from '../components/CareersPage';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Careers at Game On Fitness | Gym Trainer & Front Desk Jobs in Bengaluru',
    description:
      'Join Game On Fitness in Bengaluru as a personal trainer, general trainer or front-desk team member. See open roles and how to apply.',
    path: '/careers',
  });

export default function Route() {
  return <CareersPage />;
}
