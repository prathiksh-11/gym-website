import type { MetaFunction } from 'react-router';
import CelebrationSuccessScreen from '../components/CelebrationSuccessScreen';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Welcome to Game On Fitness',
    description:
      'Your enquiry has been received. The Game On Fitness team will contact you shortly.',
    path: '/success',
    noindex: true,
  });

export default function Route() {
  return <CelebrationSuccessScreen />;
}
