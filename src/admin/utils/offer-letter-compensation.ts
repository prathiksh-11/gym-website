import dayjs from 'dayjs';
import {
  EMPLOYMENT_TYPE_OPTIONS,
  normalizeTrainerType,
  trainerTypeLabel,
} from '@/constants';
import type { Branch, Trainer, TrainerType } from '@/types';
import {
  SHIFT_DAY_OPTIONS,
  calculateDayShiftMinutes,
  calculateSalarySummary,
  formatMinutesDuration,
  inferStateFromBranch,
} from '@/utils/payroll';

export interface OfferValidationIssue {
  field: string;
  section: string;
  message: string;
}

export interface OfferValidationResult {
  isValid: boolean;
  errors: OfferValidationIssue[];
  warnings: OfferValidationIssue[];
}

export interface OfferCompensationInput {
  otherAllowances?: number;
  gratuityMonthly?: number;
  otherEmployerBenefits?: number;
  tdsMonthly?: number;
  otherDeductions?: number;
  professionalTaxOverride?: number | null;
}

export interface OfferCompensationBreakdown {
  hasSalaryData: boolean;
  // A. Monthly Earnings
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  otherAllowances: number;
  monthlyGross: number;
  annualGross: number;
  // B. Employer Contributions
  pfApplicable: boolean;
  pfWageBasisLabel: string;
  employerPf: number;
  esiApplicable: boolean;
  employerEsi: number;
  gratuityMonthly: number;
  otherEmployerBenefits: number;
  totalEmployerContributionsMonthly: number;
  totalEmployerContributionsAnnual: number;
  // C. Total Compensation
  monthlyCtc: number;
  annualCtc: number;
  // D. Employee Deductions
  employeePf: number;
  employeeEsi: number;
  ptApplicable: boolean;
  ptState: string;
  professionalTax: number;
  professionalTaxNote: string;
  tdsMonthly: number;
  taxRegimeLabel: string;
  otherDeductions: number;
  totalDeductionsMonthly: number;
  totalDeductionsAnnual: number;
  // E. Estimated Take-Home
  estimatedTakeHomeMonthly: number;
  estimatedTakeHomeAnnual: number;
  // Integrity flags
  earningsSumMismatch: boolean;
  storedCtcDiffers: boolean;
  esiAboveThreshold: boolean;
}

export interface ResolvedShiftDetails {
  hasSchedule: boolean;
  workingDays: string;
  shiftTimings: string;
  dailyWorkingHours: string;
  dailyMinutes: number;
  weeklyOff: string;
}

const DESIGNATION_TYPO_MAP: Array<[RegExp, string]> = [
  [/^(pt[\s_-]*triner|pt[\s_-]*trainer|personal[\s_-]*triner|personal[\s_-]*trainer|pt)$/i, 'Personal Trainer'],
  [/^(genaral|genral|general)[\s_-]*tr(ai|i)?ner$/i, 'General Trainer'],
  [/^(membership[\s_-]*(corider|co-?ordinator)|sales[\s_-]*executive)$/i, 'Membership Coordinator'],
  [/^(recept|reception|receptionist)$/i, 'Receptionist'],
  [/^(branch[\s_-]*manager|center[\s_-]*manager)$/i, 'Branch Manager'],
];

const ROLE_RESPONSIBILITIES: Record<string, string[]> = {
  personal_trainer: [
    'Conduct comprehensive fitness assessments, body composition checks, and goal-setting consultations for members.',
    'Design, demonstrate, and monitor personalized workout programs tailored to individual member needs and safety.',
    'Track client progress, attendance, and training logs regularly in the gym management system.',
    'Maintain strict floor safety, equipment hygiene, and proper form supervision during all personal training sessions.',
    'Support member retention, package renewals, and overall client satisfaction at the assigned club.',
  ],
  general_trainer: [
    'Supervise the gym floor during assigned shift hours and assist members with safe exercise technique and equipment usage.',
    'Conduct new member gym orientations, introductory workouts, and periodic fitness check-ins.',
    'Ensure workout areas, weights, and functional training zones remain clean, organized, and hazard-free.',
    'Support group fitness activities, member engagement initiatives, and safe training compliance.',
    'Collaborate with branch leadership to maintain high service standards and member retention.',
  ],
  receptionist: [
    'Welcome members and visitors warmly, manage front-desk check-ins, and handle walk-in, phone, and WhatsApp enquiries.',
    'Coordinate new member registrations, trial bookings, onboarding paperwork, and profile updates.',
    'Manage membership renewals, freeze/pause requests, billing queries, and branch schedules accurately.',
    'Maintain orderly front-desk operations, visitor logs, and daily handover communication with branch management.',
  ],
  sales_executive: [
    'Manage walk-in, digital, and referral leads promptly and maintain accurate follow-up pipelines.',
    'Conduct club tours, understand prospect fitness goals, and explain membership plans and terms transparently.',
    'Achieve monthly membership conversion and renewal targets while upholding ethical sales practices.',
    'Maintain complete sales, receipt, and CRM records in coordination with the branch manager and front desk.',
  ],
  branch_manager: [
    'Oversee end-to-end daily operations, facility upkeep, hygiene, and safety compliance at the assigned branch.',
    'Lead, schedule, and review trainers and front-desk staff to ensure consistent service delivery and attendance.',
    'Drive branch revenue, membership renewals, member satisfaction, and timely escalation resolution.',
    'Ensure accurate payroll inputs, cash/payment reconciliation, inventory control, and corporate reporting.',
  ],
  admin: [
    'Manage administrative, HR, and operational records across assigned branches with accuracy and confidentiality.',
    'Coordinate employee onboarding, attendance verification, vendor documentation, and compliance tracking.',
    'Support branch teams and management with timely reporting, member support escalations, and policy enforcement.',
  ],
};

const ESI_EMPLOYEE_RATE = 0.0075;
const ESI_GROSS_LIMIT = 21000;
const EMPLOYEE_PF_RATE = 0.12;
const PF_WAGE_CAP = 15000;

export const shortBranchName = (name?: string | null): string => {
  if (!name) return '';
  return (
    name
      .replace(/^Game On Fitness\s*/i, '')
      .replace(/^(?:Premium|Luxury)\s+Club\s*/i, '')
      .replace(/^[-–—:\s]+/, '')
      .trim() || name.trim()
  );
};

/** Normalizes designation strings (fixing common database typos without altering valid custom titles). */
export const normalizeDesignationDisplay = (
  rawDesignation: string | undefined | null,
  trainer?: Pick<Trainer, 'trainerType' | 'description' | 'roleName'>,
): string => {
  const candidate = (rawDesignation ?? '').trim();
  if (candidate) {
    for (const [pattern, normalized] of DESIGNATION_TYPO_MAP) {
      if (pattern.test(candidate)) return normalized;
    }
    return candidate
      .replace(/\s+/g, ' ')
      .replace(/\btriner\b/gi, 'Trainer')
      .replace(/\bgenaral\b/gi, 'General');
  }

  if (trainer?.description?.trim()) {
    return normalizeDesignationDisplay(trainer.description, undefined);
  }
  if (trainer?.trainerType) {
    if (trainer.trainerType === 'pt_trainer') return 'Personal Trainer';
    return trainerTypeLabel(trainer.trainerType);
  }
  return '';
};

/** Resolves the role bucket used for responsibilities and commission eligibility. */
export const resolveRoleCategory = (
  designation: string,
  trainer?: Pick<Trainer, 'trainerType' | 'description' | 'roleName'>,
): 'personal_trainer' | 'general_trainer' | 'receptionist' | 'sales_executive' | 'branch_manager' | 'admin' => {
  const lower = designation.toLowerCase();
  if (/\b(personal trainer|pt trainer|pt)\b/.test(lower)) return 'personal_trainer';
  if (/\b(general trainer|fitness trainer|floor trainer|coach)\b/.test(lower)) return 'general_trainer';
  if (/\b(reception|front desk)\b/.test(lower)) return 'receptionist';
  if (/\b(sales|membership coordinator|counselor|counsellor|consultant)\b/.test(lower)) return 'sales_executive';
  if (/\b(branch manager|club manager|center manager|manager)\b/.test(lower)) return 'branch_manager';
  if (/\b(admin|hr|operations|account)\b/.test(lower)) return 'admin';

  const normalizedType: TrainerType | undefined =
    trainer?.trainerType ?? normalizeTrainerType(undefined, trainer?.description);
  switch (normalizedType) {
    case 'pt_trainer':
      return 'personal_trainer';
    case 'general_trainer':
      return 'general_trainer';
    case 'receptionist':
      return 'receptionist';
    case 'membership_coordinator':
      return 'sales_executive';
    case 'branch_manager':
    case 'manager':
      return 'branch_manager';
    default:
      return 'admin';
  }
};

/** Returns true only for trainer designations eligible for PT/session commission. */
export const isCommissionEligibleDesignation = (
  designation: string,
  trainer?: Pick<Trainer, 'trainerType' | 'description' | 'roleName'>,
): boolean => {
  const cat = resolveRoleCategory(designation, trainer);
  return cat === 'personal_trainer' || cat === 'general_trainer';
};

/** Returns default designation-specific job responsibilities. */
export const getDefaultResponsibilities = (
  designation: string,
  trainer?: Pick<Trainer, 'trainerType' | 'description' | 'roleName'>,
): string[] => {
  const cat = resolveRoleCategory(designation, trainer);
  return [...(ROLE_RESPONSIBILITIES[cat] ?? ROLE_RESPONSIBILITIES.admin)];
};

const formatShiftClock = (time?: string): string => {
  if (!time) return '';
  const parsed = dayjs(time, 'HH:mm', true);
  if (parsed.isValid()) return parsed.format('hh:mm A');
  const fallback = dayjs(`2000-01-01 ${time}`);
  return fallback.isValid() ? fallback.format('hh:mm A') : time;
};

/** Extracts working days, shift start/end times, daily hours, and weekly off from onboarding shift data. */
export const resolveShiftDetailsFromProfile = (trainer: Trainer): ResolvedShiftDetails => {
  const ob = trainer.onboarding;
  if (ob?.shiftSchedule?.days?.length) {
    const activeDays = ob.shiftSchedule.days.filter((d) => d.slots?.length > 0);
    if (activeDays.length > 0) {
      const activeDayMap = new Map(activeDays.map((d) => [d.day, d]));
      const workingList = SHIFT_DAY_OPTIONS.filter((opt) => activeDayMap.has(opt.day)).map(
        (opt) => opt.short,
      );
      const offList = SHIFT_DAY_OPTIONS.filter((opt) => !activeDayMap.has(opt.day)).map(
        (opt) => opt.label,
      );

      const signatures = new Set(
        activeDays.map((d) => JSON.stringify(d.slots.map((s) => `${s.start}-${s.end}`))),
      );

      const firstSlots = activeDays[0].slots;
      const dailyMinutes = calculateDayShiftMinutes(firstSlots);
      const shiftTimings =
        signatures.size === 1
          ? firstSlots.map((s) => `${formatShiftClock(s.start)} – ${formatShiftClock(s.end)}`).join(' & ')
          : SHIFT_DAY_OPTIONS.filter((opt) => activeDayMap.has(opt.day))
              .map((opt) => {
                const slotsText = activeDayMap
                  .get(opt.day)!
                  .slots.map((s) => `${formatShiftClock(s.start)} – ${formatShiftClock(s.end)}`)
                  .join(' & ');
                return `${opt.short}: ${slotsText}`;
              })
              .join('; ');

      const dailyWorkingHours =
        dailyMinutes > 0
          ? signatures.size === 1
            ? `${formatMinutesDuration(dailyMinutes)} / day`
            : `Varies by day (approx. ${formatMinutesDuration(dailyMinutes)} / day)`
          : '';

      return {
        hasSchedule: true,
        workingDays: workingList.join(', '),
        shiftTimings,
        dailyWorkingHours,
        dailyMinutes,
        weeklyOff: offList.length > 0 ? offList.join(', ') : 'None (7 working days)',
      };
    }
  }

  if (ob?.customShifts?.length) {
    const valid = ob.customShifts.filter((s) => s.startTime && s.endTime);
    if (valid.length > 0) {
      const dailyMinutes = valid.reduce(
        (sum, s) => sum + calculateDayShiftMinutes([{ start: s.startTime, end: s.endTime }]),
        0,
      );
      const weeklyOffList = ob.weeklyOff?.length ? ob.weeklyOff.join(', ') : '';
      return {
        hasSchedule: true,
        workingDays: '',
        shiftTimings: valid
          .map((s) => `${formatShiftClock(s.startTime)} – ${formatShiftClock(s.endTime)}`)
          .join(' & '),
        dailyWorkingHours: dailyMinutes > 0 ? `${formatMinutesDuration(dailyMinutes)} / day` : '',
        dailyMinutes,
        weeklyOff: weeklyOffList,
      };
    }
  }

  return {
    hasSchedule: false,
    workingDays: '',
    shiftTimings: '',
    dailyWorkingHours: '',
    dailyMinutes: 0,
    weeklyOff: ob?.weeklyOff?.length ? ob.weeklyOff.join(', ') : '',
  };
};

/** Computes validated Monthly Earnings, Employer Contributions, CTC, Deductions, and Take-Home Pay. */
export const computeOfferCompensation = (
  trainer: Trainer,
  primaryBranch?: Branch,
  overrides: OfferCompensationInput = {},
): OfferCompensationBreakdown => {
  const ob = trainer.onboarding;
  const sal = ob?.salary;
  const stat = ob?.statutory;

  const rawGross = sal?.monthlyGross ?? sal?.grossAmount ?? 0;
  const hasSalaryData = Number(rawGross) > 0 || Number(sal?.monthlyCtc) > 0;

  const pfApplicable = Boolean(stat?.pfApplicable);
  const pfWageBasis = stat?.pfWageBasis ?? 'capped_15000';
  const esiApplicable = Boolean(stat?.esiApplicable);
  const ptApplicable = Boolean(stat?.ptApplicable);
  const ptState = stat?.ptState?.trim() || inferStateFromBranch(primaryBranch);

  const otherAllowances = Math.max(0, Math.round(Number(overrides.otherAllowances) || 0));
  const gratuityMonthly = Math.max(0, Math.round(Number(overrides.gratuityMonthly) || 0));
  const otherEmployerBenefits = Math.max(0, Math.round(Number(overrides.otherEmployerBenefits) || 0));
  const tdsMonthly = Math.max(0, Math.round(Number(overrides.tdsMonthly) || 0));
  const otherDeductions = Math.max(0, Math.round(Number(overrides.otherDeductions) || 0));

  const split = sal?.componentSplit;
  const hasAnySplit =
    split &&
    (split.basic != null ||
      split.hra != null ||
      split.conveyance != null ||
      split.specialAllowance != null);

  const baseGrossInput = Number(sal?.grossAmount ?? sal?.monthlyGross ?? 0);
  const calc = calculateSalarySummary({
    salaryType: sal?.salaryType ?? 'monthly',
    grossAmount: baseGrossInput,
    basic: hasAnySplit ? split?.basic ?? 0 : baseGrossInput,
    hra: split?.hra ?? 0,
    conveyance: split?.conveyance ?? 0,
    pfApplicable,
    pfWageBasis,
    esiApplicable,
  });

  const basic = calc.basic;
  const hra = calc.hra;
  const conveyance = calc.conveyance;
  const specialAllowance =
    split?.specialAllowance != null && !calc.isSplitOverflow
      ? Math.max(0, Math.round(Number(split.specialAllowance)))
      : calc.specialAllowance;

  const baseEarningsSum = basic + hra + conveyance + specialAllowance;
  const monthlyGross = baseEarningsSum + otherAllowances;
  const annualGross = monthlyGross * 12;

  const earningsSumMismatch =
    hasSalaryData &&
    (calc.isSplitOverflow ||
      (calc.monthlyGross > 0 && baseEarningsSum !== calc.monthlyGross));

  const pfWage =
    pfWageBasis === 'capped_15000' ? Math.min(basic, PF_WAGE_CAP) : basic;

  const employerPf = pfApplicable ? Math.round(pfWage * EMPLOYEE_PF_RATE) : 0;
  const employerEsi = esiApplicable ? calc.employerEsi : 0;
  const totalEmployerContributionsMonthly =
    employerPf + employerEsi + gratuityMonthly + otherEmployerBenefits;
  const totalEmployerContributionsAnnual = totalEmployerContributionsMonthly * 12;

  const monthlyCtc = monthlyGross + totalEmployerContributionsMonthly;
  const annualCtc = monthlyCtc * 12;

  const storedCtcDiffers =
    sal?.monthlyCtc != null &&
    otherAllowances === 0 &&
    gratuityMonthly === 0 &&
    otherEmployerBenefits === 0 &&
    Math.abs(Math.round(Number(sal.monthlyCtc)) - monthlyCtc) > 1;

  const employeePf = pfApplicable ? Math.round(pfWage * EMPLOYEE_PF_RATE) : 0;
  const employeeEsi = esiApplicable ? Math.ceil(monthlyGross * ESI_EMPLOYEE_RATE) : 0;
  const esiAboveThreshold = esiApplicable && monthlyGross > ESI_GROSS_LIMIT;

  let professionalTax = 0;
  let professionalTaxNote = 'Not applicable';
  if (ptApplicable) {
    if (overrides.professionalTaxOverride != null) {
      professionalTax = Math.max(0, Math.round(overrides.professionalTaxOverride));
      professionalTaxNote = `${ptState} Professional Tax`;
    } else if (ptState.toLowerCase() === 'karnataka') {
      professionalTax = monthlyGross >= 25000 ? 200 : 0;
      professionalTaxNote =
        monthlyGross >= 25000
          ? 'Karnataka PT slab (₹200/month for gross ≥ ₹25,000; ₹300 in February)'
          : 'Karnataka PT slab (₹0 for gross below ₹25,000)';
    } else {
      professionalTax = 0;
      professionalTaxNote = `Applicable as per ${ptState} state PT slab`;
    }
  }

  const taxRegimeLabel =
    stat?.taxRegime === 'old' ? 'Old Tax Regime' : 'New Tax Regime';

  const totalDeductionsMonthly =
    employeePf + employeeEsi + professionalTax + tdsMonthly + otherDeductions;
  const totalDeductionsAnnual = totalDeductionsMonthly * 12;

  const estimatedTakeHomeMonthly = Math.max(0, monthlyGross - totalDeductionsMonthly);
  const estimatedTakeHomeAnnual = estimatedTakeHomeMonthly * 12;

  return {
    hasSalaryData,
    basic,
    hra,
    conveyance,
    specialAllowance,
    otherAllowances,
    monthlyGross,
    annualGross,
    pfApplicable,
    pfWageBasisLabel:
      pfWageBasis === 'actual_basic'
        ? '12% of Basic Salary'
        : '12% of Basic (capped at ₹15,000 wage ceiling)',
    employerPf,
    esiApplicable,
    employerEsi,
    gratuityMonthly,
    otherEmployerBenefits,
    totalEmployerContributionsMonthly,
    totalEmployerContributionsAnnual,
    monthlyCtc,
    annualCtc,
    employeePf,
    employeeEsi,
    ptApplicable,
    ptState,
    professionalTax,
    professionalTaxNote,
    tdsMonthly,
    taxRegimeLabel,
    otherDeductions,
    totalDeductionsMonthly,
    totalDeductionsAnnual,
    estimatedTakeHomeMonthly,
    estimatedTakeHomeAnnual,
    earningsSumMismatch,
    storedCtcDiffers,
    esiAboveThreshold,
  };
};

export interface OfferValidationSubject {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  refNo: string;
  issueDate: string;
  offerValidTill: string;
  employeeName: string;
  employeeAddress: string;
  employeeContact: string;
  designation: string;
  employmentType: string;
  primaryBranch: string;
  dateOfJoining: string;
  reportingManager: string;
  workingDays: string;
  shiftTimings: string;
  dailyWorkingHours: string;
  dailyMinutes: number;
  weeklyOff: string;
  probationPeriod: string;
  confirmationProcess: string;
  probationNoticePeriod: string;
  postConfirmationNoticePeriod: string;
  signatoryName: string;
  signatoryDesignation: string;
  responsibilities: string[];
  includeCommission: boolean;
  ptCommissionPercentage?: number | null;
  compensation: OfferCompensationBreakdown;
}

/** Validates all required HR, financial, date, and signatory fields prior to PDF generation. */
export const validateOfferLetterData = (
  subject: OfferValidationSubject,
): OfferValidationResult => {
  const errors: OfferValidationIssue[] = [];
  const warnings: OfferValidationIssue[] = [];

  const pushError = (section: string, field: string, message: string) =>
    errors.push({ section, field, message });
  const pushWarning = (section: string, field: string, message: string) =>
    warnings.push({ section, field, message });

  // Company & Header
  if (!subject.companyName.trim()) {
    pushError('Company Info', 'companyName', 'Company name is required.');
  }
  if (!subject.companyAddress.trim()) {
    pushError('Company Info', 'companyAddress', 'Company / branch address is required.');
  }
  if (!subject.companyPhone.trim()) {
    pushError('Company Info', 'companyPhone', 'Official contact number is required.');
  }
  if (!subject.refNo.trim()) {
    pushError('Company Info', 'refNo', 'Offer reference number is required.');
  }

  // Employee Info
  if (!subject.employeeName.trim()) {
    pushError('Employee Info', 'employeeName', 'Employee full name is required.');
  }
  if (!subject.employeeAddress.trim()) {
    pushError('Employee Info', 'employeeAddress', 'Employee residential address is missing in onboarding profile.');
  }
  if (!subject.employeeContact.trim()) {
    pushError('Employee Info', 'employeeContact', 'Employee mobile number or email is required.');
  }
  if (!subject.designation.trim()) {
    pushError('Employment Details', 'designation', 'Designation is required.');
  }
  if (!subject.employmentType.trim()) {
    pushError('Employment Details', 'employmentType', 'Employment type is required.');
  }
  if (!subject.primaryBranch.trim()) {
    pushError('Employment Details', 'primaryBranch', 'Primary branch is required.');
  }

  // Dates
  const issue = dayjs(subject.issueDate);
  const joining = dayjs(subject.dateOfJoining);
  const validity = dayjs(subject.offerValidTill);

  if (!subject.issueDate || !issue.isValid()) {
    pushError('Dates', 'issueDate', 'Offer issue date must be a valid date.');
  }
  if (!subject.dateOfJoining || !joining.isValid()) {
    pushError('Dates', 'dateOfJoining', 'Date of Joining is required and must be valid.');
  }
  if (!subject.offerValidTill || !validity.isValid()) {
    pushError('Dates', 'offerValidTill', 'Offer validity date is required and must be valid.');
  }
  if (issue.isValid() && validity.isValid() && validity.isBefore(issue, 'day')) {
    pushError('Dates', 'offerValidTill', 'Offer validity date cannot be earlier than the offer issue date.');
  }

  // Employment Terms & Shift
  if (!subject.reportingManager.trim()) {
    pushError('Employment Details', 'reportingManager', 'Reporting manager is required.');
  }
  if (!subject.workingDays.trim()) {
    pushError('Employment Details', 'workingDays', 'Working days must be specified.');
  }
  if (!subject.shiftTimings.trim()) {
    pushError('Employment Details', 'shiftTimings', 'Shift start and end timings are required.');
  }
  if (!subject.dailyWorkingHours.trim()) {
    pushError('Employment Details', 'dailyWorkingHours', 'Total daily working hours are required.');
  } else if (subject.dailyMinutes > 0 && subject.dailyMinutes < 120) {
    pushWarning(
      'Employment Details',
      'dailyWorkingHours',
      `Shift duration is calculated as ${formatMinutesDuration(subject.dailyMinutes)}/day — verify shift slots in onboarding.`,
    );
  }
  if (!subject.weeklyOff.trim()) {
    pushError('Employment Details', 'weeklyOff', 'Weekly off details must be specified.');
  }
  if (!subject.probationPeriod.trim()) {
    pushError('Employment Details', 'probationPeriod', 'Probation period is required.');
  }
  if (!subject.confirmationProcess.trim()) {
    pushError('Employment Details', 'confirmationProcess', 'Confirmation process is required.');
  }
  if (!subject.probationNoticePeriod.trim() || !subject.postConfirmationNoticePeriod.trim()) {
    pushError('Employment Terms', 'noticePeriod', 'Both probation and post-confirmation notice periods are required.');
  }

  // Salary & CTC math invariants
  const comp = subject.compensation;
  if (!comp.hasSalaryData || comp.monthlyGross <= 0) {
    pushError('Salary & CTC', 'monthlyGross', 'Monthly gross salary must be greater than ₹0.');
  }
  if (comp.earningsSumMismatch) {
    pushError(
      'Salary & CTC',
      'earningsSplit',
      'Earnings components (Basic + HRA + Conveyance + Special Allowance + Other Allowances) do not match the entered Gross Monthly Salary.',
    );
  }
  if (
    comp.monthlyCtc !==
    comp.monthlyGross + comp.totalEmployerContributionsMonthly
  ) {
    pushError('Salary & CTC', 'monthlyCtc', 'Monthly CTC must equal Gross Salary plus Employer Contributions.');
  }
  if (comp.annualCtc !== comp.monthlyCtc * 12) {
    pushError('Salary & CTC', 'annualCtc', 'Annual CTC must equal Monthly CTC × 12.');
  }
  if (comp.esiAboveThreshold) {
    pushWarning(
      'Statutory',
      'esiApplicable',
      'ESI is marked applicable, but Monthly Gross exceeds the ₹21,000 ESIC wage threshold.',
    );
  }
  if (comp.storedCtcDiffers) {
    pushWarning(
      'Salary & CTC',
      'storedCtc',
      'Stored onboarding CTC differs from computed earnings + employer contributions; the mathematically verified CTC is displayed.',
    );
  }

  // Commission validation
  if (subject.includeCommission) {
    const pct = subject.ptCommissionPercentage;
    if (pct == null || Number.isNaN(Number(pct)) || Number(pct) < 0 || Number(pct) > 100) {
      pushError(
        'Commission',
        'ptCommissionPercentage',
        'PT Commission percentage must be between 0% and 100%.',
      );
    }
  }

  // Responsibilities & Signatory
  if (subject.responsibilities.filter((r) => r.trim().length > 0).length === 0) {
    pushError('Responsibilities', 'responsibilities', 'At least one job responsibility must be listed.');
  }
  if (!subject.signatoryName.trim() || !subject.signatoryDesignation.trim()) {
    pushError('Signatory', 'signatory', 'Authorized signatory name and designation are required.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

export const getEmploymentTypeLabel = (type?: string | null): string => {
  if (!type) return '';
  return (
    EMPLOYMENT_TYPE_OPTIONS.find((o) => o.value === type)?.label ??
    type.replace(/_/g, ' ')
  );
};
