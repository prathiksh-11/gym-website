import dayjs from 'dayjs';
import { SALARY_TEMPLATES } from '@/constants';
import type {
  Branch,
  EmployeeOnboardingProfile,
  MissingPayrollField,
  PayrollReadinessResult,
  PfWageBasis,
  SalaryTemplateId,
  SalaryType,
  Trainer,
} from '@/types';

const WORKING_DAYS_PER_MONTH = 26;
const WORKING_HOURS_PER_DAY = 8;
const EMPLOYER_PF_RATE = 0.12;
const PF_WAGE_CAP = 15000;
const EMPLOYER_ESI_RATE = 0.0325;
export const ESI_GROSS_THRESHOLD = 21000;

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
export const MOBILE_10_REGEX = /^\d{10}$/;
export const PIN_6_REGEX = /^\d{6}$/;
export const AADHAAR_12_REGEX = /^\d{12}$/;
export const UAN_12_REGEX = /^\d{12}$/;

/** Generate sequential preview employee code such as EMP-0001. */
export const generateNextEmployeeCode = (trainers: Trainer[]): string => {
  let maxNumber = 0;
  for (const t of trainers) {
    const code = t.employeeCode || t.onboarding?.employeeCode || '';
    const match = code.match(/EMP-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNumber) maxNumber = n;
    } else if (/^\d+$/.test(t.id)) {
      const n = parseInt(t.id, 10);
      if (Number.isFinite(n) && n > maxNumber) maxNumber = n;
    }
  }
  return `EMP-${String(maxNumber + 1).padStart(4, '0')}`;
};

/** Returns true if DOB corresponds to age >= 18 as of today. */
export const isAtLeast18YearsOld = (dob: dayjs.Dayjs | string | null | undefined): boolean => {
  if (!dob) return false;
  const parsed = dayjs.isDayjs(dob) ? dob : dayjs(dob);
  if (!parsed.isValid()) return false;
  return !parsed.isAfter(dayjs().subtract(18, 'year'), 'day');
};

/** Masks a 12-digit Aadhaar or existing masked value as XXXX-XXXX-1234. */
export const maskAadhaar = (value?: string | null): string => {
  if (!value) return '';
  const digits = value.replace(/\D/g, '');
  if (digits.length >= 4) {
    return `XXXX-XXXX-${digits.slice(-4)}`;
  }
  return value;
};

/** Infers Indian state from a branch's address, city, location, or name. */
export const inferStateFromBranch = (branch?: Partial<Branch> | null): string => {
  if (!branch) return 'Karnataka';
  const haystack = [branch.address, branch.city, branch.location, branch.name]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const stateMatchers: Array<[RegExp, string]> = [
    [/(karnataka|bengaluru|bangalore|btm|jp nagar|jayanagar|indiranagar|koramangala|kasavanahalli|sarjapur|vijayanagar|arekere|akshayanagar|wilson garden|bellandur|whitefield|mysore)/i, 'Karnataka'],
    [/(maharashtra|mumbai|pune|thane|nagpur|nashik)/i, 'Maharashtra'],
    [/(tamil nadu|chennai|coimbatore|madurai)/i, 'Tamil Nadu'],
    [/(telangana|hyderabad|secunderabad)/i, 'Telangana'],
    [/(andhra pradesh|visakhapatnam|vijayawada)/i, 'Andhra Pradesh'],
    [/(kerala|kochi|trivandrum|kozhikode)/i, 'Kerala'],
    [/(delhi|new delhi|ncr)/i, 'Delhi'],
    [/(haryana|gurugram|gurgaon|faridabad)/i, 'Haryana'],
    [/(uttar pradesh|noida|lucknow|kanpur)/i, 'Uttar Pradesh'],
    [/(gujarat|ahmedabad|surat|vadodara)/i, 'Gujarat'],
    [/(west bengal|kolkata)/i, 'West Bengal'],
    [/(rajasthan|jaipur|udaipur)/i, 'Rajasthan'],
  ];

  for (const [pattern, state] of stateMatchers) {
    if (pattern.test(haystack)) return state;
  }

  return 'Karnataka';
};

/** Computes component split percentages from a selected salary template. */
export const applySalaryTemplate = (
  grossAmount: number,
  templateId: SalaryTemplateId,
) => {
  const safeGross = Math.max(0, Number(grossAmount) || 0);
  const template =
    SALARY_TEMPLATES.find((t) => t.value === templateId) ?? SALARY_TEMPLATES[0];

  const basic = Math.round((safeGross * template.basicPct) / 100);
  const hra = Math.round((safeGross * template.hraPct) / 100);
  const conveyance = Math.round((safeGross * template.conveyancePct) / 100);
  const specialAllowance = Math.max(0, safeGross - basic - hra - conveyance);

  return { basic, hra, conveyance, specialAllowance };
};

export interface SalaryCalculationInput {
  salaryType?: SalaryType;
  grossAmount?: number;
  basic?: number;
  hra?: number;
  conveyance?: number;
  pfApplicable?: boolean;
  pfWageBasis?: PfWageBasis;
  esiApplicable?: boolean;
}

export interface SalaryCalculationOutput {
  enteredGross: number;
  monthlyGross: number;
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  isSplitOverflow: boolean;
  perDayRate: number;
  perHourRate: number;
  employerPf: number;
  employerEsi: number;
  monthlyCtc: number;
  annualCtc: number;
}

/** Calculates special allowance balance, per-day/hour rates, employer PF/ESI, and CTC. */
export const calculateSalarySummary = (
  input: SalaryCalculationInput,
): SalaryCalculationOutput => {
  const salaryType = input.salaryType ?? 'monthly';
  const enteredGross = Math.max(0, Number(input.grossAmount) || 0);

  const monthlyGross =
    salaryType === 'daily'
      ? Math.round(enteredGross * WORKING_DAYS_PER_MONTH)
      : salaryType === 'hourly'
        ? Math.round(enteredGross * WORKING_HOURS_PER_DAY * WORKING_DAYS_PER_MONTH)
        : enteredGross;

  const basic = Math.max(0, Number(input.basic) || 0);
  const hra = Math.max(0, Number(input.hra) || 0);
  const conveyance = Math.max(0, Number(input.conveyance) || 0);
  const fixedSum = basic + hra + conveyance;
  const isSplitOverflow = enteredGross > 0 && fixedSum > enteredGross;
  const specialAllowance = Math.max(0, enteredGross - fixedSum);

  const perDayRate =
    salaryType === 'daily'
      ? enteredGross
      : salaryType === 'hourly'
        ? enteredGross * WORKING_HOURS_PER_DAY
        : Number((monthlyGross / WORKING_DAYS_PER_MONTH).toFixed(2));

  const perHourRate =
    salaryType === 'hourly'
      ? enteredGross
      : Number((perDayRate / WORKING_HOURS_PER_DAY).toFixed(2));

  const monthlyBasic =
    salaryType === 'daily'
      ? basic * WORKING_DAYS_PER_MONTH
      : salaryType === 'hourly'
        ? basic * WORKING_HOURS_PER_DAY * WORKING_DAYS_PER_MONTH
        : basic;

  const pfWage =
    (input.pfWageBasis ?? 'capped_15000') === 'capped_15000'
      ? Math.min(monthlyBasic, PF_WAGE_CAP)
      : monthlyBasic;

  const employerPf = input.pfApplicable
    ? Math.round(pfWage * EMPLOYER_PF_RATE)
    : 0;

  const employerEsi = input.esiApplicable
    ? Math.round(monthlyGross * EMPLOYER_ESI_RATE)
    : 0;

  const monthlyCtc = Math.round(monthlyGross + employerPf + employerEsi);
  const annualCtc = monthlyCtc * 12;

  return {
    enteredGross,
    monthlyGross,
    basic,
    hra,
    conveyance,
    specialAllowance,
    isSplitOverflow,
    perDayRate,
    perHourRate,
    employerPf,
    employerEsi,
    monthlyCtc,
    annualCtc,
  };
};

const BANK_PREFIX_FALLBACK: Record<string, string> = {
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  SBIN: 'State Bank of India',
  AXIS: 'Axis Bank',
  UTIB: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
  PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda',
  CNRB: 'Canara Bank',
  IDFB: 'IDFC First Bank',
  YESB: 'Yes Bank',
  INDB: 'IndusInd Bank',
  UBIN: 'Union Bank of India',
  BKID: 'Bank of India',
  IOBA: 'Indian Overseas Bank',
  IDIB: 'Indian Bank',
  FDRL: 'Federal Bank',
  RATN: 'RBL Bank',
};

export interface IfscLookupResult {
  bankName: string;
  bankBranch: string;
  source: 'razorpay' | 'fallback';
}

/** Looks up bank name and branch from IFSC via Razorpay IFSC API with offline prefix fallback. */
export const lookupBankByIfsc = async (
  rawIfsc: string,
  signal?: AbortSignal,
): Promise<IfscLookupResult | null> => {
  const ifsc = rawIfsc.trim().toUpperCase();
  if (!IFSC_REGEX.test(ifsc)) return null;

  try {
    const response = await fetch(`https://ifsc.razorpay.com/${ifsc}`, { signal });
    if (response.ok) {
      const data = (await response.json()) as {
        BANK?: string;
        BRANCH?: string;
        CITY?: string;
      };
      if (data.BANK) {
        const branchLabel = [data.BRANCH, data.CITY].filter(Boolean).join(', ');
        return {
          bankName: data.BANK,
          bankBranch: branchLabel || 'Main Branch',
          source: 'razorpay',
        };
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }

  const prefix = ifsc.slice(0, 4);
  if (BANK_PREFIX_FALLBACK[prefix]) {
    return {
      bankName: BANK_PREFIX_FALLBACK[prefix],
      bankBranch: `Branch (${ifsc.slice(-6)})`,
      source: 'fallback',
    };
  }

  return null;
};

export const buildSalarySnapshot = (salary?: {
  salaryType?: SalaryType;
  salaryTemplate?: SalaryTemplateId;
  grossAmount?: number;
  basic?: number;
  hra?: number;
  conveyance?: number;
}): string =>
  JSON.stringify({
    salaryType: salary?.salaryType ?? null,
    salaryTemplate: salary?.salaryTemplate ?? null,
    grossAmount: Number(salary?.grossAmount ?? 0),
    basic: Number(salary?.basic ?? 0),
    hra: Number(salary?.hra ?? 0),
    conveyance: Number(salary?.conveyance ?? 0),
  });

/**
 * Evaluates all "Before payroll" and conditional "Before payroll" rules.
 * Missing fields here NEVER block saving an employee, but mark them as "Profile incomplete"
 * so they are skipped in payroll until filled.
 */
export const computePayrollReadiness = (
  profile?: EmployeeOnboardingProfile | null,
  options?: { includeSalary?: boolean; tdsInScope?: boolean },
): PayrollReadinessResult => {
  const p = profile ?? {};
  const includeSalary = options?.includeSalary ?? true;
  const tdsInScope = options?.tdsInScope ?? true;
  const missingFields: MissingPayrollField[] = [];

  const pushMissing = (
    stepKey: string,
    stepTitle: string,
    field: string,
    label: string,
  ) => {
    missingFields.push({ stepKey, stepTitle, field, label });
  };

  // Tab 1 — Personal (Before payroll)
  if (!p.dateOfBirth) {
    pushMissing('personal', 'Personal', 'dateOfBirth', 'Date of birth (18+)');
  }
  if ((p.statutory?.pfApplicable || p.statutory?.esiApplicable) && !p.fatherOrSpouseName?.trim()) {
    pushMissing('personal', 'Personal', 'fatherOrSpouseName', "Father's / spouse's name (PF/ESI)");
  }
  const addr = p.currentAddress;
  if (
    !addr?.addressLine?.trim() ||
    !addr?.city?.trim() ||
    !addr?.state?.trim() ||
    !addr?.pinCode?.trim()
  ) {
    pushMissing('personal', 'Personal', 'currentAddress', 'Current address (line, city, state, PIN)');
  }
  const ec = p.emergencyContact;
  if (!ec?.name?.trim() || !ec?.relationship || !ec?.mobile?.trim()) {
    pushMissing('personal', 'Personal', 'emergencyContact', 'Emergency contact (name, relationship, mobile)');
  }
  if (p.statutory?.pfApplicable) {
    const nominees = p.nominees ?? [];
    const totalShare = nominees.reduce((sum, n) => sum + (Number(n?.sharePercent) || 0), 0);
    if (nominees.length === 0 || Math.round(totalShare) !== 100) {
      pushMissing('personal', 'Personal', 'nominees', 'PF Nominee(s) totaling 100%');
    }
  }

  // Tab 3 — Shift & Attendance (Before payroll)
  if (!p.shiftId) {
    pushMissing('attendance', 'Shift & Attendance', 'shiftId', 'Assigned shift');
  }
  if (!p.weeklyOff || p.weeklyOff.length === 0) {
    pushMissing('attendance', 'Shift & Attendance', 'weeklyOff', 'Weekly off');
  }

  // Tab 4 — Salary (Before payroll, if applicable / visible)
  if (includeSalary) {
    if (!p.salary?.salaryType) {
      pushMissing('salary', 'Salary', 'salaryType', 'Salary type');
    }
    if (!p.salary?.salaryTemplate) {
      pushMissing('salary', 'Salary', 'salaryTemplate', 'Salary template');
    }
    if (!p.salary?.grossAmount || Number(p.salary.grossAmount) <= 0) {
      pushMissing('salary', 'Salary', 'grossAmount', 'Monthly gross / rate');
    }
  }

  // Tab 5 — Bank & Payment (Before payroll)
  if (!p.bank?.paymentMode) {
    pushMissing('bank', 'Bank & Payment', 'paymentMode', 'Payment mode');
  } else if (p.bank.paymentMode === 'bank_transfer') {
    if (
      !p.bank.accountHolderName?.trim() ||
      !p.bank.accountNumber?.trim() ||
      !p.bank.ifsc?.trim()
    ) {
      pushMissing('bank', 'Bank & Payment', 'bankDetails', 'Bank account holder, number, and IFSC');
    }
  } else if (p.bank.paymentMode === 'upi' && !p.bank.upiId?.trim()) {
    pushMissing('bank', 'Bank & Payment', 'upiId', 'UPI ID');
  }

  // Tab 6 — Statutory (Before payroll if TDS is in scope)
  if (tdsInScope && !p.statutory?.pan?.trim()) {
    pushMissing('statutory', 'Statutory', 'pan', 'PAN (for TDS)');
  }

  // Tab 7 — Leave (Before payroll)
  if (!p.leave?.leavePolicy) {
    pushMissing('leave', 'Leave', 'leavePolicy', 'Leave policy');
  }

  return {
    isReady: missingFields.length === 0,
    missingFields,
  };
};
