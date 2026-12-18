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

const TIER_META: Record<
  RequirementTier,
  { text: string; className: string }
> = {
  required: { text: 'Required', className: 'emp-tier emp-tier--required' },
  before_payroll: { text: 'Before payroll', className: 'emp-tier emp-tier--payroll' },
  optional: { text: 'Optional', className: 'emp-tier emp-tier--optional' },
  auto: { text: 'Auto', className: 'emp-tier emp-tier--auto' },
};

export const FieldLabel = ({ label, tier, hint }: FieldLabelProps) => {
  const meta = tier ? TIER_META[tier] : null;
  return (
    <span className="emp-field-label">
      <span>{label}</span>
      {meta && <span className={meta.className}>{meta.text}</span>}
      {hint}
    </span>
  );
};
