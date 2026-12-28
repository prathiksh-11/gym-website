import type { MetaFunction } from 'react-router';
import MembershipTerms from '../components/MembershipTerms';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Membership Terms & Conditions | Game On Fitness',
    description:
      'Membership Terms & Conditions for Game On Fitness, including the 1-month membership pause policy, plan validity, payments, and club etiquette.',
    path: '/membership-terms',
  });

export default function Route() {
  return <MembershipTerms />;
}

