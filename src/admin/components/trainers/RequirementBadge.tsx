import type { ReactNode } from 'react';

export type RequirementTier =
  | 'required'
  | 'before_payroll'
  | 'optional'
  | 'auto';

interface FieldLabelProps {
  label: string;
  tier?: RequirementTier;
  hint?: ReactNode;
}

export const FieldLabel = ({ label, tier, hint }: FieldLabelProps) => {
  const isRequired = tier === 'required';
  const isAuto = tier === 'auto';
  return (
    <span className="emp-field-label">
      <span>
        {label}
        {isRequired && (
          <span className="emp-required-star" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {isAuto && <span className="emp-tier emp-tier--auto">Auto</span>}
      {hint}
    </span>
  );
};
