import type { MetaFunction } from 'react-router';
import DownloadPage from '../components/DownloadPage';
import { seo } from '../seo/meta';

export const meta: MetaFunction = () =>
  seo({
    title: 'Game On Fitness App | Download for Android and iPhone',
    description:
      'Track check-ins, sessions and progress, get branch updates and join community challenges with the Game On Fitness app for Android and iOS.',
    path: '/download',
  });

export default function Route() {
  return <DownloadPage />;
}
