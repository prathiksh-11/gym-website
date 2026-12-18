import dayjs from 'dayjs';
import type { NamePath } from 'antd/es/form/interface';
import {
  EMPLOYEE_DOCUMENT_TYPES,
  SYSTEM_ROLE_OPTIONS,
  resolveTrainerType,
} from '@/constants';
import type {
  DocumentTypeKey,
  EmployeeDocumentItem,
  EmployeeOnboardingProfile,
  SystemRoleValue,
  Trainer,
  User,
} from '@/types';
import { normalizeMobile } from '@/utils/auth-map';
import {
  buildSalarySnapshot,
  computePayrollReadiness,
  generateNextEmployeeCode,
  maskAadhaar,
} from '@/utils/payroll';
import type {
  EmployeeDocumentFormItem,
  EmployeeStepId,
  EmployeeStepperFormValues,
} from './formTypes';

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

const inferSystemRole = (record: Trainer): SystemRoleValue => {
  if (record.onboarding?.systemRole) return record.onboarding.systemRole;
  if (record.roleId === 1) return 'super_admin';
  if (record.roleId === 2) return 'admin';
  if (record.roleId === 3) return 'manager';
  const rName = (record.roleName ?? '').toLowerCase();
  if (rName.includes('super')) return 'super_admin';
  if (rName === 'admin') return 'admin';
  if (rName.includes('manager')) return 'manager';
  return 'employee';
};

export const buildInitialFormValues = ({
  mode,
  editing,
  existingTrainers,
  defaultBranchId,
  currentUser,
}: {
  mode: 'create' | 'edit' | 'exit';
  editing: Trainer | null;
  existingTrainers: Trainer[];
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
      employeeCode: generateNextEmployeeCode(existingTrainers),
      firstName: '',
      lastName: undefined,
      mobile: '',
      email: undefined,
      gender: 'Male',
      dateOfBirth: null,
      profilePhoto: undefined,
      fatherOrSpouseName: undefined,
      maritalStatus: undefined,
      bloodGroup: undefined,
      currentAddress: {},
      permanentSameAsCurrent: false,
      permanentAddress: {},
      emergencyContact: {},
      nominees: [],
      dateOfJoining: dayjs(),
      employmentType: 'full_time',
      employeeType: 'general_trainer',
      systemRole: 'employee',
      assignedBranchIds: initialBranchIds,
      primaryBranchId: initialBranchIds[0],
      designation: undefined,
      specialization: undefined,
      reportingManagerId: undefined,
      probationEndDate: null,
      confirmationDate: null,
      employmentStatus: 'active',
      shiftId: undefined,
      weeklyOff: ['Sunday'],
      attendanceMode: 'mobile_app',
      biometricUserId: undefined,
      overtimeEligible: true,
      lateDeductionApplies: false,
      salary: {
        salaryType: 'monthly',
        salaryTemplate: 'standard',
      },
      bank: {},
      statutory: {
        pfApplicable: false,
        newToPf: false,
        pfWageBasis: 'capped_15000',
        esiApplicable: false,
        ptApplicable: true,
        taxRegime: 'new',
      },
      leave: {
        openingBalance: {},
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
  const primaryBranchId =
    ob?.primaryBranchId ?? editing.primaryBranchId ?? branchIds[0];

  const docsMap: Partial<Record<DocumentTypeKey, EmployeeDocumentFormItem>> = {};
  for (const docItem of ob?.documents ?? []) {
    docsMap[docItem.docType] = {
      fileName: docItem.fileName,
      fileUrl: docItem.fileUrl,
      documentNumber: docItem.documentNumber,
      expiryDate: toDayjs(docItem.expiryDate),
    };
  }

  const salaryValues: EmployeeStepperFormValues['salary'] = {
    salaryType: ob?.salary?.salaryType ?? 'monthly',
    salaryTemplate: ob?.salary?.salaryTemplate ?? 'standard',
    grossAmount: ob?.salary?.grossAmount,
    basic: ob?.salary?.componentSplit?.basic,
    hra: ob?.salary?.componentSplit?.hra,
    conveyance: ob?.salary?.componentSplit?.conveyance,
    revisionReason: undefined,
  };

  const values: EmployeeStepperFormValues = {
    employeeCode:
      editing.employeeCode ??
      ob?.employeeCode ??
      `EMP-${String(editing.id).padStart(4, '0')}`,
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
    fatherOrSpouseName: ob?.fatherOrSpouseName,
    maritalStatus: ob?.maritalStatus,
    bloodGroup: ob?.bloodGroup,
    currentAddress: ob?.currentAddress ?? {},
    permanentSameAsCurrent: Boolean(ob?.permanentSameAsCurrent),
    permanentAddress: ob?.permanentAddress ?? {},
    emergencyContact: ob?.emergencyContact ?? {},
    nominees: (ob?.nominees ?? []).map((n) => ({
      name: n.name,
      relationship: n.relationship,
      dateOfBirth: toDayjs(n.dateOfBirth),
      sharePercent: n.sharePercent,
    })),
    dateOfJoining: toDayjs(ob?.dateOfJoining) ?? dayjs(),
    employmentType: ob?.employmentType ?? 'full_time',
    employeeType: resolvedType,
    systemRole: inferSystemRole(editing),
    assignedBranchIds: branchIds,
    primaryBranchId,
    designation: ob?.designation,
    specialization: editing.description ?? editing.specialization ?? '',
    reportingManagerId: ob?.reportingManagerId,
    probationEndDate: toDayjs(ob?.probationEndDate),
    confirmationDate: toDayjs(ob?.confirmationDate),
    employmentStatus:
      ob?.employmentStatus ??
      editing.employmentStatus ??
      (editing.status === 'inactive' ? 'inactive' : 'active'),
    shiftId: ob?.shiftId,
    weeklyOff: ob?.weeklyOff?.length ? ob.weeklyOff : ['Sunday'],
    attendanceMode: ob?.attendanceMode ?? 'mobile_app',
    biometricUserId: ob?.biometricUserId,
    overtimeEligible: ob?.overtimeEligible ?? true,
    lateDeductionApplies: ob?.lateDeductionApplies ?? false,
    salary: salaryValues,
    bank: {
      paymentMode: ob?.bank?.paymentMode,
      accountHolderName: ob?.bank?.accountHolderName,
      accountNumber: ob?.bank?.accountNumber,
      confirmAccountNumber: ob?.bank?.accountNumber,
      ifsc: ob?.bank?.ifsc,
      bankName: ob?.bank?.bankName,
      bankBranch: ob?.bank?.bankBranch,
      upiId: ob?.bank?.upiId,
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
    leave: {
      leavePolicy: ob?.leave?.leavePolicy,
      openingBalance: ob?.leave?.openingBalance ?? {},
    },
    trainerCommission: {
      trainerCategory:
        ob?.trainerCommission?.trainerCategory ??
        (resolvedType === 'pt_trainer' ? 'personal' : 'general'),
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
      entry?.documentNumber?.trim() ||
      entry?.expiryDate
    ) {
      documents.push({
        docType: docDef.key,
        fileName: entry.fileName,
        fileUrl: entry.fileUrl,
        documentNumber: entry.documentNumber?.trim() || undefined,
        expiryDate: toIsoDate(entry.expiryDate),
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

  return {
    employeeCode: values.employeeCode,
    firstName: values.firstName?.trim() || undefined,
    lastName: values.lastName?.trim() || undefined,
    dateOfBirth: toIsoDate(values.dateOfBirth),
    fatherOrSpouseName: values.fatherOrSpouseName?.trim() || undefined,
    maritalStatus: values.maritalStatus,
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
    nominees: (values.nominees ?? [])
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .map((n) => ({
        name: n.name?.trim(),
        relationship: n.relationship,
        dateOfBirth: toIsoDate(n.dateOfBirth),
        sharePercent: n.sharePercent != null ? Number(n.sharePercent) : undefined,
      })),
    dateOfJoining: joiningDateIso,
    employmentType: values.employmentType,
    systemRole: values.systemRole,
    assignedBranchIds: (values.assignedBranchIds ?? []).map(String),
    primaryBranchId: values.primaryBranchId ? String(values.primaryBranchId) : undefined,
    designation: values.designation?.trim() || undefined,
    reportingManagerId: values.reportingManagerId || undefined,
    probationEndDate: toIsoDate(values.probationEndDate),
    confirmationDate: toIsoDate(values.confirmationDate),
    employmentStatus: values.employmentStatus ?? 'active',
    shiftId: values.shiftId,
    weeklyOff: values.weeklyOff,
    shiftEffectiveFrom: joiningDateIso,
    attendanceMode: values.attendanceMode,
    biometricUserId:
      values.attendanceMode === 'biometric' || values.attendanceMode === 'both'
        ? values.biometricUserId?.trim() || undefined
        : undefined,
    overtimeEligible: values.overtimeEligible,
    lateDeductionApplies: Boolean(values.lateDeductionApplies),
    salary: values.salary
      ? {
          salaryType: values.salary.salaryType,
          salaryTemplate: values.salary.salaryTemplate,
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
          paymentMode: values.bank.paymentMode,
          accountHolderName: values.bank.accountHolderName?.trim() || undefined,
          accountNumber: values.bank.accountNumber?.trim() || undefined,
          ifsc: values.bank.ifsc?.trim().toUpperCase() || undefined,
          bankName: values.bank.bankName,
          bankBranch: values.bank.bankBranch,
          upiId: values.bank.upiId?.trim() || undefined,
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
    leave: values.leave
      ? {
          leavePolicy: values.leave.leavePolicy,
          openingBalance: values.leave.openingBalance,
        }
      : undefined,
    trainerCommission: isTrainer
      ? {
          trainerCategory: values.trainerCommission?.trainerCategory,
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

export const mapSystemRoleToRoleId = (systemRole?: SystemRoleValue): number => {
  const match = SYSTEM_ROLE_OPTIONS.find((r) => r.value === systemRole);
  return match?.roleId ?? 4;
};

export const getStepFieldPaths = (
  stepId: EmployeeStepId,
  nomineeCount: number,
): NamePath[] => {
  switch (stepId) {
    case 'personal': {
      const base: NamePath[] = [
        'employeeCode',
        'firstName',
        'lastName',
        'mobile',
        'email',
        'gender',
        'dateOfBirth',
        'profilePhoto',
        'fatherOrSpouseName',
        'maritalStatus',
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
        'nominees',
      ];
      for (let i = 0; i < nomineeCount; i += 1) {
        base.push(
          ['nominees', i, 'name'],
          ['nominees', i, 'relationship'],
          ['nominees', i, 'dateOfBirth'],
          ['nominees', i, 'sharePercent'],
        );
      }
      return base;
    }
    case 'employment':
      return [
        'dateOfJoining',
        'employmentType',
        'employeeType',
        'systemRole',
        'assignedBranchIds',
        'primaryBranchId',
        'designation',
        'specialization',
        'reportingManagerId',
        'probationEndDate',
        'confirmationDate',
      ];
    case 'attendance':
      return [
        'shiftId',
        'weeklyOff',
        'attendanceMode',
        'biometricUserId',
        'overtimeEligible',
        'lateDeductionApplies',
      ];
    case 'salary':
      return [
        ['salary', 'salaryType'],
        ['salary', 'salaryTemplate'],
        ['salary', 'grossAmount'],
        ['salary', 'basic'],
        ['salary', 'hra'],
        ['salary', 'conveyance'],
        ['salary', 'revisionReason'],
      ];
    case 'bank':
      return [
        ['bank', 'paymentMode'],
        ['bank', 'accountHolderName'],
        ['bank', 'accountNumber'],
        ['bank', 'confirmAccountNumber'],
        ['bank', 'ifsc'],
        ['bank', 'upiId'],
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
    case 'leave':
      return [
        ['leave', 'leavePolicy'],
        ['leave', 'openingBalance', 'casual'],
        ['leave', 'openingBalance', 'sick'],
        ['leave', 'openingBalance', 'earned'],
      ];
    case 'commission':
      return [
        ['trainerCommission', 'trainerCategory'],
        ['trainerCommission', 'commissionMethod'],
        ['trainerCommission', 'commissionValue'],
        ['trainerCommission', 'perSessionPay'],
        ['trainerCommission', 'monthlyTargetValue'],
        ['trainerCommission', 'targetIncentiveValue'],
      ];
    case 'documents':
      return EMPLOYEE_DOCUMENT_TYPES.flatMap((d) => [
        ['documents', d.key, 'documentNumber'] as NamePath,
        ['documents', d.key, 'expiryDate'] as NamePath,
      ]);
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
      'employeeCode',
      'firstName',
      'lastName',
      'mobile',
      'email',
      'gender',
      'dateOfBirth',
      'profilePhoto',
      'fatherOrSpouseName',
      'maritalStatus',
      'bloodGroup',
      'currentAddress',
      'permanentSameAsCurrent',
      'permanentAddress',
      'emergencyContact',
      'nominees',
    ].includes(root)
  ) {
    return 'personal';
  }
  if (
    [
      'dateOfJoining',
      'employmentType',
      'employeeType',
      'systemRole',
      'assignedBranchIds',
      'primaryBranchId',
      'designation',
      'specialization',
      'reportingManagerId',
      'probationEndDate',
      'confirmationDate',
      'employmentStatus',
    ].includes(root)
  ) {
    return 'employment';
  }
  if (
    [
      'shiftId',
      'weeklyOff',
      'attendanceMode',
      'biometricUserId',
      'overtimeEligible',
      'lateDeductionApplies',
    ].includes(root)
  ) {
    return 'attendance';
  }
  if (root === 'salary') return 'salary';
  if (root === 'bank') return 'bank';
  if (root === 'statutory') return 'statutory';
  if (root === 'leave') return 'leave';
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
