import type { MetaFunction } from 'react-router';
import Contact from '../components/Contact';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Contact Game On Fitness | Book a Free Trial at a Bengaluru Gym',
    description:
      'Book a free trial or ask about memberships at any Game On Fitness gym in Bengaluru. WhatsApp +91 91489 74009. Open Mon–Sat 5 AM–11 PM, Sun 6 AM–10 PM.',
    path: '/contact',
  });

export default function Route() {
  return <Contact />;
}
