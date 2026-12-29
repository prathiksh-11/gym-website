import { memo, type CSSProperties, type ReactNode } from 'react';

export type StatTone = 'neutral' | 'orange' | 'green' | 'red' | 'blue';

export interface StatItem {
  label: string;
  /** Numbers are grouped the Indian way (1,23,456). Empty values show a dash. */
  value: ReactNode;
  tone?: StatTone;
  /** Small text after the number, e.g. "3 orders". */
  hint?: ReactNode;
  /** Makes the tile a button, for counts that also filter the list. */
  onClick?: () => void;
  active?: boolean;
}

interface StatTilesProps {
  items: StatItem[];
  label: string;
  loading?: boolean;
}

const formatValue = (value: ReactNode) => {
  if (value === null || value === undefined || value === '') return '—';
  return typeof value === 'number' ? value.toLocaleString('en-IN') : value;
};

/** One row of equal-width counts. Wraps to fewer per row as space runs out. */
export const StatTiles = memo(({ items, label, loading }: StatTilesProps) => (
  <section className="stat-tiles" aria-label={label} aria-busy={loading || undefined}>
    <div className="stat-tiles__row" data-count={items.length}>
      {items.map((item) => {
        const value = formatValue(item.value);
        const chars = typeof value === 'string' ? value.length : 1;
        const content = (
          <>
            <span className="stat-tile__label">
              <i className={`stat-tile__dot stat-tile__dot--${item.tone ?? 'neutral'}`} />
              {item.label}
            </span>
            {loading ? (
              <span className="stat-tile__loading" />
            ) : (
              <span className="stat-tile__figure">
                <strong
                  className={item.value === 0 ? 'is-zero' : undefined}
                  style={{ '--chars': chars } as CSSProperties}
                >
                  {value}
                </strong>
                {item.hint ? <small>{item.hint}</small> : null}
              </span>
            )}
          </>
        );

        return item.onClick ? (
          <button
            key={item.label}
            type="button"
            className={`stat-tile stat-tile--button${item.active ? ' is-active' : ''}`}
            aria-pressed={Boolean(item.active)}
            onClick={item.onClick}
          >
            {content}
          </button>
        ) : (
          <div key={item.label} className="stat-tile">
            {content}
          </div>
        );
      })}
    </div>
  </section>
));

StatTiles.displayName = 'StatTiles';
