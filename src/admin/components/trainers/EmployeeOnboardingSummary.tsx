import { Alert, Button, Empty, Tag } from 'antd';
import dayjs from 'dayjs';
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  Landmark,
  LogOut,
  ShieldCheck,
  User,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  PencilIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  EMPLOYEE_DOCUMENT_TYPES,
  EMPLOYMENT_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  PAYMENT_MODE_OPTIONS,
  PF_WAGE_BASIS_OPTIONS,
  TAX_REGIME_OPTIONS,
} from '@/constants';
import type { Branch, EmployeeAddress, Trainer } from '@/types';
import {
  SHIFT_DAY_OPTIONS,
  calculateDayShiftMinutes,
  formatMinutesDuration,
  shiftSlotDurationMinutes,
} from '@/utils/payroll';
import { formatCurrency, formatDate } from '@/utils/format';
import { OfferLetterModal } from './OfferLetterModal';

interface EmployeeOnboardingSummaryProps {
  trainer: Trainer;
  branchNameById: Record<string, string>;
  branchById?: Record<string, Branch>;
  canViewSalary: boolean;
  onEdit?: (trainer: Trainer) => void;
}

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

const optionLabel = <T extends string>(
  options: ReadonlyArray<{ value: T; label: string }>,
  value?: string | null,
): string => {
  if (!value) return '—';
  return options.find((o) => o.value === value)?.label ?? value.replace(/_/g, ' ');
};

const formatAddress = (addr?: EmployeeAddress | null): string => {
  if (!addr) return '—';
  const parts = [
    addr.addressLine?.trim(),
    addr.city?.trim(),
    addr.state?.trim(),
  ].filter(Boolean);
  const base = parts.join(', ');
  const pin = addr.pinCode?.trim();
  if (!base && !pin) return '—';
  if (base && pin) return `${base} - ${pin}`;
  return base || pin || '—';
};

const formatShiftTime = (time?: string): string => {
  if (!time) return '';
  const parsed = dayjs(time, 'HH:mm', true);
  if (parsed.isValid()) return parsed.format('hh:mm A');
  const fallback = dayjs(`2000-01-01 ${time}`);
  return fallback.isValid() ? fallback.format('hh:mm A') : time;
};

const maskAccountNumber = (accountNumber?: string): string => {
  if (!accountNumber) return '—';
  const clean = accountNumber.trim();
  if (clean.length <= 4) return clean;
  return `•••• •••• ${clean.slice(-4)}`;
};

const yesNoTag = (value?: boolean) => (
  <Tag
    color={value ? 'success' : 'default'}
    style={{ borderRadius: 6, fontWeight: 600, marginInlineEnd: 0 }}
  >
    {value ? 'Yes' : 'No'}
  </Tag>
);

const Field = ({
  label,
  value,
  span2 = false,
}: {
  label: string;
  value: ReactNode;
  span2?: boolean;
}) => (
  <div className={`emp-onboard__field ${span2 ? 'emp-onboard__field--span2' : ''}`}>
    <span className="emp-onboard__label">{label}</span>
    <div className="emp-onboard__value">{value ?? '—'}</div>
  </div>
);

const SectionCard = ({
  icon,
  title,
  badge,
  children,
}: {
  icon: ReactNode;
  title: string;
  badge?: ReactNode;
  children: ReactNode;
}) => (
  <div className="emp-detail__card emp-onboard__card">
    <div className="emp-detail__card-title">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="emp-onboard__section-icon">{icon}</span>
        <span>{title}</span>
      </div>
      {badge}
    </div>
    {children}
  </div>
);

export const EmployeeOnboardingSummary = ({
  trainer,
  branchNameById,
  branchById,
  canViewSalary,
  onEdit,
}: EmployeeOnboardingSummaryProps) => {
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);

  const ob = trainer.onboarding;
  const missingFields = trainer.missingPayrollFields ?? [];
  const primaryBranchLabel = trainer.primaryBranchId
    ? shortBranch(branchNameById[trainer.primaryBranchId] || trainer.branchName || '')
    : trainer.branchName
      ? shortBranch(trainer.branchName)
      : 'Unassigned';

  const assignedBranchesLabel =
    (trainer.branchNames.length ? trainer.branchNames : [trainer.branchName])
      .filter(Boolean)
      .map(shortBranch)
      .join(', ') || 'Unassigned';

  const employmentStatus = trainer.employmentStatus || ob?.employmentStatus || trainer.status;
  const hasBankInfo = Boolean(
    ob?.bank &&
      (ob.bank.accountHolderName ||
        ob.bank.accountNumber ||
        ob.bank.ifsc ||
        ob.bank.bankName ||
        ob.bank.upiId ||
        ob.bank.paymentMode),
  );
  const hasStatutoryInfo = Boolean(
    ob?.statutory &&
      (ob.statutory.pan ||
        ob.statutory.aadhaarMasked ||
        ob.statutory.pfApplicable ||
        ob.statutory.esiApplicable ||
        ob.statutory.ptApplicable ||
        ob.statutory.taxRegime),
  );
  const hasSalaryInfo = Boolean(
    canViewSalary &&
      ((ob?.salary &&
        (ob.salary.grossAmount != null ||
          ob.salary.monthlyGross != null ||
          ob.salary.monthlyCtc != null)) ||
        ob?.trainerCommission?.ptCommissionPercentage != null),
  );
  const documents = ob?.documents ?? [];
  const exitInfo = ob?.exit;

  return (
    <div className="emp-onboard">
      {canViewSalary && (
        <div className="emp-onboard__offer-bar">
          <div className="emp-onboard__offer-bar-text">
            <span className="emp-onboard__section-icon">
              <FileTextIcon className="admin-icon" />
            </span>
            <div>
              <strong>Offer Letter</strong>
              <span>
                Generate a printable A4 employment offer letter from this onboarding profile.
              </span>
            </div>
          </div>
          <Button
            type="primary"
            icon={<FileTextIcon className="admin-icon" />}
            onClick={() => setOfferModalOpen(true)}
          >
            Generate Offer Letter
          </Button>
        </div>
      )}

      {/* Payroll / Onboarding Completeness Callout */}
      {trainer.payrollReady === true && (
        <div className="emp-onboard__status-banner emp-onboard__status-banner--ready">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={16} />
            <span>Onboarding complete — all mandatory payroll details are verified.</span>
          </div>
          {onEdit && (
            <Button size="small" icon={<PencilIcon className="admin-icon" />} onClick={() => onEdit(trainer)}>
              Edit
            </Button>
          )}
        </div>
      )}

      {trainer.payrollReady === false && (
        <Alert
          type="warning"
          showIcon
          style={{ borderRadius: 14 }}
          message={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600 }}>
                Onboarding incomplete{missingFields.length ? ` (${missingFields.length} missing)` : ''}
              </span>
              {onEdit && (
                <Button size="small" type="primary" icon={<PencilIcon className="admin-icon" />} onClick={() => onEdit(trainer)}>
                  Complete Onboarding
                </Button>
              )}
            </div>
          }
          description={
            missingFields.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {missingFields.map((field) => (
                  <Tag key={field} color="gold" style={{ borderRadius: 6, marginInlineEnd: 0 }}>
                    {field}
                  </Tag>
                ))}
              </div>
            ) : (
              'Some required onboarding details are not filled yet.'
            )
          }
        />
      )}

      {!ob && (
        <div className="emp-detail__card" style={{ alignItems: 'flex-start' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Detailed onboarding profile has not been added yet."
            style={{ margin: '0.25rem auto' }}
          >
            {onEdit && (
              <Button type="primary" icon={<PencilIcon className="admin-icon" />} onClick={() => onEdit(trainer)}>
                Add Onboarding Details
              </Button>
            )}
          </Empty>
        </div>
      )}

      <div className="emp-onboard__sections">
        {/* 1. Personal & Emergency Contact */}
        <SectionCard icon={<User size={16} />} title="Personal & Contact Details">
        <div className="emp-onboard__grid">
          <Field label="Full Name" value={trainer.name} />
          <Field
            label="Mobile"
            value={
              trainer.phone ? (
                <a href={`tel:${trainer.phone}`} className="emp-phone">
                  {trainer.phone}
                </a>
              ) : (
                '—'
              )
            }
          />
          <Field label="Email" value={trainer.email || '—'} />
          <Field label="Gender" value={trainer.gender || '—'} />
          <Field label="Date of Birth" value={formatDate(ob?.dateOfBirth)} />
          <Field
            label="Blood Group"
            value={
              ob?.bloodGroup ? (
                <Tag color="red" style={{ borderRadius: 6, fontWeight: 600, marginInlineEnd: 0 }}>
                  {ob.bloodGroup}
                </Tag>
              ) : (
                '—'
              )
            }
          />
          <Field label="Current Address" value={formatAddress(ob?.currentAddress)} span2 />
          <Field
            label="Permanent Address"
            value={
              ob?.permanentSameAsCurrent ? (
                <span>
                  {formatAddress(ob?.currentAddress)}{' '}
                  <Tag style={{ borderRadius: 6, marginLeft: 4 }}>Same as current</Tag>
                </span>
              ) : (
                formatAddress(ob?.permanentAddress)
              )
            }
            span2
          />
          {(ob?.emergencyContact?.name ||
            ob?.emergencyContact?.mobile ||
            ob?.emergencyContact?.relationship) && (
            <Field
              label="Emergency Contact"
              span2
              value={
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  <span>{ob.emergencyContact?.name || '—'}</span>
                  {ob.emergencyContact?.relationship && (
                    <Tag style={{ borderRadius: 6, marginInlineEnd: 0 }}>
                      {ob.emergencyContact.relationship}
                    </Tag>
                  )}
                  {ob.emergencyContact?.mobile && (
                    <a href={`tel:${ob.emergencyContact.mobile}`} className="emp-phone">
                      {ob.emergencyContact.mobile}
                    </a>
                  )}
                </div>
              }
            />
          )}
        </div>
      </SectionCard>

      {/* 2. Employment & Shift Schedule */}
      <SectionCard icon={<Briefcase size={16} />} title="Employment & Shift Schedule">
        <div className="emp-onboard__grid">
          <Field label="Employee Code" value={trainer.employeeCode || `ID #${trainer.id}`} />
          <Field label="Designation" value={ob?.designation || trainer.description || '—'} />
          <Field
            label="Employment Type"
            value={optionLabel(EMPLOYMENT_TYPE_OPTIONS, ob?.employmentType)}
          />
          <Field
            label="Employment Status"
            value={
              <Tag
                color={
                  employmentStatus === 'active'
                    ? 'success'
                    : employmentStatus === 'on_notice'
                      ? 'warning'
                      : 'error'
                }
                style={{ borderRadius: 6, fontWeight: 600, marginInlineEnd: 0 }}
              >
                {optionLabel(EMPLOYMENT_STATUS_OPTIONS, employmentStatus)}
              </Tag>
            }
          />
          <Field label="Date of Joining" value={formatDate(ob?.dateOfJoining)} />
          <Field label="Probation End Date" value={formatDate(ob?.probationEndDate)} />
          <Field label="Primary Branch" value={primaryBranchLabel} />
          <Field label="Assigned Branches" value={assignedBranchesLabel} />

          <Field
            label="Shift Timings"
            span2
            value={
              ob?.shiftSchedule && ob.shiftSchedule.days?.length > 0 ? (
                (() => {
                  const activeDays = ob.shiftSchedule.days.filter((d) => d.slots?.length > 0);
                  if (activeDays.length === 0) return '—';

                  const activeDayMap = new Map(activeDays.map((d) => [d.day, d]));
                  const signatures = new Set(
                    activeDays.map((d) =>
                      JSON.stringify(d.slots.map((s) => `${s.start}-${s.end}`)),
                    ),
                  );
                  const isUniform = signatures.size === 1;
                  const uniformSlots = isUniform ? activeDays[0].slots : [];
                  const uniformMinutes = isUniform ? calculateDayShiftMinutes(uniformSlots) : 0;
                  const workingCount = activeDays.length;
                  const offCount = Math.max(0, 7 - workingCount);

                  return (
                    <div className="emp-shift-view">
                      <div className="emp-shift-view__meta">
                        <span className="emp-shift-view__eff">
                          <CalendarDays size={13} />
                          <span>
                            Effective <strong>{formatDate(ob.shiftSchedule.effectiveFrom)}</strong>
                          </span>
                        </span>
                        <span className="emp-shift-view__summary">
                          {workingCount} working {workingCount === 1 ? 'day' : 'days'}
                          {isUniform && uniformMinutes > 0
                            ? ` · ${formatMinutesDuration(uniformMinutes)}/day`
                            : offCount > 0
                              ? ` · ${offCount} off`
                              : ''}
                        </span>
                      </div>

                      {ob.shiftSchedule.remarks && (
                        <div className="emp-shift-view__remarks">{ob.shiftSchedule.remarks}</div>
                      )}

                      {isUniform ? (
                        <>
                          <div className="emp-shift-view__week" aria-label="Weekly schedule">
                            {SHIFT_DAY_OPTIONS.map((opt) => {
                              const isWorking = activeDayMap.has(opt.day);
                              return (
                                <span
                                  key={opt.day}
                                  className={`emp-shift-view__day ${isWorking ? 'emp-shift-view__day--on' : 'emp-shift-view__day--off'}`}
                                  title={isWorking ? `${opt.label} (Working)` : `${opt.label} (Week Off)`}
                                >
                                  {opt.short}
                                  {!isWorking && <small>Off</small>}
                                </span>
                              );
                            })}
                          </div>

                          <div className="emp-shift-view__slots">
                            {uniformSlots.map((slot, idx) => {
                              const mins = shiftSlotDurationMinutes(slot.start, slot.end);
                              return (
                                <div
                                  key={`${slot.start}-${slot.end}-${idx}`}
                                  className="emp-shift-view__slot"
                                >
                                  <Clock size={14} className="emp-shift-view__slot-icon" />
                                  {uniformSlots.length > 1 && (
                                    <span className="emp-shift-view__slot-idx">
                                      Slot {idx + 1}
                                    </span>
                                  )}
                                  <span className="emp-shift-view__slot-time">
                                    {formatShiftTime(slot.start)} – {formatShiftTime(slot.end)}
                                  </span>
                                  {mins > 0 && (
                                    <span className="emp-shift-view__slot-dur">
                                      {formatMinutesDuration(mins)}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        <div className="emp-shift-view__rows">
                          {SHIFT_DAY_OPTIONS.map((opt) => {
                            const found = activeDayMap.get(opt.day);
                            const dayMins = found ? calculateDayShiftMinutes(found.slots) : 0;
                            return (
                              <div key={opt.day} className="emp-shift-view__row">
                                <span
                                  className={`emp-shift-view__day emp-shift-view__day--row ${found ? 'emp-shift-view__day--on' : 'emp-shift-view__day--off'}`}
                                >
                                  {opt.short}
                                </span>
                                {found ? (
                                  <div className="emp-shift-view__row-slots">
                                    {found.slots.map((slot, idx) => (
                                      <span
                                        key={`${opt.day}-${slot.start}-${slot.end}-${idx}`}
                                        className="emp-shift-view__slot emp-shift-view__slot--compact"
                                      >
                                        <Clock size={12} className="emp-shift-view__slot-icon" />
                                        <span className="emp-shift-view__slot-time">
                                          {formatShiftTime(slot.start)} – {formatShiftTime(slot.end)}
                                        </span>
                                      </span>
                                    ))}
                                    {dayMins > 0 && (
                                      <span className="emp-shift-view__slot-dur">
                                        {formatMinutesDuration(dayMins)}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="emp-shift-view__off-label">Week Off</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : ob?.customShifts && ob.customShifts.length > 0 ? (
                <div className="emp-shift-view__slots">
                  {ob.customShifts.map((shift, idx) => {
                    const mins = shiftSlotDurationMinutes(shift.startTime, shift.endTime);
                    return (
                      <div
                        key={`${shift.startTime}-${shift.endTime}-${idx}`}
                        className="emp-shift-view__slot"
                      >
                        <Clock size={14} className="emp-shift-view__slot-icon" />
                        <span className="emp-shift-view__slot-time">
                          {formatShiftTime(shift.startTime)} – {formatShiftTime(shift.endTime)}
                        </span>
                        {mins > 0 && (
                          <span className="emp-shift-view__slot-dur">
                            {formatMinutesDuration(mins)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                '—'
              )
            }
          />
          {ob && (
            <>
              <Field label="Overtime Eligible" value={yesNoTag(ob.overtimeEligible)} />
              {ob.overtimeEligible !== false && (
                <Field
                  label="Overtime Hourly Rate"
                  value={
                    ob.overtimeHourlyRate != null
                      ? `₹${Number(ob.overtimeHourlyRate).toLocaleString('en-IN')}/hr`
                      : 'Studio default'
                  }
                />
              )}
              <Field label="Late Deduction Applies" value={yesNoTag(ob.lateDeductionApplies)} />
            </>
          )}
        </div>
      </SectionCard>

      {/* 3. Salary & CTC (Admin / Super Admin only) */}
      {hasSalaryInfo && (
        <SectionCard
          icon={<IndianRupee size={16} />}
          title="Salary & Compensation"
          badge={
            ob?.salary?.effectiveFrom ? (
              <Tag style={{ borderRadius: 6, fontWeight: 600 }}>
                Effective {formatDate(ob.salary.effectiveFrom)}
              </Tag>
            ) : undefined
          }
        >
          {ob?.salary && (
            <div className="emp-onboard__highlight-strip">
              <div>
                <span>Monthly Gross</span>
                <strong>{formatCurrency(ob.salary.monthlyGross ?? ob.salary.grossAmount)}</strong>
              </div>
              <div>
                <span>Monthly CTC</span>
                <strong>{formatCurrency(ob.salary.monthlyCtc)}</strong>
              </div>
              <div>
                <span>Annual CTC</span>
                <strong>{formatCurrency(ob.salary.annualCtc)}</strong>
              </div>
            </div>
          )}

          <div className="emp-onboard__grid">
            {ob?.salary && (
              <>
                <Field label="Basic" value={formatCurrency(ob.salary.componentSplit?.basic)} />
                <Field label="HRA" value={formatCurrency(ob.salary.componentSplit?.hra)} />
                <Field label="Conveyance" value={formatCurrency(ob.salary.componentSplit?.conveyance)} />
                <Field
                  label="Special Allowance"
                  value={formatCurrency(ob.salary.componentSplit?.specialAllowance)}
                />
                {ob.salary.employerPf != null && (
                  <Field label="Employer PF" value={formatCurrency(ob.salary.employerPf)} />
                )}
                {ob.salary.employerEsi != null && (
                  <Field label="Employer ESI" value={formatCurrency(ob.salary.employerEsi)} />
                )}
                {ob.salary.perDayRate != null && (
                  <Field label="Per Day Rate" value={formatCurrency(ob.salary.perDayRate)} />
                )}
                {ob.salary.perHourRate != null && (
                  <Field label="Per Hour Rate" value={formatCurrency(ob.salary.perHourRate)} />
                )}
                {ob.salary.revisionReason && (
                  <Field label="Revision Reason" value={ob.salary.revisionReason} span2 />
                )}
              </>
            )}
            {ob?.trainerCommission?.ptCommissionPercentage != null && (
              <Field
                label="PT Commission (%)"
                value={`${ob.trainerCommission.ptCommissionPercentage}%`}
              />
            )}
          </div>
        </SectionCard>
      )}

      {/* 4. Bank & Payment Details */}
      {hasBankInfo && ob?.bank && (
        <SectionCard icon={<Landmark size={16} />} title="Bank & Payout Details">
          <div className="emp-onboard__grid">
            <Field
              label="Payment Mode"
              value={optionLabel(PAYMENT_MODE_OPTIONS, ob.bank.paymentMode)}
            />
            <Field label="Account Holder" value={ob.bank.accountHolderName || '—'} />
            <Field label="Bank Name" value={ob.bank.bankName || '—'} />
            <Field label="Bank Branch" value={ob.bank.bankBranch || '—'} />
            <Field
              label="Account Number"
              value={
                ob.bank.accountNumber ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {showAccountNumber
                        ? ob.bank.accountNumber
                        : maskAccountNumber(ob.bank.accountNumber)}
                    </span>
                    <Button
                      type="text"
                      size="small"
                      aria-label={showAccountNumber ? 'Hide account number' : 'Show account number'}
                      icon={showAccountNumber ? <EyeOffIcon className="admin-icon" /> : <EyeIcon className="admin-icon" />}
                      onClick={() => setShowAccountNumber((prev) => !prev)}
                    />
                  </span>
                ) : (
                  '—'
                )
              }
            />
            <Field label="IFSC Code" value={ob.bank.ifsc || '—'} />
            {ob.bank.upiId && <Field label="UPI ID" value={ob.bank.upiId} span2 />}
          </div>
        </SectionCard>
      )}

      {/* 6. Statutory & Tax */}
      {hasStatutoryInfo && ob?.statutory && (
        <SectionCard icon={<ShieldCheck size={16} />} title="Statutory & Tax Compliance">
          <div className="emp-onboard__grid">
            <Field label="PAN Number" value={ob.statutory.pan || '—'} />
            <Field label="Aadhaar Number" value={ob.statutory.aadhaarMasked || '—'} />
            <Field
              label="Tax Regime"
              value={optionLabel(TAX_REGIME_OPTIONS, ob.statutory.taxRegime)}
            />
            <Field
              label="Professional Tax"
              value={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {yesNoTag(ob.statutory.ptApplicable)}
                  {ob.statutory.ptState && (
                    <span style={{ fontSize: '0.78rem', color: '#6f7685' }}>
                      ({ob.statutory.ptState})
                    </span>
                  )}
                </span>
              }
            />
            <Field label="PF Applicable" value={yesNoTag(ob.statutory.pfApplicable)} />
            {ob.statutory.pfApplicable && (
              <>
                <Field
                  label={ob.statutory.newToPf ? 'Previous UAN' : 'UAN'}
                  value={ob.statutory.uan || ob.statutory.previousUan || (ob.statutory.newToPf ? 'New to PF' : '—')}
                />
                <Field
                  label="PF Wage Basis"
                  value={optionLabel(PF_WAGE_BASIS_OPTIONS, ob.statutory.pfWageBasis)}
                />
                <Field label="PF Joining Date" value={formatDate(ob.statutory.pfJoiningDate)} />
                {ob.statutory.pfAccountNumber && (
                  <Field label="PF Account Number" value={ob.statutory.pfAccountNumber} />
                )}
              </>
            )}
            <Field label="ESI Applicable" value={yesNoTag(ob.statutory.esiApplicable)} />
            {ob.statutory.esiApplicable && (
              <>
                <Field label="ESI IP Number" value={ob.statutory.esiIpNumber || '—'} />
                <Field label="ESI Joining Date" value={formatDate(ob.statutory.esiJoiningDate)} />
              </>
            )}
          </div>
        </SectionCard>
      )}

      {/* 7. Documents */}
      {ob && (
        <SectionCard
          icon={<FileTextIcon className="admin-icon" />}
          title="KYC & Onboarding Documents"
          badge={
            <Tag style={{ borderRadius: 8, fontWeight: 600 }}>
              {documents.length} {documents.length === 1 ? 'File' : 'Files'}
            </Tag>
          }
        >
          {documents.length > 0 ? (
            <div className="emp-onboard__docs">
              {documents.map((doc) => {
                const docLabel =
                  EMPLOYEE_DOCUMENT_TYPES.find((d) => d.key === doc.docType)?.label ??
                  doc.docType.replace(/_/g, ' ');
                return (
                  <div key={doc.docType} className="emp-onboard__doc-item">
                    <div style={{ minWidth: 0 }}>
                      <strong className="emp-onboard__doc-title">{docLabel}</strong>
                      <div className="emp-onboard__doc-meta">
                        {doc.documentNumber && <span>No: {doc.documentNumber}</span>}
                        {doc.expiryDate && <span>Exp: {formatDate(doc.expiryDate)}</span>}
                        {doc.fileName && <span className="emp-onboard__doc-file">{doc.fileName}</span>}
                      </div>
                    </div>
                    {doc.fileUrl ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="emp-onboard__doc-link"
                      >
                        <span>View</span>
                        <ExternalLink size={13} />
                      </a>
                    ) : (
                      <Tag style={{ borderRadius: 6, marginInlineEnd: 0 }}>Recorded</Tag>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="emp-onboard__muted">No documents uploaded yet.</p>
          )}
        </SectionCard>
      )}

      {/* 8. Exit & Clearance Details (only when present) */}
      {exitInfo && (
        <SectionCard icon={<LogOut size={16} />} title="Exit & Handover Details">
          <div className="emp-onboard__grid">
            <Field label="Notice Date" value={formatDate(exitInfo.noticeDate)} />
            <Field label="Last Working Date" value={formatDate(exitInfo.lastWorkingDate)} />
            <Field label="Exit Reason" value={exitInfo.exitReason || '—'} />
            <Field
              label="Clearance Checklist"
              value={
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <Tag color={exitInfo.clearanceAssetsReturned ? 'success' : 'default'} style={{ borderRadius: 6, marginInlineEnd: 0 }}>
                    Assets {exitInfo.clearanceAssetsReturned ? '✓' : '—'}
                  </Tag>
                  <Tag color={exitInfo.clearanceBiometricRevoked ? 'success' : 'default'} style={{ borderRadius: 6, marginInlineEnd: 0 }}>
                    Access {exitInfo.clearanceBiometricRevoked ? '✓' : '—'}
                  </Tag>
                  <Tag color={exitInfo.clearanceFnfSettled ? 'success' : 'default'} style={{ borderRadius: 6, marginInlineEnd: 0 }}>
                    F&F {exitInfo.clearanceFnfSettled ? '✓' : '—'}
                  </Tag>
                </div>
              }
            />
            {exitInfo.remarks && <Field label="Remarks" value={exitInfo.remarks} span2 />}
          </div>
        </SectionCard>
      )}
      </div>

      {canViewSalary && (
        <OfferLetterModal
          open={offerModalOpen}
          trainer={trainer}
          branchNameById={branchNameById}
          branchById={branchById}
          onClose={() => setOfferModalOpen(false)}
          onEditOnboarding={onEdit}
        />
      )}
    </div>
  );
};

