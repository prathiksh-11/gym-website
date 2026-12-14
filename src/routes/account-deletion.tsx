import type { MetaFunction } from 'react-router';
import AccountDeletionPolicy from '../components/AccountDeletionPolicy';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Delete Your Game On Fitness Account | Account Deletion Policy',
    description:
      'How to request deletion of your Game On Fitness app account and what data is removed or retained.',
    path: '/account-deletion',
  });

export default function Route() {
  return <AccountDeletionPolicy />;
}
