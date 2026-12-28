import dayjs from 'dayjs';
import {
  COMMISSION_METHOD_OPTIONS,
  COMMISSION_TRAINER_TYPE_OPTIONS,
} from '@/constants';
import type { Branch, EmployeeAddress, Trainer } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';
import {
  computeOfferCompensation,
  getDefaultResponsibilities,
  getEmploymentTypeLabel,
  isCommissionEligibleDesignation,
  normalizeDesignationDisplay,
  resolveShiftDetailsFromProfile,
  shortBranchName,
  validateOfferLetterData,
  type OfferCompensationBreakdown,
  type OfferValidationResult,
} from './offer-letter-compensation';

export interface OfferLetterConfig {
  // Company & Header
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  refNo: string;
  issueDate: string;
  acceptanceDeadline: string;
  // Employee Basic Details (editable address)
  employeeAddress: string;
  // Employment Details
  designation: string;
  employmentType: string;
  primaryBranchName: string;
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
  // Compensation overrides (strictly additive/explicit)
  otherAllowances: number;
  gratuityMonthly: number;
  otherEmployerBenefits: number;
  tdsMonthly: number;
  otherDeductions: number;
  professionalTaxOverride: number | null;
  // Commission & Incentives
  includeCommission: boolean;
  ptCommissionPercentage: number | null;
  commissionCalculationBasis: string;
  eligiblePackageScope: string;
  gstExclusionRule: string;
  discountRefundRule: string;
  commissionPaymentCycle: string;
  monthlyIncentiveSummary: string;
  commissionEligibilityConditions: string;
  // Responsibilities & Signatory
  responsibilities: string[];
  signatoryName: string;
  signatoryTitle: string;
  additionalNotes: string;
  originUrl?: string;
}

const escapeHtml = (value: unknown): string => {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const optionLabel = <T extends string>(
  options: ReadonlyArray<{ value: T; label: string }>,
  value?: string | null,
): string => {
  if (!value) return '';
  return options.find((o) => o.value === value)?.label ?? value.replace(/_/g, ' ');
};

export const formatEmployeeAddress = (addr?: EmployeeAddress | null): string => {
  if (!addr) return '';
  const base = [addr.addressLine?.trim(), addr.city?.trim(), addr.state?.trim()]
    .filter(Boolean)
    .join(', ');
  const pin = addr.pinCode?.trim();
  if (base && pin) return `${base} - ${pin}`;
  return base || pin || '';
};

/** Builds a deterministic offer reference number from employee code/id. */
export const buildDefaultOfferRefNo = (trainer: Trainer): string => {
  const year = dayjs().format('YYYY');
  const rawCode = (
    trainer.employeeCode ||
    trainer.onboarding?.employeeCode ||
    trainer.id ||
    '001'
  )
    .replace(/[^a-zA-Z0-9-]/g, '')
    .toUpperCase();
  return `GOF/OL/${year}/${rawCode}`;
};

/** Resolves primary branch object for a trainer when branch list is available. */
export const resolvePrimaryBranch = (
  trainer: Trainer,
  branchById?: Record<string, Branch>,
): Branch | undefined => {
  const ob = trainer.onboarding;
  const primaryBranchId =
    ob?.primaryBranchId ||
    trainer.primaryBranchId ||
    ob?.assignedBranchIds?.[0] ||
    trainer.branchId;
  return primaryBranchId ? branchById?.[primaryBranchId] : undefined;
};

/** Builds initial OfferLetterConfig strictly from verified employee & branch records. */
export const buildInitialOfferConfig = ({
  trainer,
  branchNameById,
  branchById,
  signatoryName,
  signatoryTitle,
  originUrl,
}: {
  trainer: Trainer;
  branchNameById: Record<string, string>;
  branchById?: Record<string, Branch>;
  signatoryName?: string;
  signatoryTitle?: string;
  originUrl?: string;
}): OfferLetterConfig => {
  const ob = trainer.onboarding;
  const primaryBranch = resolvePrimaryBranch(trainer, branchById);
  const primaryBranchId =
    ob?.primaryBranchId ||
    trainer.primaryBranchId ||
    ob?.assignedBranchIds?.[0] ||
    trainer.branchId;

  const rawPrimaryBranchName = primaryBranchId
    ? branchNameById[primaryBranchId] || trainer.branchName || ''
    : trainer.branchName || '';
  const primaryBranchName = shortBranchName(rawPrimaryBranchName);

  const branchAddressParts = [
    primaryBranch?.address?.trim(),
    primaryBranch?.city && !/^[a-z]{1,2}$/i.test(primaryBranch.city.trim())
      ? primaryBranch.city.trim()
      : '',
  ].filter(Boolean);

  const designation = normalizeDesignationDisplay(ob?.designation, trainer);
  const employeeAddress = formatEmployeeAddress(ob?.currentAddress);
  const employmentType = getEmploymentTypeLabel(ob?.employmentType) || 'Full-time';
  const shift = resolveShiftDetailsFromProfile(trainer);

  const issueDate = dayjs().format('YYYY-MM-DD');
  const dateOfJoining = ob?.dateOfJoining
    ? dayjs(ob.dateOfJoining).format('YYYY-MM-DD')
    : '';
  const acceptanceDeadline = dayjs().add(7, 'day').format('YYYY-MM-DD');

  let probationPeriod = '3 Months';
  if (ob?.probationEndDate && ob?.dateOfJoining) {
    const months = Math.max(
      1,
      dayjs(ob.probationEndDate).diff(dayjs(ob.dateOfJoining), 'month'),
    );
    probationPeriod = `${months} ${months === 1 ? 'Month' : 'Months'} (up to ${dayjs(
      ob.probationEndDate,
    ).format('DD MMM YYYY')})`;
  } else if (ob?.probationEndDate) {
    probationPeriod = `Up to ${dayjs(ob.probationEndDate).format('DD MMM YYYY')}`;
  }

  const tc = ob?.trainerCommission;
  const eligibleForCommission = isCommissionEligibleDesignation(designation, trainer);
  const ptPct =
    tc?.ptCommissionPercentage ??
    (tc?.commissionMethod === 'percentage_of_package' ? tc.commissionValue ?? null : null);

  const commissionBasis = tc?.commissionMethod
    ? optionLabel(COMMISSION_METHOD_OPTIONS, tc.commissionMethod)
    : 'Percentage of Net Collected PT Package Value';

  const monthlyIncentiveParts: string[] = [];
  if (tc?.monthlyTargetValue != null) {
    monthlyIncentiveParts.push(
      `Monthly Target: ${
        tc.monthlyTargetType === 'sessions'
          ? `${tc.monthlyTargetValue} sessions`
          : formatCurrency(tc.monthlyTargetValue)
      }`,
    );
  }
  if (tc?.targetIncentiveValue != null) {
    monthlyIncentiveParts.push(
      `Target Incentive: ${
        tc.targetIncentiveType === 'percentage'
          ? `${tc.targetIncentiveValue}%`
          : formatCurrency(tc.targetIncentiveValue)
      }`,
    );
  }

  const trainerCatLabel = tc?.trainerCategory
    ? `${optionLabel(COMMISSION_TRAINER_TYPE_OPTIONS, tc.trainerCategory)} Training`
    : 'Personal Training (PT)';

  return {
    companyName: 'Game On Fitness',
    companyAddress: branchAddressParts.join(', '),
    companyPhone: primaryBranch?.phone?.trim() || '',
    refNo: buildDefaultOfferRefNo(trainer),
    issueDate,
    acceptanceDeadline,
    employeeAddress,
    designation,
    employmentType,
    primaryBranchName,
    dateOfJoining,
    reportingManager: primaryBranch?.managerName?.trim() || 'Branch Manager',
    workingDays: shift.workingDays,
    shiftTimings: shift.shiftTimings,
    dailyWorkingHours: shift.dailyWorkingHours,
    dailyMinutes: shift.dailyMinutes,
    weeklyOff: shift.weeklyOff,
    probationPeriod,
    confirmationProcess:
      'Written confirmation upon satisfactory review of attendance, member feedback, and performance at the end of the probation period.',
    probationNoticePeriod: '15 Days',
    postConfirmationNoticePeriod: '30 Days',
    otherAllowances: 0,
    gratuityMonthly: 0,
    otherEmployerBenefits: 0,
    tdsMonthly: 0,
    otherDeductions: 0,
    professionalTaxOverride: null,
    includeCommission: eligibleForCommission && (ptPct != null || Boolean(tc)),
    ptCommissionPercentage: ptPct,
    commissionCalculationBasis: commissionBasis,
    eligiblePackageScope: `${trainerCatLabel} packages sold and delivered at the assigned branch${
      tc?.perSessionPay != null
        ? ` (Per-session rate: ${formatCurrency(tc.perSessionPay)})`
        : ''
    }`,
    gstExclusionRule:
      'Calculated strictly on the net collected package amount excluding applicable GST.',
    discountRefundRule:
      'Calculated post member discounts; proportionate clawback or adjustment applies on client refunds, transfers, or cancellations.',
    commissionPaymentCycle:
      'Monthly, reconciled after completed session verification and processed with regular payroll.',
    monthlyIncentiveSummary:
      monthlyIncentiveParts.length > 0
        ? monthlyIncentiveParts.join(' · ')
        : 'As per approved branch monthly performance scheme (when applicable).',
    commissionEligibilityConditions:
      'Subject to active employment status on payout date, verified biometric/app session logs, and adherence to club compliance standards.',
    responsibilities: getDefaultResponsibilities(designation, trainer),
    signatoryName: signatoryName?.trim() || '',
    signatoryTitle: signatoryTitle?.trim() || 'Authorized Signatory',
    additionalNotes: '',
    originUrl: originUrl ?? (typeof window !== 'undefined' ? window.location.origin : ''),
  };
};

/** Evaluates compensation breakdown and full HR validation for the current offer configuration. */
export const evaluateOfferLetterState = ({
  trainer,
  branchById,
  config,
}: {
  trainer: Trainer;
  branchById?: Record<string, Branch>;
  config: OfferLetterConfig;
}): {
  compensation: OfferCompensationBreakdown;
  validation: OfferValidationResult;
} => {
  const primaryBranch = resolvePrimaryBranch(trainer, branchById);
  const compensation = computeOfferCompensation(trainer, primaryBranch, {
    otherAllowances: config.otherAllowances,
    gratuityMonthly: config.gratuityMonthly,
    otherEmployerBenefits: config.otherEmployerBenefits,
    tdsMonthly: config.tdsMonthly,
    otherDeductions: config.otherDeductions,
    professionalTaxOverride: config.professionalTaxOverride,
  });

  const employeeAddress = config.employeeAddress;
  const employeeContact = [trainer.phone, trainer.email].filter(Boolean).join(' / ');

  const validation = validateOfferLetterData({
    companyName: config.companyName,
    companyAddress: config.companyAddress,
    companyPhone: config.companyPhone,
    refNo: config.refNo,
    issueDate: config.issueDate,
    offerValidTill: config.acceptanceDeadline,
    employeeName: trainer.name,
    employeeAddress,
    employeeContact,
    designation: config.designation,
    employmentType: config.employmentType,
    primaryBranch: config.primaryBranchName,
    dateOfJoining: config.dateOfJoining,
    reportingManager: config.reportingManager,
    workingDays: config.workingDays,
    shiftTimings: config.shiftTimings,
    dailyWorkingHours: config.dailyWorkingHours,
    dailyMinutes: config.dailyMinutes,
    weeklyOff: config.weeklyOff,
    probationPeriod: config.probationPeriod,
    confirmationProcess: config.confirmationProcess,
    probationNoticePeriod: config.probationNoticePeriod,
    postConfirmationNoticePeriod: config.postConfirmationNoticePeriod,
    signatoryName: config.signatoryName,
    signatoryDesignation: config.signatoryTitle,
    responsibilities: config.responsibilities,
    includeCommission: config.includeCommission,
    ptCommissionPercentage: config.ptCommissionPercentage,
    compensation,
  });

  return { compensation, validation };
};

const placeholderValue = (val: string, fallbackLabel: string): string =>
  val.trim()
    ? escapeHtml(val.trim())
    : `<span class="missing-val">[${escapeHtml(fallbackLabel)}]</span>`;

/** Builds the complete, enterprise-grade A4 Offer Letter HTML document. */
export const buildOfferLetterHtml = ({
  trainer,
  branchById,
  config,
  includeSalary = true,
}: {
  trainer: Trainer;
  branchNameById?: Record<string, string>;
  branchById?: Record<string, Branch>;
  config: OfferLetterConfig;
  includeSalary?: boolean;
}): string => {
  const ob = trainer.onboarding;
  const primaryBranch = resolvePrimaryBranch(trainer, branchById);
  const { compensation } = evaluateOfferLetterState({
    trainer,
    branchById,
    config,
  });

  const employeeAddress = config.employeeAddress;
  const employeeCode = trainer.employeeCode || ob?.employeeCode;
  const issueDateText = config.issueDate ? formatDate(config.issueDate) : '[Issue Date]';
  const joiningDateText = config.dateOfJoining
    ? formatDate(config.dateOfJoining)
    : '[Date of Joining]';
  const validityDateText = config.acceptanceDeadline
    ? formatDate(config.acceptanceDeadline)
    : '[Offer Validity Date]';

  const logoSrc = config.originUrl
    ? `${config.originUrl}/logo-256.webp`
    : '/logo-256.webp';

  const workLocationFull = primaryBranch?.address
    ? `${config.primaryBranchName} — ${primaryBranch.address}`
    : config.primaryBranchName;

  const stateName = ob?.statutory?.ptState || compensation.ptState || 'Karnataka';

  // Earnings rows (A)
  const earningsRows: Array<{ label: string; monthly: number; annual: number }> = [
    { label: 'Basic Salary', monthly: compensation.basic, annual: compensation.basic * 12 },
    { label: 'House Rent Allowance (HRA)', monthly: compensation.hra, annual: compensation.hra * 12 },
    { label: 'Conveyance Allowance', monthly: compensation.conveyance, annual: compensation.conveyance * 12 },
    {
      label: 'Special Allowance',
      monthly: compensation.specialAllowance,
      annual: compensation.specialAllowance * 12,
    },
  ];
  if (compensation.otherAllowances > 0) {
    earningsRows.push({
      label: 'Other Allowances',
      monthly: compensation.otherAllowances,
      annual: compensation.otherAllowances * 12,
    });
  }

  // Employer Contributions rows (B)
  const employerRows: Array<{ label: string; note: string; monthly: number; annual: number }> = [
    {
      label: 'Employer Provident Fund (EPF)',
      note: compensation.pfApplicable ? compensation.pfWageBasisLabel : 'Not Applicable',
      monthly: compensation.employerPf,
      annual: compensation.employerPf * 12,
    },
    {
      label: 'Employer ESI Contribution',
      note: compensation.esiApplicable ? '3.25% of Gross Wages' : 'Not Applicable',
      monthly: compensation.employerEsi,
      annual: compensation.employerEsi * 12,
    },
  ];
  if (compensation.gratuityMonthly > 0) {
    employerRows.push({
      label: 'Gratuity Provision',
      note: 'Accrued as per Payment of Gratuity Act',
      monthly: compensation.gratuityMonthly,
      annual: compensation.gratuityMonthly * 12,
    });
  }
  if (compensation.otherEmployerBenefits > 0) {
    employerRows.push({
      label: 'Other Employer Benefits',
      note: 'As per company policy',
      monthly: compensation.otherEmployerBenefits,
      annual: compensation.otherEmployerBenefits * 12,
    });
  }

  // Employee Deductions rows (D)
  const deductionRows: Array<{ label: string; note: string; monthlyDisplay: string }> = [
    {
      label: 'Employee Provident Fund (EPF)',
      note: compensation.pfApplicable ? compensation.pfWageBasisLabel : 'Not Applicable',
      monthlyDisplay: compensation.pfApplicable
        ? formatCurrency(compensation.employeePf)
        : 'Not Applicable',
    },
    {
      label: 'Employee ESI Contribution',
      note: compensation.esiApplicable ? '0.75% of Gross Wages' : 'Not Applicable',
      monthlyDisplay: compensation.esiApplicable
        ? formatCurrency(compensation.employeeEsi)
        : 'Not Applicable',
    },
    {
      label: 'Professional Tax (PT)',
      note: compensation.professionalTaxNote,
      monthlyDisplay: compensation.ptApplicable
        ? compensation.professionalTax > 0 || stateName.toLowerCase() === 'karnataka'
          ? formatCurrency(compensation.professionalTax)
          : 'As per state slab'
        : 'Not Applicable',
    },
    {
      label: 'Income Tax (TDS)',
      note: `${compensation.taxRegimeLabel} — based on annual income & declarations`,
      monthlyDisplay:
        compensation.tdsMonthly > 0
          ? formatCurrency(compensation.tdsMonthly)
          : 'As applicable',
    },
  ];
  if (compensation.otherDeductions > 0) {
    deductionRows.push({
      label: 'Other Authorized Deductions',
      note: 'As authorized / agreed',
      monthlyDisplay: formatCurrency(compensation.otherDeductions),
    });
  }

  // Dynamic section numbering
  let nextSection = 1;
  const secEmployment = nextSection++;
  const secCompensation = includeSalary ? nextSection++ : null;
  const secCommission = config.includeCommission ? nextSection++ : null;
  const secResponsibilities = nextSection++;
  const secTerms = nextSection++;
  const secAcceptance = nextSection++;

  const responsibilitiesList = config.responsibilities
    .map((r) => r.trim())
    .filter(Boolean);

  const termsClauses: Array<[string, string]> = [
    [
      'Document Verification',
      'This offer and continued employment are subject to submission and verification of valid KYC, identity (Aadhaar/PAN), bank account details, address proof, and relevant professional certifications.',
    ],
    [
      'Probation and Confirmation',
      `You will undergo a probation period of ${config.probationPeriod || '3 Months'} from your Date of Joining. Confirmation in regular service will be communicated in writing following evaluation of performance, attendance, and conduct.`,
    ],
    [
      'Working Hours and Attendance',
      `Your scheduled working hours (${config.dailyWorkingHours || 'as assigned'}) and shift timings (${config.shiftTimings || 'as scheduled'}) must be recorded accurately via the branch biometric/attendance system. Operational adjustments may be communicated with prior notice.`,
    ],
    [
      'Leave and Weekly Off Policy',
      `You will be entitled to weekly off (${config.weeklyOff || 'as scheduled'}) and paid/casual/sick leave as per the Game On Fitness Leave Policy applicable to your branch and employment status.`,
    ],
    [
      'Salary Payment Policy',
      'Monthly compensation is processed on a standard monthly payroll cycle and remitted to your verified bank account, subject to attendance reconciliation and applicable statutory deductions.',
    ],
    [
      'Confidentiality and Data Protection',
      'During and after your employment, you shall maintain strict confidentiality regarding member personal data, contact lists, pricing structures, training methodologies, financial records, and internal business operations.',
    ],
    [
      'Code of Conduct',
      'You are expected to uphold the highest standards of professionalism, safety, hygiene, and respectful behaviour toward members, colleagues, and management at all times.',
    ],
    [
      'Transferability',
      `Management may, based on legitimate business and operational needs, assign or transfer your services to any existing or future ${config.companyName} branch with reasonable prior intimation.`,
    ],
    [
      'Company Property and Asset Return',
      'All keys, access cards, biometric credentials, uniforms, training equipment, and member records remain company property and must be returned in good condition upon separation or request.',
    ],
    [
      'Notice Period During Probation',
      `During the probation period, either party may terminate the employment by providing ${config.probationNoticePeriod || '15 Days'} written notice or payment in lieu thereof, subject to completion of handover.`,
    ],
    [
      'Notice Period After Confirmation',
      `Post confirmation, either party may terminate employment by serving ${config.postConfirmationNoticePeriod || '30 Days'} written notice or basic/gross salary in lieu thereof as per company policy and clearance norms.`,
    ],
    [
      'Termination Conditions',
      'Employment may be terminated for cause—including gross misconduct, fraud, falsification of attendance/records, breach of member safety or confidentiality, or prolonged unauthorized absence—after due review in accordance with applicable law.',
    ],
    [
      'Performance Evaluation',
      'Your performance will be reviewed periodically against role KPIs, punctuality, client safety, and service standards, which will inform confirmation, increments, and incentive eligibility.',
    ],
    [
      'Commission and Incentive Eligibility',
      config.includeCommission
        ? 'Performance commissions and incentives are governed strictly by actual net collections (excluding GST and refunds), verified session completion logs, and active employment status on the payout date.'
        : 'Where any role-based performance incentive scheme is introduced by management in writing, payouts will be governed by the specific eligibility and reconciliation rules of that scheme.',
    ],
    [
      'Applicable Employment Laws',
      `This appointment shall be governed by and construed in accordance with the applicable labour laws of India and the State of ${stateName}, with competent courts in ${
        primaryBranch?.city && !/^[a-z]{1,2}$/i.test(primaryBranch.city.trim())
          ? primaryBranch.city.trim()
          : 'Bengaluru'
      } having jurisdiction.`,
    ],
  ];

  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8" />
  <title>Offer Letter — ${escapeHtml(trainer.name)} (${escapeHtml(config.refNo)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap"
  />
  <style>
    @page {
      size: A4 portrait;
      margin: 18mm 14mm 17mm 14mm;
      @top-left {
        content: "${escapeHtml(config.companyName.toUpperCase())} · OFFER OF APPOINTMENT";
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        font-size: 8pt;
        font-weight: 600;
        letter-spacing: 0.06em;
        color: #6b7280;
        border-bottom: 0.5pt solid #e5e7eb;
        padding-bottom: 4pt;
        margin-bottom: 6pt;
      }
      @top-center {
        content: "";
        border-bottom: 0.5pt solid #e5e7eb;
        padding-bottom: 4pt;
        margin-bottom: 6pt;
      }
      @top-right {
        content: "Ref: ${escapeHtml(config.refNo)}";
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        font-size: 8pt;
        font-weight: 500;
        color: #6b7280;
        border-bottom: 0.5pt solid #e5e7eb;
        padding-bottom: 4pt;
        margin-bottom: 6pt;
      }
      @bottom-left {
        content: "${escapeHtml(config.companyName)} · Private & Confidential · Ref: ${escapeHtml(config.refNo)}";
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        font-size: 8pt;
        color: #6b7280;
        border-top: 0.5pt solid #e5e7eb;
        padding-top: 4pt;
      }
      @bottom-center {
        content: "";
        border-top: 0.5pt solid #e5e7eb;
        padding-top: 4pt;
      }
      @bottom-right {
        content: "Page " counter(page) " of " counter(pages);
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        font-size: 8pt;
        font-weight: 600;
        color: #374151;
        border-top: 0.5pt solid #e5e7eb;
        padding-top: 4pt;
      }
    }

    @page :first {
      margin-top: 12mm;
      @top-left { content: ""; border-bottom: none; }
      @top-center { content: ""; border-bottom: none; }
      @top-right { content: ""; border-bottom: none; }
    }

    * {
      box-sizing: border-box;
      font-family: inherit;
    }

    html,
    body {
      margin: 0;
      padding: 0;
      font-family: 'Outfit', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #16181f;
      background: #ffffff;
      font-size: 10pt;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .document {
      width: 100%;
      max-width: 794px;
      margin: 0 auto;
      padding: 22px 26px;
    }

    @media print {
      .document {
        padding: 0;
        max-width: none;
      }
    }

    /* Corporate Letterhead */
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 12px;
      border-bottom: 1.5pt solid #ff5000;
      margin-bottom: 14px;
      break-inside: avoid;
    }

    .lh-brand {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      max-width: 65%;
    }

    .lh-logo {
      width: 46px;
      height: 46px;
      border-radius: 8px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .lh-company {
      margin: 0;
      font-size: 15.5pt;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #16181f;
      line-height: 1.15;
    }

    .lh-meta-line {
      margin: 3px 0 0;
      font-size: 8.5pt;
      color: #4b5563;
      line-height: 1.4;
    }

    .lh-right {
      text-align: right;
      font-size: 8.8pt;
      color: #374151;
      line-height: 1.5;
      flex-shrink: 0;
    }

    .lh-doc-title {
      font-size: 9pt;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #ff5000;
      margin-bottom: 3px;
    }

    .doc-subject-banner {
      margin: 0 0 12px;
      padding: 8px 12px;
      background: #f8fafc;
      border-left: 3pt solid #ff5000;
      font-size: 11pt;
      font-weight: 700;
      color: #16181f;
      break-after: avoid;
    }

    /* Candidate & Offer Metadata Box */
    .candidate-card {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 16px;
      border: 0.75pt solid #d1d5db;
      border-radius: 6px;
      padding: 11px 14px;
      margin-bottom: 14px;
      background: #ffffff;
      break-inside: avoid;
    }

    .cand-label {
      font-size: 7.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #6b7280;
      margin: 0 0 3px;
    }

    .cand-name {
      font-size: 11.5pt;
      font-weight: 700;
      color: #16181f;
      margin: 0 0 4px;
    }

    .cand-line {
      font-size: 9pt;
      color: #374151;
      margin: 2px 0;
    }

    .offer-summary-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0;
    }

    .offer-summary-table td {
      padding: 2.5px 0;
      border: none;
      font-size: 8.8pt;
      vertical-align: top;
    }

    .offer-summary-table td:first-child {
      color: #6b7280;
      width: 48%;
      padding-right: 6px;
    }

    .offer-summary-table td:last-child {
      color: #16181f;
      font-weight: 600;
      text-align: right;
    }

    p {
      margin: 0 0 9px;
      font-size: 9.8pt;
      color: #1f2937;
    }

    /* Section Headings */
    h2.section-heading {
      font-size: 10.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #16181f;
      margin: 12px 0 6px;
      padding-bottom: 3.5px;
      border-bottom: 1pt solid #16181f;
      break-after: avoid;
      page-break-after: avoid;
    }

    h3.sub-heading {
      font-size: 9.2pt;
      font-weight: 700;
      color: #374151;
      margin: 9px 0 4.5px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .keep-block {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: 9px;
    }

    /* Corporate Tables */
    table.hr-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 7px;
      font-size: 8.9pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    table.hr-table th,
    table.hr-table td {
      border: 0.6pt solid #d1d5db;
      padding: 5px 8.5px;
      text-align: left;
      vertical-align: top;
    }

    table.hr-table th {
      background: #f3f4f6;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #374151;
    }

    table.hr-table td.num,
    table.hr-table th.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    table.hr-table td.key-col {
      width: 30%;
      color: #4b5563;
      font-weight: 600;
      background: #fafafa;
    }

    table.hr-table--details td.key-col {
      width: 21%;
    }

    table.hr-table--details td:not(.key-col) {
      width: 29%;
    }

    table.hr-table tr.subtotal-row td {
      background: #f9fafb;
      font-weight: 700;
      color: #16181f;
    }

    table.hr-table tr.highlight-row td {
      background: #fff7f3;
      font-weight: 700;
      color: #16181f;
      border-top: 1pt solid #fdba74;
      border-bottom: 1pt solid #fdba74;
    }

    .muted-note {
      font-size: 8.2pt;
      color: #6b7280;
    }

    .ctc-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin: 6px 0 10px;
      break-inside: avoid;
    }

    .ctc-kpi {
      border: 0.75pt solid #e5e7eb;
      border-radius: 5px;
      padding: 7px 10px;
      background: #f9fafb;
    }

    .ctc-kpi--accent {
      border-color: #fdba74;
      background: #fff7f3;
    }

    .ctc-kpi span {
      display: block;
      font-size: 7.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #6b7280;
    }

    .ctc-kpi strong {
      display: block;
      margin-top: 2px;
      font-size: 11pt;
      font-weight: 700;
      color: #16181f;
      font-variant-numeric: tabular-nums;
    }

    .disclaimer-box {
      background: #f8fafc;
      border: 0.6pt solid #e5e7eb;
      border-radius: 5px;
      padding: 7px 10px;
      font-size: 8.3pt;
      color: #4b5563;
      margin-bottom: 10px;
      break-inside: avoid;
    }

    /* Lists & Clauses */
    ul.hr-list {
      margin: 4px 0 8px;
      padding-left: 18px;
    }

    ul.hr-list li {
      margin-bottom: 3px;
      font-size: 8.8pt;
      line-height: 1.4;
      color: #1f2937;
      break-inside: avoid;
    }

    ol.terms-list {
      margin: 4px 0 10px;
      padding-left: 18px;
    }

    ol.terms-list li {
      margin-bottom: 3.5px;
      font-size: 8.6pt;
      color: #1f2937;
      line-height: 1.38;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    ol.terms-list li strong {
      color: #16181f;
    }

    .notes-callout {
      border: 0.75pt solid #fdba74;
      background: #fff7f3;
      border-radius: 5px;
      padding: 7px 10px;
      font-size: 8.8pt;
      color: #7c2d12;
      margin: 6px 0 10px;
      break-inside: avoid;
    }

    /* Acceptance & Signatures */
    .acceptance-section {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-top: 8px;
    }

    .acceptance-declaration {
      background: #f9fafb;
      border: 0.6pt solid #d1d5db;
      border-radius: 5px;
      padding: 7px 10px;
      font-size: 8.6pt;
      line-height: 1.4;
      color: #1f2937;
      margin-bottom: 10px;
    }

    .signature-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-top: 6px;
    }

    .sig-card {
      border: 0.6pt solid #d1d5db;
      border-radius: 6px;
      padding: 9px 12px;
      background: #ffffff;
    }

    .sig-card-title {
      font-size: 8.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #4b5563;
      margin: 0 0 4px;
    }

    .sig-space {
      height: 44px;
      border-bottom: 0.75pt solid #9ca3af;
      margin: 4px 0 6px;
    }

    .sig-detail {
      font-size: 8.5pt;
      color: #1f2937;
      margin: 2px 0;
    }

    .sig-date-row {
      margin-top: 6px;
      font-size: 8.2pt;
      color: #4b5563;
    }

    .missing-val {
      color: #b91c1c;
      font-weight: 600;
      background: #fef2f2;
      padding: 1px 4px;
      border-radius: 3px;
    }
  </style>
</head>
<body>
  <div class="document">
    <!-- Corporate Letterhead -->
    <header class="letterhead">
      <div class="lh-brand">
        <img class="lh-logo" src="${escapeHtml(logoSrc)}" alt="${escapeHtml(config.companyName)} Logo" />
        <div>
          <h1 class="lh-company">${escapeHtml(config.companyName)}</h1>
          <p class="lh-meta-line">${placeholderValue(config.companyAddress, 'Company / Branch Address')}</p>
          <p class="lh-meta-line">Contact: ${placeholderValue(config.companyPhone, 'Official Contact Number')}</p>
        </div>
      </div>
      <div class="lh-right">
        <div class="lh-doc-title">Offer of Appointment</div>
        <div><strong>Ref No:</strong> ${placeholderValue(config.refNo, 'Offer Reference No.')}</div>
        <div><strong>Issue Date:</strong> ${escapeHtml(issueDateText)}</div>
        ${employeeCode ? `<div><strong>Employee Code:</strong> ${escapeHtml(employeeCode)}</div>` : ''}
      </div>
    </header>

    <div class="doc-subject-banner">
      Subject: Offer of Appointment — ${placeholderValue(config.designation, 'Designation')}
    </div>

    <!-- Employee & Offer Metadata -->
    <section class="candidate-card">
      <div>
        <p class="cand-label">Candidate Details</p>
        <p class="cand-name">${placeholderValue(trainer.name, 'Employee Full Name')}</p>
        <p class="cand-line">${placeholderValue(employeeAddress, 'Residential Address')}</p>
        <p class="cand-line"><strong>Mobile:</strong> ${placeholderValue(trainer.phone, 'Mobile Number')}</p>
        <p class="cand-line"><strong>Email:</strong> ${placeholderValue(trainer.email, 'Email Address')}</p>
      </div>
      <div>
        <p class="cand-label">Appointment Summary</p>
        <table class="offer-summary-table">
          <tr><td>Designation</td><td>${placeholderValue(config.designation, 'Designation')}</td></tr>
          <tr><td>Employment Type</td><td>${placeholderValue(config.employmentType, 'Employment Type')}</td></tr>
          <tr><td>Primary Branch</td><td>${placeholderValue(config.primaryBranchName, 'Primary Branch')}</td></tr>
          <tr><td>Date of Joining</td><td>${escapeHtml(joiningDateText)}</td></tr>
          <tr><td>Offer Valid Until</td><td>${escapeHtml(validityDateText)}</td></tr>
        </table>
      </div>
    </section>

    <p>Dear ${escapeHtml(trainer.firstName || trainer.name)},</p>
    <p>
      Further to your application and discussions with our team, <strong>${escapeHtml(config.companyName)}</strong>
      is pleased to offer you appointment to the position of
      <strong>${placeholderValue(config.designation, 'Designation')}</strong> on a
      <strong>${placeholderValue(config.employmentType, 'Employment Type')}</strong> basis at our
      <strong>${placeholderValue(config.primaryBranchName, 'Primary Branch')}</strong> club, effective on your
      Date of Joining (<strong>${escapeHtml(joiningDateText)}</strong>). This offer is subject to the terms,
      compensation structure, and conditions set out below.
    </p>

    <!-- Section 1: Employment Details -->
    <div class="keep-block">
      <h2 class="section-heading">${secEmployment}. Employment Details</h2>
      <table class="hr-table hr-table--details">
        <tbody>
          <tr>
            <td class="key-col">Designation</td>
            <td>${placeholderValue(config.designation, 'Designation')}</td>
            <td class="key-col">Employment Type</td>
            <td>${placeholderValue(config.employmentType, 'Employment Type')}</td>
          </tr>
          <tr>
            <td class="key-col">Primary Work Location</td>
            <td>${placeholderValue(workLocationFull, 'Primary Work Location')}</td>
            <td class="key-col">Reporting Manager</td>
            <td>${placeholderValue(config.reportingManager, 'Reporting Manager')}</td>
          </tr>
          <tr>
            <td class="key-col">Working Days</td>
            <td>${placeholderValue(config.workingDays, 'Working Days')}</td>
            <td class="key-col">Weekly Off</td>
            <td>${placeholderValue(config.weeklyOff, 'Weekly Off')}</td>
          </tr>
          <tr>
            <td class="key-col">Shift Start &amp; End Time</td>
            <td>${placeholderValue(config.shiftTimings, 'Shift Start & End Time')}</td>
            <td class="key-col">Total Daily Working Hours</td>
            <td>${placeholderValue(config.dailyWorkingHours, 'Daily Working Hours')}</td>
          </tr>
          <tr>
            <td class="key-col">Probation Period</td>
            <td>${placeholderValue(config.probationPeriod, 'Probation Period')}</td>
            <td class="key-col">Notice Period</td>
            <td>During Probation: ${placeholderValue(config.probationNoticePeriod, 'Probation Notice')} · Post Confirmation: ${placeholderValue(config.postConfirmationNoticePeriod, 'Post-Confirmation Notice')}</td>
          </tr>
          <tr>
            <td class="key-col">Confirmation Process</td>
            <td colspan="3">${placeholderValue(config.confirmationProcess, 'Confirmation Process')}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Section 2: Salary & CTC Structure -->
    ${
      includeSalary && secCompensation != null
        ? `<section>
             <h2 class="section-heading">${secCompensation}. Compensation &amp; CTC Structure</h2>

             <div class="keep-block">
               <h3 class="sub-heading">${secCompensation}A. Monthly Earnings</h3>
               <table class="hr-table">
                 <thead>
                   <tr>
                     <th>Earnings Component</th>
                     <th class="num">Monthly (INR)</th>
                     <th class="num">Annual (INR)</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${earningsRows
                     .map(
                       (row) => `<tr>
                         <td>${escapeHtml(row.label)}</td>
                         <td class="num">${escapeHtml(formatCurrency(row.monthly))}</td>
                         <td class="num">${escapeHtml(formatCurrency(row.annual))}</td>
                       </tr>`,
                     )
                     .join('')}
                   <tr class="subtotal-row">
                     <td>Gross Monthly Salary (A)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.monthlyGross))}</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.annualGross))}</td>
                   </tr>
                 </tbody>
               </table>
             </div>

             <div class="keep-block">
               <h3 class="sub-heading">${secCompensation}B. Employer Contributions</h3>
               <table class="hr-table">
                 <thead>
                   <tr>
                     <th>Employer Contribution / Benefit</th>
                     <th>Applicability &amp; Basis</th>
                     <th class="num">Monthly (INR)</th>
                     <th class="num">Annual (INR)</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${employerRows
                     .map(
                       (row) => `<tr>
                         <td>${escapeHtml(row.label)}</td>
                         <td class="muted-note">${escapeHtml(row.note)}</td>
                         <td class="num">${row.monthly > 0 ? escapeHtml(formatCurrency(row.monthly)) : '₹0'}</td>
                         <td class="num">${row.annual > 0 ? escapeHtml(formatCurrency(row.annual)) : '₹0'}</td>
                       </tr>`,
                     )
                     .join('')}
                   <tr class="subtotal-row">
                     <td colspan="2">Total Employer Contributions (B)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.totalEmployerContributionsMonthly))}</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.totalEmployerContributionsAnnual))}</td>
                   </tr>
                 </tbody>
               </table>
             </div>

             <div class="keep-block">
               <h3 class="sub-heading">${secCompensation}C. Total Compensation (CTC = A + B)</h3>
               <div class="ctc-summary-grid">
                 <div class="ctc-kpi">
                   <span>Monthly Gross (A)</span>
                   <strong>${escapeHtml(formatCurrency(compensation.monthlyGross))}</strong>
                 </div>
                 <div class="ctc-kpi">
                   <span>Monthly Employer Contrib. (B)</span>
                   <strong>${escapeHtml(formatCurrency(compensation.totalEmployerContributionsMonthly))}</strong>
                 </div>
                 <div class="ctc-kpi ctc-kpi--accent">
                   <span>Monthly CTC (A + B)</span>
                   <strong>${escapeHtml(formatCurrency(compensation.monthlyCtc))}</strong>
                 </div>
               </div>
               <table class="hr-table">
                 <thead>
                   <tr>
                     <th>Total Compensation Summary</th>
                     <th class="num">Monthly (INR)</th>
                     <th class="num">Annual (INR)</th>
                   </tr>
                 </thead>
                 <tbody>
                   <tr>
                     <td>Gross Salary (A)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.monthlyGross))}</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.annualGross))}</td>
                   </tr>
                   <tr>
                     <td>Employer Contributions (B)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.totalEmployerContributionsMonthly))}</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.totalEmployerContributionsAnnual))}</td>
                   </tr>
                   <tr class="highlight-row">
                     <td>Total Cost to Company (CTC = A + B)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.monthlyCtc))}</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.annualCtc))}</td>
                   </tr>
                 </tbody>
               </table>
             </div>

             <div class="keep-block">
               <h3 class="sub-heading">${secCompensation}D. Employee Statutory Deductions &amp; ${secCompensation}E. Estimated Take-Home Salary</h3>
               <table class="hr-table">
                 <thead>
                   <tr>
                     <th>Deduction Component</th>
                     <th>Statutory Rule / Remarks</th>
                     <th class="num">Monthly (INR)</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${deductionRows
                     .map(
                       (row) => `<tr>
                         <td>${escapeHtml(row.label)}</td>
                         <td class="muted-note">${escapeHtml(row.note)}</td>
                         <td class="num">${escapeHtml(row.monthlyDisplay)}</td>
                       </tr>`,
                     )
                     .join('')}
                   <tr class="subtotal-row">
                     <td colspan="2">Total Known Monthly Deductions (D)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.totalDeductionsMonthly))}</td>
                   </tr>
                   <tr class="highlight-row">
                     <td colspan="2">Estimated Net Take-Home Salary (E = A − D)</td>
                     <td class="num">${escapeHtml(formatCurrency(compensation.estimatedTakeHomeMonthly))} / month</td>
                   </tr>
                 </tbody>
               </table>
               <div class="disclaimer-box">
                 <strong>Statutory Note:</strong> Estimated take-home pay reflects Gross Monthly Salary less known statutory deductions applicable as per current Indian and ${escapeHtml(stateName)} regulations. Final net payout in any month may vary based on income tax (TDS) declarations, attendance, overtime, approved incentives, or statutory threshold revisions.
               </div>
             </div>
           </section>`
        : ''
    }

    <!-- Section 3 (Optional): Trainer Commission & Incentives -->
    ${
      config.includeCommission && secCommission != null
        ? `<div class="keep-block">
             <h2 class="section-heading">${secCommission}. Trainer Commission &amp; Performance Incentives</h2>
             <table class="hr-table hr-table--details">
               <tbody>
                 <tr>
                   <td class="key-col">PT Commission Percentage</td>
                   <td><strong>${config.ptCommissionPercentage != null ? `${escapeHtml(config.ptCommissionPercentage)}%` : '[Not Set]'}</strong></td>
                   <td class="key-col">Calculation Basis</td>
                   <td>${placeholderValue(config.commissionCalculationBasis, 'Calculation Basis')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">Eligible PT Package Scope</td>
                   <td colspan="3">${placeholderValue(config.eligiblePackageScope, 'Eligible PT Package Scope')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">GST Exclusion Rules</td>
                   <td colspan="3">${placeholderValue(config.gstExclusionRule, 'GST Exclusion Rules')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">Discount &amp; Refund Adjustments</td>
                   <td colspan="3">${placeholderValue(config.discountRefundRule, 'Discount & Refund Adjustments')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">Commission Payment Cycle</td>
                   <td colspan="3">${placeholderValue(config.commissionPaymentCycle, 'Commission Payment Cycle')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">Monthly Performance Incentives</td>
                   <td colspan="3">${placeholderValue(config.monthlyIncentiveSummary, 'Monthly Performance Incentives')}</td>
                 </tr>
                 <tr>
                   <td class="key-col">Eligibility Conditions</td>
                   <td colspan="3">${placeholderValue(config.commissionEligibilityConditions, 'Eligibility Conditions')}</td>
                 </tr>
               </tbody>
             </table>
           </div>`
        : ''
    }

    <!-- Key Job Responsibilities -->
    <section>
      <h2 class="section-heading">${secResponsibilities}. Key Job Responsibilities (${escapeHtml(config.designation || 'Role')})</h2>
      <ul class="hr-list">
        ${responsibilitiesList.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    </section>

    <!-- General Terms & Conditions -->
    <section>
      <h2 class="section-heading">${secTerms}. General Terms &amp; Conditions</h2>
      <ol class="terms-list">
        ${termsClauses
          .map(
            ([title, body]) =>
              `<li><strong>${escapeHtml(title)}:</strong> ${escapeHtml(body)}</li>`,
          )
          .join('')}
      </ol>
    </section>

    ${
      config.additionalNotes.trim()
        ? `<div class="notes-callout"><strong>Special Terms / Additional Notes:</strong> ${escapeHtml(
            config.additionalNotes.trim(),
          )}</div>`
        : ''
    }

    <!-- Acceptance & Signatures -->
    <section class="acceptance-section">
      <h2 class="section-heading">${secAcceptance}. Acceptance &amp; Signatures</h2>
      <div class="acceptance-declaration">
        Please sign and return a copy of this appointment offer on or before <strong>${escapeHtml(
          validityDateText,
        )}</strong>. By signing below, I, <strong>${placeholderValue(
          trainer.name,
          'Employee Full Name',
        )}</strong>, confirm that I have carefully read, understood, and accepted the designation, compensation structure, job responsibilities, and all terms and conditions of employment stated in this offer letter.
      </div>

      <div class="signature-grid">
        <div class="sig-card">
          <p class="sig-card-title">For ${escapeHtml(config.companyName)}</p>
          <div class="sig-space" aria-label="Employer signature space"></div>
          <p class="sig-detail"><strong>Authorized Signatory:</strong> ${placeholderValue(config.signatoryName, 'Authorized Signatory Name')}</p>
          <p class="sig-detail"><strong>Designation:</strong> ${placeholderValue(config.signatoryTitle, 'Signatory Designation')}</p>
          <p class="sig-date-row">Date: ________________________</p>
        </div>

        <div class="sig-card">
          <p class="sig-card-title">Accepted &amp; Agreed By Employee</p>
          <div class="sig-space" aria-label="Employee signature space"></div>
          <p class="sig-detail"><strong>Employee Name:</strong> ${placeholderValue(trainer.name, 'Employee Full Name')}</p>
          <p class="sig-detail"><strong>Designation:</strong> ${placeholderValue(config.designation, 'Designation')}</p>
          <p class="sig-date-row">Acceptance Date: ________________</p>
        </div>
      </div>
    </section>
  </div>
</body>
</html>`;
};
