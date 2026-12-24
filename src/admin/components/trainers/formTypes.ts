import type { Dayjs } from 'dayjs';
import type {
  BloodGroup,
  CommissionMethod,
  DocumentTypeKey,
  EmploymentLifecycleStatus,
  EmploymentType,
  PfWageBasis,
  RelationshipOption,
  TaxRegime,
  TrainerCommissionCategory,
  TrainerType,
} from '@/types';

export type EmployeeStepId =
  | 'personal'
  | 'employment'
  | 'attendance'
  | 'salary'
  | 'bank'
  | 'statutory'
  | 'documents'
  | 'exit';

export interface EmployeeDocumentFormItem {
  fileName?: string;
  fileUrl?: string;
  documentNumber?: string;
}

export interface EmployeeCustomShiftFormItem {
  startTime?: Dayjs | null;
  endTime?: Dayjs | null;
}

export type EmployeeShiftSlotFormItem = EmployeeCustomShiftFormItem;

export type DaySlotsMap = Partial<Record<number, EmployeeShiftSlotFormItem[]>>;

export interface EmployeeStepperFormValues {
  // Tab 1 — Personal
  firstName: string;
  lastName?: string;
  mobile: string;
  email?: string;
  gender: 'Male' | 'Female' | 'Other';
  dateOfBirth?: Dayjs | null;
  profilePhoto?: string;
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

  // Tab 2 — Employment
  dateOfJoining: Dayjs | null;
  employmentType: EmploymentType;
  employeeType: TrainerType;
  assignedBranchIds: string[];
  designation?: string;
  probationEndDate?: Dayjs | null;

  // Tab 3 — Shift & Attendance
  shiftEffectiveFrom?: Dayjs | null;
  shiftRemarks?: string;
  sameTimingForAllDays?: boolean;
  workingDays?: number[];
  sharedSlots?: EmployeeShiftSlotFormItem[];
  daySlots?: DaySlotsMap;
  overtimeEligible: boolean;
  overtimeHourlyRate?: number | null;
  lateDeductionApplies?: boolean;

  // Tab 4 — Salary
  salary?: {
    grossAmount?: number;
    basic?: number;
    hra?: number;
    conveyance?: number;
    revisionReason?: string;
  };

  // Tab 5 — Bank & Payment
  bank?: {
    accountHolderName?: string;
    accountNumber?: string;
    confirmAccountNumber?: string;
    ifsc?: string;
    bankName?: string;
    bankBranch?: string;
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

  // Tab 7 — Trainer Commission
  trainerCommission?: {
    trainerCategory?: TrainerCommissionCategory;
    ptCommissionPercentage?: number;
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
