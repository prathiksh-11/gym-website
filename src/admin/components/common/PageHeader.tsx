import { Breadcrumb } from 'antd';
import { memo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { StatTiles, type StatItem } from './StatTiles';

interface Crumb {
  title: string;
  path?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Extra line under the subtitle. */
  note?: ReactNode;
  /** Buttons shown on the right. */
  extra?: ReactNode;
  stats?: StatItem[];
  statsLoading?: boolean;
}

/** The top card of every admin page: heading, buttons and the page's counts. */
export const PageHeader = memo(
  ({ title, subtitle, breadcrumbs, note, extra, stats, statsLoading }: PageHeaderProps) => (
    <header className="page-top">
      <div className="page-top__main">
        <div className="page-top__text">
          {breadcrumbs?.length ? (
            <Breadcrumb
              items={breadcrumbs.map((c) => ({
                title: c.path ? <Link to={c.path}>{c.title}</Link> : c.title,
              }))}
              style={{ marginBottom: 4 }}
            />
          ) : null}
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
          {note ? <div className="page-top__note">{note}</div> : null}
        </div>
        {extra ? <div className="page-top__actions">{extra}</div> : null}
      </div>
      {stats?.length ? (
        <StatTiles items={stats} label={`${title} counts`} loading={statsLoading} />
      ) : null}
    </header>
  ),
);

PageHeader.displayName = 'PageHeader';
