import type { MetaFunction } from 'react-router';
import About from '../components/About';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'About Game On Fitness | Bengaluru Gym Chain Since Our First Club in Arekere',
    description:
      'Game On Fitness began with its first club in Arekere and now runs Luxury, Premium and Standard gyms across Bengaluru, built around coaching, community and steady progress.',
    path: '/about',
  });

export default function Route() {
  return <About />;
}
