import type { ReactNode } from 'react';

interface SettingsPanelProps {
  icon: ReactNode;
  title: string;
  hint: string;
  children: ReactNode;
}

/** One white card on the Settings page. */
export const SettingsPanel = ({ icon, title, hint, children }: SettingsPanelProps) => (
  <section className="set__panel">
    <header className="set__panel-head">
      <span className="set__panel-icon">{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{hint}</p>
      </div>
    </header>
    {children}
  </section>
);

interface SettingRowProps {
  title: string;
  hint: string;
  /** Dims the text when the setting has no effect right now. */
  muted?: boolean;
  children: ReactNode;
}

/** A setting: what it does on the left, its control on the right. */
export const SettingRow = ({ title, hint, muted, children }: SettingRowProps) => (
  <div className={muted ? 'set-row is-muted' : 'set-row'}>
    <div className="set-row__text">
      <strong>{title}</strong>
      <p>{hint}</p>
    </div>
    <div className="set-row__control">{children}</div>
  </div>
);
