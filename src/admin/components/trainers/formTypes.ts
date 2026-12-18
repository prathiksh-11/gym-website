import type { Dayjs } from 'dayjs';
import type {
  AttendanceMode,
  BloodGroup,
  CommissionMethod,
  DocumentTypeKey,
  EmploymentLifecycleStatus,
  EmploymentType,
  LeavePolicyId,
  MaritalStatus,
  PaymentMode,
  PfWageBasis,
  RelationshipOption,
  SalaryTemplateId,
  SalaryType,
  SystemRoleValue,
  TaxRegime,
  TrainerCommissionCategory,
  TrainerType,
  WeekDay,
} from '@/types';

export type EmployeeStepId =
  | 'personal'
  | 'employment'
  | 'attendance'
  | 'salary'
  | 'bank'
  | 'statutory'
  | 'leave'
  | 'commission'
  | 'documents'
  | 'exit';

export interface EmployeeDocumentFormItem {
  fileName?: string;
  fileUrl?: string;
  documentNumber?: string;
  expiryDate?: Dayjs | null;
}

export interface EmployeeNomineeFormItem {
  name?: string;
  relationship?: RelationshipOption;
  dateOfBirth?: Dayjs | null;
  sharePercent?: number;
}

export interface EmployeeStepperFormValues {
  // Tab 1 — Personal
  employeeCode: string;
  firstName: string;
  lastName?: string;
  mobile: string;
  email?: string;
  gender: 'Male' | 'Female' | 'Other';
  dateOfBirth?: Dayjs | null;
  profilePhoto?: string;
  fatherOrSpouseName?: string;
  maritalStatus?: MaritalStatus;
  bloodGroup?: BloodGroup;
  currentAddress?: {
    addressLine?: string;
    city?: string;
    state?: string;
    pinCode?: string;
  };
  permanentSameAsCurrent?: boolean;
  permanentAddress?: {
    addressLine?: string;
    city?: string;
    state?: string;
    pinCode?: string;
  };
  emergencyContact?: {
    name?: string;
    relationship?: RelationshipOption;
    mobile?: string;
  };
  nominees?: EmployeeNomineeFormItem[];

  // Tab 2 — Employment
  dateOfJoining: Dayjs | null;
  employmentType: EmploymentType;
  employeeType: TrainerType;
  systemRole: SystemRoleValue;
  assignedBranchIds: string[];
  primaryBranchId?: string;
  designation?: string;
  specialization?: string;
  reportingManagerId?: string;
  probationEndDate?: Dayjs | null;
  confirmationDate?: Dayjs | null;
  employmentStatus: EmploymentLifecycleStatus;

  // Tab 3 — Shift & Attendance
  shiftId?: string;
  weeklyOff?: WeekDay[];
  attendanceMode: AttendanceMode;
  biometricUserId?: string;
  overtimeEligible: boolean;
  lateDeductionApplies?: boolean;

  // Tab 4 — Salary
  salary?: {
    salaryType?: SalaryType;
    salaryTemplate?: SalaryTemplateId;
    grossAmount?: number;
    basic?: number;
    hra?: number;
    conveyance?: number;
    revisionReason?: string;
  };

  // Tab 5 — Bank & Payment
  bank?: {
    paymentMode?: PaymentMode;
    accountHolderName?: string;
    accountNumber?: string;
    confirmAccountNumber?: string;
    ifsc?: string;
    bankName?: string;
    bankBranch?: string;
    upiId?: string;
  };

  // Tab 6 — Statutory
  statutory?: {
    pan?: string;
    aadhaar?: string;
    pfApplicable: boolean;
    newToPf?: boolean;
    uan?: string;
    pfJoiningDate?: Dayjs | null;
    pfWageBasis?: PfWageBasis;
    pfAccountNumber?: string;
    previousUan?: string;
    esiApplicable: boolean;
    esiIpNumber?: string;
    esiJoiningDate?: Dayjs | null;
    ptApplicable: boolean;
    taxRegime?: TaxRegime;
  };

  // Tab 7 — Leave
  leave?: {
    leavePolicy?: LeavePolicyId;
    openingBalance?: {
      casual?: number;
      sick?: number;
      earned?: number;
    };
  };

  // Tab 8 — Trainer Commission
  trainerCommission?: {
    trainerCategory?: TrainerCommissionCategory;
    commissionMethod?: CommissionMethod;
    commissionValue?: number;
    perSessionPay?: number;
    monthlyTargetType?: 'amount' | 'sessions';
    monthlyTargetValue?: number;
    targetIncentiveType?: 'amount' | 'percentage';
    targetIncentiveValue?: number;
  };

  // Tab 9 — Documents
  documents?: Partial<Record<DocumentTypeKey, EmployeeDocumentFormItem>>;

  // Tab 10 — Exit
  exit?: {
    noticeDate?: Dayjs | null;
    lastWorkingDate?: Dayjs | null;
    exitReason?: string;
    targetStatus?: Extract<EmploymentLifecycleStatus, 'on_notice' | 'inactive'>;
    remarks?: string;
    clearanceAssetsReturned?: boolean;
    clearanceBiometricRevoked?: boolean;
    clearanceFnfSettled?: boolean;
  };
}
