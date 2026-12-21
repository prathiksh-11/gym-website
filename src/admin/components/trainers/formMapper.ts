import dayjs from 'dayjs';
import type { NamePath } from 'antd/es/form/interface';
import {
  EMPLOYEE_DOCUMENT_TYPES,
  resolveTrainerType,
} from '@/constants';
import type {
  DocumentTypeKey,
  EmployeeDocumentItem,
  EmployeeOnboardingProfile,
  EmployeeShiftDay,
  EmployeeShiftSchedule,
  EmployeeShiftSlot,
  Trainer,
  User,
} from '@/types';
import { normalizeMobile } from '@/utils/auth-map';
import {
  SHIFT_DAY_OPTIONS,
  buildSalarySnapshot,
  computePayrollReadiness,
  maskAadhaar,
} from '@/utils/payroll';
import type {
  DaySlotsMap,
  EmployeeDocumentFormItem,
  EmployeeShiftSlotFormItem,
  EmployeeStepId,
  EmployeeStepperFormValues,
} from './formTypes';

const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5, 6];

const buildEmptyDaySlots = (): DaySlotsMap => ({
  0: [],
  1: [],
  2: [],
  3: [],
  4: [],
  5: [],
  6: [],
});

const toFormSlot = (start?: string | null, end?: string | null): EmployeeShiftSlotFormItem => {
  const s = start ? dayjs(start, 'HH:mm') : null;
  const e = end ? dayjs(end, 'HH:mm') : null;
  return {
    startTime: s?.isValid() ? s : null,
    endTime: e?.isValid() ? e : null,
  };
};

const toRawSlots = (items?: EmployeeShiftSlotFormItem[]): EmployeeShiftSlot[] =>
  (items ?? [])
    .slice(0, 3)
    .map((s) => {
      if (!s?.startTime || !s?.endTime) return null;
      return {
        start: dayjs(s.startTime).format('HH:mm'),
        end: dayjs(s.endTime).format('HH:mm'),
      };
    })
    .filter((s): s is EmployeeShiftSlot => Boolean(s));

const toDayjs = (val?: string | null) => {
  if (!val) return null;
  const d = dayjs(val);
  return d.isValid() ? d : null;
};

const toIsoDate = (val?: dayjs.Dayjs | string | null) => {
  if (!val) return undefined;
  const d = dayjs.isDayjs(val) ? val : dayjs(val);
  return d.isValid() ? d.format('YYYY-MM-DD') : undefined;
};

const splitFullName = (record: Trainer): { firstName: string; lastName?: string } => {
  if (record.firstName?.trim()) {
    return {
      firstName: record.firstName.trim(),
      lastName: record.lastName?.trim() || undefined,
    };
  }
  const parts = (record.name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: parts[0] || '', lastName: record.lastName?.trim() || undefined };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
};

export const buildInitialFormValues = ({
  mode,
  editing,
  defaultBranchId,
  currentUser,
}: {
  mode: 'create' | 'edit' | 'exit';
  editing: Trainer | null;
  defaultBranchId?: string;
  currentUser: User | null;
}): {
  values: EmployeeStepperFormValues;
  initialSalarySnapshot?: string;
} => {
  if (mode === 'create' || !editing) {
    const isSuperAdmin =
      currentUser?.role === 'Super Admin' || currentUser?.roleId === 1;
    const adderBranches = [
      ...(currentUser?.branchIds ?? []),
      ...(currentUser?.branchId ? [currentUser.branchId] : []),
    ].map(String);

    let initialBranchIds: string[] = [];
    if (defaultBranchId) {
      if (isSuperAdmin || adderBranches.length === 0 || adderBranches.includes(defaultBranchId)) {
        initialBranchIds = [String(defaultBranchId)];
      }
    } else if (!isSuperAdmin && adderBranches.length === 1) {
      initialBranchIds = [adderBranches[0]];
    }

    const values: EmployeeStepperFormValues = {
      firstName: '',
      lastName: undefined,
      mobile: '',
      email: undefined,
      gender: 'Male',
      dateOfBirth: null,
      profilePhoto: undefined,
      bloodGroup: undefined,
      currentAddress: {},
      permanentSameAsCurrent: false,
      permanentAddress: {},
      emergencyContact: {},
      dateOfJoining: dayjs(),
      employmentType: 'full_time',
      employeeType: 'general_trainer',
      assignedBranchIds: initialBranchIds,
      designation: undefined,
      probationEndDate: null,
      shiftEffectiveFrom: dayjs(),
      shiftRemarks: undefined,
      sameTimingForAllDays: true,
      workingDays: [...DEFAULT_WORKING_DAYS],
      sharedSlots: [{ startTime: null, endTime: null }],
      daySlots: buildEmptyDaySlots(),
      overtimeEligible: true,
      lateDeductionApplies: false,
      salary: {},
      bank: {},
      statutory: {
        pfApplicable: false,
        newToPf: false,
        pfWageBasis: 'capped_15000',
        esiApplicable: false,
        ptApplicable: true,
        taxRegime: 'new',
      },
      trainerCommission: {
        trainerCategory: 'general',
        monthlyTargetType: 'amount',
        targetIncentiveType: 'amount',
      },
      documents: {},
      exit: {
        noticeDate: dayjs(),
        lastWorkingDate: dayjs(),
        targetStatus: 'on_notice',
      },
    };

    return { values };
  }

  const ob = editing.onboarding;
  const { firstName, lastName } = splitFullName(editing);
  const resolvedType =
    resolveTrainerType(editing) ?? editing.trainerType ?? 'general_trainer';

  const branchIds = Array.from(
    new Set(
      (
        ob?.assignedBranchIds ??
        (editing.branchIds?.length
          ? editing.branchIds
          : editing.branchId
            ? [editing.branchId]
            : [])
      ).map(String),
    ),
  );

  const docsMap: Partial<Record<DocumentTypeKey, EmployeeDocumentFormItem>> = {};
  for (const docItem of ob?.documents ?? []) {
    docsMap[docItem.docType] = {
      fileName: docItem.fileName,
      fileUrl: docItem.fileUrl,
      documentNumber: docItem.documentNumber,
    };
  }

  const salaryValues: EmployeeStepperFormValues['salary'] = {
    grossAmount: ob?.salary?.grossAmount,
    basic: ob?.salary?.componentSplit?.basic,
    hra: ob?.salary?.componentSplit?.hra,
    conveyance: ob?.salary?.componentSplit?.conveyance,
    revisionReason: undefined,
  };

  const joiningDayjs = toDayjs(ob?.dateOfJoining) ?? dayjs();
  const daySlots = buildEmptyDaySlots();
  let sameTimingForAllDays = true;
  let workingDays: number[] = [...DEFAULT_WORKING_DAYS];
  let sharedSlots: EmployeeShiftSlotFormItem[] = [{ startTime: null, endTime: null }];

  if (ob?.shiftSchedule && Array.isArray(ob.shiftSchedule.days) && ob.shiftSchedule.days.length > 0) {
    const activeDays: number[] = [];
    const signatures = new Set<string>();

    for (const d of ob.shiftSchedule.days) {
      const dayNum = Number(d.day);
      if (dayNum < 0 || dayNum > 6) continue;
      const slots = (d.slots ?? []).slice(0, 3);
      if (slots.length === 0) continue;
      activeDays.push(dayNum);
      daySlots[dayNum] = slots.map((s) => toFormSlot(s.start, s.end));
      signatures.add(JSON.stringify(slots.map((s) => `${s.start}-${s.end}`)));
    }

    if (activeDays.length > 0) {
      workingDays = activeDays;
      const firstDaySlots = daySlots[activeDays[0]] ?? [];
      sharedSlots =
        firstDaySlots.length > 0
          ? firstDaySlots.map((s) => ({ ...s }))
          : [{ startTime: null, endTime: null }];
      sameTimingForAllDays = signatures.size <= 1;
    }
  } else if (Array.isArray(ob?.customShifts) && ob.customShifts.length > 0) {
    const mappedLegacy = ob.customShifts
      .slice(0, 3)
      .map((s) => toFormSlot(s.startTime, s.endTime))
      .filter((s) => s.startTime && s.endTime);
    if (mappedLegacy.length > 0) {
      sharedSlots = mappedLegacy;
      for (const d of DEFAULT_WORKING_DAYS) {
        daySlots[d] = mappedLegacy.map((s) => ({ ...s }));
      }
    }
  }

  const values: EmployeeStepperFormValues = {
    firstName,
    lastName,
    mobile: normalizeMobile(editing.phone ?? ''),
    email: editing.email || undefined,
    gender:
      editing.gender === 'Female' || editing.gender === 'Other'
        ? editing.gender
        : 'Male',
    dateOfBirth: toDayjs(ob?.dateOfBirth),
    profilePhoto: editing.avatar,
    bloodGroup: ob?.bloodGroup,
    currentAddress: ob?.currentAddress ?? {},
    permanentSameAsCurrent: Boolean(ob?.permanentSameAsCurrent),
    permanentAddress: ob?.permanentAddress ?? {},
    emergencyContact: ob?.emergencyContact ?? {},
    dateOfJoining: joiningDayjs,
    employmentType: ob?.employmentType ?? 'full_time',
    employeeType: resolvedType,
    assignedBranchIds: branchIds,
    designation: ob?.designation,
    probationEndDate: toDayjs(ob?.probationEndDate),
    shiftEffectiveFrom:
      toDayjs(ob?.shiftSchedule?.effectiveFrom) ??
      toDayjs(ob?.shiftEffectiveFrom) ??
      joiningDayjs,
    shiftRemarks: ob?.shiftSchedule?.remarks,
    sameTimingForAllDays,
    workingDays,
    sharedSlots,
    daySlots,
    overtimeEligible: ob?.overtimeEligible ?? true,
    lateDeductionApplies: ob?.lateDeductionApplies ?? false,
    salary: salaryValues,
    bank: {
      accountHolderName: ob?.bank?.accountHolderName,
      accountNumber: ob?.bank?.accountNumber,
      confirmAccountNumber: ob?.bank?.accountNumber,
      ifsc: ob?.bank?.ifsc,
      bankName: ob?.bank?.bankName,
      bankBranch: ob?.bank?.bankBranch,
    },
    statutory: {
      pan: ob?.statutory?.pan,
      aadhaar: ob?.statutory?.aadhaar,
      pfApplicable: ob?.statutory?.pfApplicable ?? false,
      newToPf: ob?.statutory?.newToPf ?? false,
      uan: ob?.statutory?.uan,
      pfJoiningDate: toDayjs(ob?.statutory?.pfJoiningDate),
      pfWageBasis: ob?.statutory?.pfWageBasis ?? 'capped_15000',
      pfAccountNumber: ob?.statutory?.pfAccountNumber,
      previousUan: ob?.statutory?.previousUan,
      esiApplicable: ob?.statutory?.esiApplicable ?? false,
      esiIpNumber: ob?.statutory?.esiIpNumber,
      esiJoiningDate: toDayjs(ob?.statutory?.esiJoiningDate),
      ptApplicable: ob?.statutory?.ptApplicable ?? true,
      taxRegime: ob?.statutory?.taxRegime ?? 'new',
    },
    trainerCommission: {
      trainerCategory:
        ob?.trainerCommission?.trainerCategory ??
        (resolvedType === 'pt_trainer' ? 'personal' : 'general'),
      ptCommissionPercentage: ob?.trainerCommission?.ptCommissionPercentage,
      commissionMethod: ob?.trainerCommission?.commissionMethod,
      commissionValue: ob?.trainerCommission?.commissionValue,
      perSessionPay: ob?.trainerCommission?.perSessionPay,
      monthlyTargetType: ob?.trainerCommission?.monthlyTargetType ?? 'amount',
      monthlyTargetValue: ob?.trainerCommission?.monthlyTargetValue,
      targetIncentiveType: ob?.trainerCommission?.targetIncentiveType ?? 'amount',
      targetIncentiveValue: ob?.trainerCommission?.targetIncentiveValue,
    },
    documents: docsMap,
    exit: {
      noticeDate: toDayjs(ob?.exit?.noticeDate) ?? dayjs(),
      lastWorkingDate: toDayjs(ob?.exit?.lastWorkingDate) ?? dayjs(),
      exitReason: ob?.exit?.exitReason,
      targetStatus: ob?.exit?.targetStatus ?? 'on_notice',
      remarks: ob?.exit?.remarks,
      clearanceAssetsReturned: ob?.exit?.clearanceAssetsReturned ?? false,
      clearanceBiometricRevoked: ob?.exit?.clearanceBiometricRevoked ?? false,
      clearanceFnfSettled: ob?.exit?.clearanceFnfSettled ?? false,
    },
  };

  return {
    values,
    initialSalarySnapshot: buildSalarySnapshot(salaryValues),
  };
};

export const buildOnboardingProfileFromForm = (
  values: Partial<EmployeeStepperFormValues>,
  options: {
    ptState?: string;
    salaryCalculations?: {
      specialAllowance: number;
      monthlyGross: number;
      perDayRate: number;
      perHourRate: number;
      employerPf: number;
      employerEsi: number;
      monthlyCtc: number;
      annualCtc: number;
    };
    storedMaskedAadhaar?: string;
  },
): EmployeeOnboardingProfile => {
  const joiningDateIso = toIsoDate(values.dateOfJoining);
  const documents: EmployeeDocumentItem[] = [];
  for (const docDef of EMPLOYEE_DOCUMENT_TYPES) {
    const entry = values.documents?.[docDef.key];
    if (
      entry?.fileUrl ||
      entry?.fileName ||
      entry?.documentNumber?.trim()
    ) {
      documents.push({
        docType: docDef.key,
        fileName: entry.fileName,
        fileUrl: entry.fileUrl,
        documentNumber: entry.documentNumber?.trim() || undefined,
      });
    }
  }

  const rawAadhaar = values.statutory?.aadhaar?.trim();
  const aadhaarMasked = rawAadhaar
    ? maskAadhaar(rawAadhaar)
    : options.storedMaskedAadhaar;

  const isTrainer =
    values.employeeType === 'pt_trainer' ||
    values.employeeType === 'general_trainer';

  const assignedBranchIds = (values.assignedBranchIds ?? []).map(String);
  const shiftEffectiveFrom = toIsoDate(values.shiftEffectiveFrom) ?? joiningDateIso;
  const sameTiming = values.sameTimingForAllDays ?? true;
  const scheduleDays: EmployeeShiftDay[] = [];

  if (sameTiming) {
    const slots = toRawSlots(values.sharedSlots);
    const activeDays = (values.workingDays ?? []).map(Number).filter((d) => d >= 0 && d <= 6);
    if (slots.length > 0 && activeDays.length > 0) {
      for (const day of activeDays) {
        scheduleDays.push({
          day,
          slots: slots.map((s) => ({ ...s })),
        });
      }
    }
  } else {
    for (const opt of SHIFT_DAY_OPTIONS) {
      const slots = toRawSlots(values.daySlots?.[opt.day]);
      if (slots.length > 0) {
        scheduleDays.push({
          day: opt.day,
          slots,
        });
      }
    }
  }

  scheduleDays.sort((a, b) => a.day - b.day);

  const shiftSchedule: EmployeeShiftSchedule | undefined =
    scheduleDays.length > 0 && shiftEffectiveFrom
      ? {
          effectiveFrom: shiftEffectiveFrom,
          remarks: values.shiftRemarks?.trim() || undefined,
          days: scheduleDays,
        }
      : undefined;

  return {
    firstName: values.firstName?.trim() || undefined,
    lastName: values.lastName?.trim() || undefined,
    dateOfBirth: toIsoDate(values.dateOfBirth),
    bloodGroup: values.bloodGroup,
    currentAddress: values.currentAddress
      ? {
          addressLine: values.currentAddress?.addressLine?.trim() || undefined,
          city: values.currentAddress?.city?.trim() || undefined,
          state: values.currentAddress?.state?.trim() || undefined,
          pinCode: values.currentAddress?.pinCode?.trim() || undefined,
        }
      : undefined,
    permanentSameAsCurrent: Boolean(values.permanentSameAsCurrent),
    permanentAddress: values.permanentSameAsCurrent
      ? {
          addressLine: values.currentAddress?.addressLine?.trim() || undefined,
          city: values.currentAddress?.city?.trim() || undefined,
          state: values.currentAddress?.state?.trim() || undefined,
          pinCode: values.currentAddress?.pinCode?.trim() || undefined,
        }
      : values.permanentAddress
        ? {
            addressLine: values.permanentAddress?.addressLine?.trim() || undefined,
            city: values.permanentAddress?.city?.trim() || undefined,
            state: values.permanentAddress?.state?.trim() || undefined,
            pinCode: values.permanentAddress?.pinCode?.trim() || undefined,
          }
        : undefined,
    emergencyContact: values.emergencyContact
      ? {
          name: values.emergencyContact?.name?.trim() || undefined,
          relationship: values.emergencyContact?.relationship,
          mobile: values.emergencyContact?.mobile
            ? normalizeMobile(values.emergencyContact.mobile)
            : undefined,
        }
      : undefined,
    dateOfJoining: joiningDateIso,
    employmentType: values.employmentType,
    assignedBranchIds,
    primaryBranchId: assignedBranchIds[0] || undefined,
    designation: values.designation?.trim() || undefined,
    probationEndDate: toIsoDate(values.probationEndDate),
    shiftSchedule,
    overtimeEligible: values.overtimeEligible,
    lateDeductionApplies: Boolean(values.lateDeductionApplies),
    salary: values.salary
      ? {
          salaryType: 'monthly',
          grossAmount: values.salary.grossAmount,
          componentSplit: {
            basic: values.salary.basic,
            hra: values.salary.hra,
            conveyance: values.salary.conveyance,
            specialAllowance: options.salaryCalculations?.specialAllowance,
          },
          effectiveFrom: joiningDateIso,
          revisionReason: values.salary.revisionReason?.trim() || undefined,
          monthlyGross: options.salaryCalculations?.monthlyGross,
          perDayRate: options.salaryCalculations?.perDayRate,
          perHourRate: options.salaryCalculations?.perHourRate,
          employerPf: options.salaryCalculations?.employerPf,
          employerEsi: options.salaryCalculations?.employerEsi,
          monthlyCtc: options.salaryCalculations?.monthlyCtc,
          annualCtc: options.salaryCalculations?.annualCtc,
        }
      : undefined,
    bank: values.bank
      ? {
          paymentMode:
            values.bank.accountHolderName?.trim() ||
            values.bank.accountNumber?.trim() ||
            values.bank.ifsc?.trim()
              ? 'bank_transfer'
              : undefined,
          accountHolderName: values.bank.accountHolderName?.trim() || undefined,
          accountNumber: values.bank.accountNumber?.trim() || undefined,
          ifsc: values.bank.ifsc?.trim().toUpperCase() || undefined,
          bankName: values.bank.bankName,
          bankBranch: values.bank.bankBranch,
        }
      : undefined,
    statutory: values.statutory
      ? {
          pan: values.statutory.pan?.trim().toUpperCase() || undefined,
          aadhaar: rawAadhaar || undefined,
          aadhaarMasked,
          pfApplicable: Boolean(values.statutory.pfApplicable),
          newToPf: Boolean(values.statutory.newToPf),
          uan: values.statutory.newToPf
            ? undefined
            : values.statutory.uan?.trim() || undefined,
          pfJoiningDate: toIsoDate(values.statutory.pfJoiningDate),
          pfWageBasis: values.statutory.pfWageBasis,
          pfAccountNumber: values.statutory.pfAccountNumber?.trim() || undefined,
          previousUan: values.statutory.previousUan?.trim() || undefined,
          esiApplicable: Boolean(values.statutory.esiApplicable),
          esiIpNumber: values.statutory.esiIpNumber?.trim() || undefined,
          esiJoiningDate: toIsoDate(values.statutory.esiJoiningDate),
          ptApplicable: Boolean(values.statutory.ptApplicable),
          ptState: options.ptState,
          taxRegime: values.statutory.taxRegime ?? 'new',
        }
      : undefined,
    trainerCommission: isTrainer
      ? {
          trainerCategory: values.trainerCommission?.trainerCategory,
          ptCommissionPercentage: values.trainerCommission?.ptCommissionPercentage,
          commissionMethod: values.trainerCommission?.commissionMethod,
          commissionValue: values.trainerCommission?.commissionValue,
          perSessionPay: values.trainerCommission?.perSessionPay,
          monthlyTargetType: values.trainerCommission?.monthlyTargetType,
          monthlyTargetValue: values.trainerCommission?.monthlyTargetValue,
          targetIncentiveType: values.trainerCommission?.targetIncentiveType,
          targetIncentiveValue: values.trainerCommission?.targetIncentiveValue,
        }
      : undefined,
    documents,
  };
};

export const getStepFieldPaths = (stepId: EmployeeStepId): NamePath[] => {
  switch (stepId) {
    case 'personal':
      return [
        'firstName',
        'lastName',
        'mobile',
        'email',
        'gender',
        'dateOfBirth',
        'profilePhoto',
        'bloodGroup',
        ['currentAddress', 'addressLine'],
        ['currentAddress', 'city'],
        ['currentAddress', 'state'],
        ['currentAddress', 'pinCode'],
        ['permanentAddress', 'addressLine'],
        ['permanentAddress', 'city'],
        ['permanentAddress', 'state'],
        ['permanentAddress', 'pinCode'],
        ['emergencyContact', 'name'],
        ['emergencyContact', 'relationship'],
        ['emergencyContact', 'mobile'],
      ];
    case 'employment':
      return [
        'dateOfJoining',
        'employmentType',
        'employeeType',
        'assignedBranchIds',
        'designation',
        'probationEndDate',
      ];
    case 'attendance':
      return [
        'shiftEffectiveFrom',
        'shiftRemarks',
        'sameTimingForAllDays',
        'workingDays',
        'sharedSlots',
        ['sharedSlots', 0, 'startTime'],
        ['sharedSlots', 0, 'endTime'],
        ['sharedSlots', 1, 'startTime'],
        ['sharedSlots', 1, 'endTime'],
        ['sharedSlots', 2, 'startTime'],
        ['sharedSlots', 2, 'endTime'],
        'daySlots',
        ...SHIFT_DAY_OPTIONS.flatMap((d) => [
          ['daySlots', d.day, 0, 'startTime'] as NamePath,
          ['daySlots', d.day, 0, 'endTime'] as NamePath,
          ['daySlots', d.day, 1, 'startTime'] as NamePath,
          ['daySlots', d.day, 1, 'endTime'] as NamePath,
          ['daySlots', d.day, 2, 'startTime'] as NamePath,
          ['daySlots', d.day, 2, 'endTime'] as NamePath,
        ]),
        'overtimeEligible',
        'lateDeductionApplies',
      ];
    case 'salary':
      return [
        ['salary', 'grossAmount'],
        ['salary', 'basic'],
        ['salary', 'hra'],
        ['salary', 'conveyance'],
        ['salary', 'revisionReason'],
      ];
    case 'bank':
      return [
        ['bank', 'accountHolderName'],
        ['bank', 'accountNumber'],
        ['bank', 'confirmAccountNumber'],
        ['bank', 'ifsc'],
        ['bank', 'bankName'],
        ['bank', 'bankBranch'],
      ];
    case 'statutory':
      return [
        ['statutory', 'pan'],
        ['statutory', 'aadhaar'],
        ['statutory', 'pfApplicable'],
        ['statutory', 'uan'],
        ['statutory', 'pfJoiningDate'],
        ['statutory', 'pfWageBasis'],
        ['statutory', 'pfAccountNumber'],
        ['statutory', 'previousUan'],
        ['statutory', 'esiApplicable'],
        ['statutory', 'esiIpNumber'],
        ['statutory', 'esiJoiningDate'],
        ['statutory', 'ptApplicable'],
        ['statutory', 'taxRegime'],
      ];
    case 'commission':
      return [
        ['trainerCommission', 'trainerCategory'],
        ['trainerCommission', 'ptCommissionPercentage'],
        ['trainerCommission', 'commissionMethod'],
        ['trainerCommission', 'commissionValue'],
        ['trainerCommission', 'perSessionPay'],
        ['trainerCommission', 'monthlyTargetValue'],
        ['trainerCommission', 'targetIncentiveValue'],
      ];
    case 'documents':
      return EMPLOYEE_DOCUMENT_TYPES.map(
        (d) => ['documents', d.key, 'documentNumber'] as NamePath,
      );
    case 'exit':
      return [
        ['exit', 'noticeDate'],
        ['exit', 'lastWorkingDate'],
        ['exit', 'exitReason'],
        ['exit', 'targetStatus'],
        ['exit', 'remarks'],
      ];
  }
};

export const mapErrorNameToStepId = (namePath: (string | number)[]): EmployeeStepId => {
  const root = String(namePath[0] ?? '');
  if (
    [
      'firstName',
      'lastName',
      'mobile',
      'email',
      'gender',
      'dateOfBirth',
      'profilePhoto',
      'bloodGroup',
      'currentAddress',
      'permanentSameAsCurrent',
      'permanentAddress',
      'emergencyContact',
    ].includes(root)
  ) {
    return 'personal';
  }
  if (
    [
      'dateOfJoining',
      'employmentType',
      'employeeType',
      'assignedBranchIds',
      'designation',
      'probationEndDate',
    ].includes(root)
  ) {
    return 'employment';
  }
  if (
    [
      'shiftEffectiveFrom',
      'shiftRemarks',
      'sameTimingForAllDays',
      'workingDays',
      'sharedSlots',
      'daySlots',
      'overtimeEligible',
      'lateDeductionApplies',
    ].includes(root)
  ) {
    return 'attendance';
  }
  if (root === 'salary') return 'salary';
  if (root === 'bank') return 'bank';
  if (root === 'statutory') return 'statutory';
  if (root === 'trainerCommission') return 'commission';
  if (root === 'documents') return 'documents';
  if (root === 'exit') return 'exit';
  return 'personal';
};

export const computeFormPayrollSummary = (
  values: EmployeeStepperFormValues | undefined,
  includeSalary: boolean,
) => {
  if (!values) {
    return { isReady: false, missingFields: [] };
  }
  const onboarding = buildOnboardingProfileFromForm(values, {});
  return computePayrollReadiness(onboarding, {
    includeSalary,
    tdsInScope: true,
  });
};
