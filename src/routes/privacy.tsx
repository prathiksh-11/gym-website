import type { MetaFunction } from 'react-router';
import PrivacyPolicy from '../components/PrivacyPolicy';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Privacy Policy | Game On Fitness',
    description:
      'How Game On Fitness collects, uses and protects personal data across its website, gyms and mobile app.',
    path: '/privacy',
  });

export default function Route() {
  return <PrivacyPolicy />;
}
