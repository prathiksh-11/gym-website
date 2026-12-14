import { Link } from 'react-router';
import Navbar from './Navbar';
import Footer from './Footer';
import { BRANCH_SLUGS, branchMeta, branchPath } from '../data/branches';

/** Public 404 page. Nginx serves it with a real 404 status. */
export default function NotFound() {
  return (
    <div className="min-h-screen gym-surface flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 pt-32 pb-20">
        <div className="max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.35em] uppercase text-[#ff5000] mb-4">404</p>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-[#16181f] leading-tight mb-5">
            This page doesn&apos;t exist.
          </h1>
          <p className="text-[#6f7685] text-lg mb-8">
            Find a Game On Fitness gym in Bengaluru instead.
          </p>
          <ul className="flex flex-wrap justify-center gap-2 mb-10">
            {BRANCH_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  to={branchPath(slug)}
                  className="inline-block px-4 py-2 rounded-full border border-[rgba(22,24,31,0.1)] bg-white text-sm font-semibold text-[#16181f] hover:border-[#ff5000] hover:text-[#ff5000] transition-colors"
                >
                  {branchMeta[slug].shortName}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to="/"
            className="btn-premium-primary inline-flex items-center justify-center text-sm font-semibold px-8 py-4 rounded-full"
          >
            Go to the homepage
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
