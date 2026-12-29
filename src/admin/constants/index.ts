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
  UserRole,
  WeekDay,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  LeadConversionStatus,
  LeadFollowUpOutcome,
  LeadFollowUpType,
  LeadSource,
  LeadStatus,
} from '@/types';

export const APP_NAME = import.meta.env.VITE_APP_NAME ?? 'Game On';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export { ENABLE_CONSOLE_LOGS, ALLOW_CONSOLE_ERRORS, logger } from '../../config/logger';

export const TRAINER_TYPE_OPTIONS: { value: TrainerType; label: string }[] = [
  { value: 'general_trainer', label: 'General Trainer' },
  { value: 'pt_trainer', label: 'PT Trainer' },
  { value: 'membership_coordinator', label: 'Membership Coordinator' },
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'branch_manager', label: 'Branch Manager' },
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'employee', label: 'Employee' },
];

const TRAINER_TYPE_ALIASES: Record<string, TrainerType> = {
  general_trainer: 'general_trainer',
  general: 'general_trainer',
  genral: 'general_trainer',
  genaral: 'general_trainer',
  genaral_trainer: 'general_trainer',
  pt_trainer: 'pt_trainer',
  pt: 'pt_trainer',
  pt_triner: 'pt_trainer',
  personal_trainer: 'pt_trainer',
  membership_coordinator: 'membership_coordinator',
  membership_corider: 'membership_coordinator',
  coordinator: 'membership_coordinator',
  branch_manager: 'branch_manager',
  branchmanager: 'branch_manager',
  receptionist: 'receptionist',
  recept: 'receptionist',
  reception: 'receptionist',
  admin: 'admin',
  administrator: 'admin',
  manager: 'manager',
  employee: 'employee',
  staff: 'employee',
};

export const normalizeTrainerType = (
  type?: string | null,
  description?: string | null,
): TrainerType | undefined => {
  const key = String(type || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  if (TRAINER_TYPE_ALIASES[key]) return TRAINER_TYPE_ALIASES[key];

  const d = String(description || '').toLowerCase();
  if (
    d.includes('membership') ||
    d.includes('coordinator') ||
    d.includes('corider')
  ) {
    return 'membership_coordinator';
  }
  if (d.includes('branch manager') || d.includes('branch_manager')) {
    return 'branch_manager';
  }
  if (d.includes('reception') || d.includes('recept')) {
    return 'receptionist';
  }
  if (d.includes('manager') && !d.includes('membership')) {
    return 'manager';
  }
  if (d.includes('admin')) {
    return 'admin';
  }
  if (
    d.includes('personal trainer') ||
    d.includes('pt trainer') ||
    /\bpt\b/.test(d)
  ) {
    return 'pt_trainer';
  }
  if (d.includes('general trainer') || d.includes('genaral trainer')) {
    return 'general_trainer';
  }
  return undefined;
};

export const resolveTrainerType = (
  trainer: {
    trainerType?: TrainerType | string | null;
    description?: string | null;
    roleName?: string | null;
    roleId?: number | null;
  },
): TrainerType | undefined => {
  if (trainer.roleId === 0) return undefined;

  const fromFields = normalizeTrainerType(trainer.trainerType, trainer.description);
  if (fromFields) return fromFields;

  const role = String(trainer.roleName || '')
    .trim()
    .toLowerCase();
  if (role === 'admin' || trainer.roleId === 2) return 'admin';
  if (role === 'branch manager' || role === 'branch_manager') return 'branch_manager';
  if (role === 'manager') return 'manager';
  if (trainer.roleId === 3) return 'manager';
  if (role === 'employee' || role === 'trainer' || trainer.roleId === 4) {
    return 'general_trainer';
  }

  return undefined;
};

export const trainerTypeLabel = (type?: TrainerType | string | null) => {
  if (!type) return '—';
  const normalized = normalizeTrainerType(type) ?? type;
  return (
    TRAINER_TYPE_OPTIONS.find((o) => o.value === normalized)?.label ??
    String(normalized).replace(/_/g, ' ')
  );
};

export const trainerTypeTagColor = (type?: TrainerType | string | null) => {
  switch (normalizeTrainerType(type) ?? type) {
    case 'pt_trainer':
      return 'orange';
    case 'membership_coordinator':
      return 'purple';
    case 'branch_manager':
      return 'green';
    case 'receptionist':
      return 'cyan';
    case 'admin':
      return 'geekblue';
    case 'manager':
      return 'gold';
    case 'employee':
      return 'default';
    default:
      return 'blue';
  }
};

export const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' },
] as const;

export const MARITAL_STATUS_OPTIONS: { value: MaritalStatus; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
];

export const BLOOD_GROUP_OPTIONS: { value: BloodGroup; label: string }[] = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A−' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B−' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB−' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O−' },
];

export const RELATIONSHIP_OPTIONS: { value: RelationshipOption; label: string }[] = [
  { value: 'Father', label: 'Father' },
  { value: 'Mother', label: 'Mother' },
  { value: 'Spouse', label: 'Spouse' },
  { value: 'Son', label: 'Son' },
  { value: 'Daughter', label: 'Daughter' },
  { value: 'Brother', label: 'Brother' },
  { value: 'Sister', label: 'Sister' },
  { value: 'Other', label: 'Other' },
];

export const EMPLOYMENT_TYPE_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
];

export const SYSTEM_ROLE_OPTIONS: {
  value: SystemRoleValue;
  label: string;
  roleId: number;
}[] = [
  { value: 'super_admin', label: 'Super Admin', roleId: 1 },
  { value: 'admin', label: 'Admin', roleId: 2 },
  { value: 'manager', label: 'Manager', roleId: 3 },
  { value: 'employee', label: 'Employee', roleId: 4 },
];

export const EMPLOYMENT_STATUS_OPTIONS: {
  value: EmploymentLifecycleStatus;
  label: string;
}[] = [
  { value: 'active', label: 'Active' },
  { value: 'on_notice', label: 'On notice' },
  { value: 'inactive', label: 'Inactive' },
];

export const WEEKDAY_OPTIONS: { value: WeekDay; label: string; short: string }[] = [
  { value: 'Monday', label: 'Monday', short: 'Mon' },
  { value: 'Tuesday', label: 'Tuesday', short: 'Tue' },
  { value: 'Wednesday', label: 'Wednesday', short: 'Wed' },
  { value: 'Thursday', label: 'Thursday', short: 'Thu' },
  { value: 'Friday', label: 'Friday', short: 'Fri' },
  { value: 'Saturday', label: 'Saturday', short: 'Sat' },
  { value: 'Sunday', label: 'Sunday', short: 'Sun' },
];

export const ATTENDANCE_MODE_OPTIONS: { value: AttendanceMode; label: string }[] = [
  { value: 'mobile_app', label: 'Mobile app' },
  { value: 'biometric', label: 'Biometric' },
  { value: 'both', label: 'Both' },
];

export const BRANCH_SHIFT_PRESETS: {
  value: string;
  label: string;
  timing: string;
}[] = [
  { value: 'morning', label: 'Morning Shift (05:30 AM – 02:00 PM)', timing: '05:30 AM – 02:00 PM' },
  { value: 'general', label: 'General Shift (09:00 AM – 06:00 PM)', timing: '09:00 AM – 06:00 PM' },
  { value: 'evening', label: 'Evening Shift (01:30 PM – 10:00 PM)', timing: '01:30 PM – 10:00 PM' },
  { value: 'split_trainer', label: 'Split Trainer Shift (06:00 AM – 10:30 AM & 04:30 PM – 09:00 PM)', timing: '06:00 AM – 10:30 AM & 04:30 PM – 09:00 PM' },
  { value: 'flexible', label: 'Flexible / Rotational Shift', timing: 'Rotational' },
];

export const SALARY_TYPE_OPTIONS: { value: SalaryType; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'daily', label: 'Daily' },
  { value: 'hourly', label: 'Hourly' },
];

export const SALARY_TEMPLATES: {
  value: SalaryTemplateId;
  label: string;
  description: string;
  basicPct: number;
  hraPct: number;
  conveyancePct: number;
}[] = [
  {
    value: 'standard',
    label: 'Standard (Basic 50%, HRA 20%, Special balance)',
    description: 'Basic 50% + HRA 20% + Special allowance balancing to gross',
    basicPct: 50,
    hraPct: 20,
    conveyancePct: 0,
  },
  {
    value: 'trainer_split',
    label: 'Trainer Split (Basic 40%, HRA 20%, Conveyance 10%, Special balance)',
    description: 'Basic 40% + HRA 20% + Conveyance 10% + Special balance',
    basicPct: 40,
    hraPct: 20,
    conveyancePct: 10,
  },
  {
    value: 'consolidated',
    label: 'Consolidated (Basic 100%)',
    description: 'Entire gross allocated to Basic wage',
    basicPct: 100,
    hraPct: 0,
    conveyancePct: 0,
  },
  {
    value: 'custom',
    label: 'Custom Split',
    description: 'Edit Basic, HRA, and Conveyance manually; Special balances to gross',
    basicPct: 50,
    hraPct: 20,
    conveyancePct: 0,
  },
];

export const PAYMENT_MODE_OPTIONS: { value: PaymentMode; label: string }[] = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
];

export const PF_WAGE_BASIS_OPTIONS: { value: PfWageBasis; label: string }[] = [
  { value: 'capped_15000', label: 'Capped at ₹15,000' },
  { value: 'actual_basic', label: 'Actual basic' },
];

export const TAX_REGIME_OPTIONS: { value: TaxRegime; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'old', label: 'Old' },
];

export const LEAVE_POLICY_OPTIONS: {
  value: LeavePolicyId;
  label: string;
  summary: string;
}[] = [
  {
    value: 'standard_staff',
    label: 'Standard Staff',
    summary: '12 Casual · 6 Sick · 12 Earned leaves per year',
  },
  {
    value: 'trainer',
    label: 'Trainer',
    summary: '10 Casual · 6 Sick · 10 Earned leaves per year',
  },
  {
    value: 'probation',
    label: 'Probation',
    summary: '1 Sick leave per month during probation',
  },
];

export const COMMISSION_TRAINER_TYPE_OPTIONS: {
  value: TrainerCommissionCategory;
  label: string;
}[] = [
  { value: 'personal', label: 'Personal' },
  { value: 'general', label: 'General' },
  { value: 'group_class', label: 'Group class' },
];

export const COMMISSION_METHOD_OPTIONS: {
  value: CommissionMethod;
  label: string;
}[] = [
  { value: 'percentage_of_package', label: '% of package price' },
  { value: 'fixed_per_session', label: 'Fixed per completed session' },
];

export const EMPLOYEE_DOCUMENT_TYPES: {
  key: DocumentTypeKey;
  label: string;
  expiryRequired: boolean;
}[] = [
  { key: 'aadhaar', label: 'Aadhaar', expiryRequired: false },
  { key: 'pan', label: 'PAN', expiryRequired: false },
  { key: 'bank_passbook', label: 'Bank passbook / cancelled cheque', expiryRequired: false },
  { key: 'photo', label: 'Photo', expiryRequired: false },
  { key: 'appointment_letter', label: 'Appointment letter', expiryRequired: false },
  { key: 'agreement', label: 'Agreement', expiryRequired: false },
  { key: 'education_certificate', label: 'Education certificate', expiryRequired: false },
  { key: 'experience_letter', label: 'Experience / relieving letter', expiryRequired: false },
  { key: 'pf_esi_form', label: 'PF / ESI form', expiryRequired: false },
  { key: 'trainer_certification', label: 'Trainer certification', expiryRequired: true },
];

export const EXIT_REASON_OPTIONS = [
  { value: 'resignation', label: 'Voluntary resignation' },
  { value: 'termination', label: 'Termination' },
  { value: 'contract_end', label: 'Contract completion' },
  { value: 'absconding', label: 'Absconding' },
  { value: 'mutual', label: 'Mutual separation' },
];

export const STORAGE_KEYS = {
  TOKEN: 'gym_admin_token',
  REFRESH_TOKEN: 'gym_admin_refresh_token',
  USER: 'gym_admin_user',
  THEME: 'gym_admin_theme',
} as const;

export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  BRANCH_MANAGER: 'Branch Manager',
  TRAINER: 'Trainer',
  RECEPTIONIST: 'Receptionist',
} as const satisfies Record<string, UserRole>;

/** Backend role_id / role_name → panel roles allowed to use this admin app */
export const ADMIN_PANEL_ROLE_IDS = [1, 2, 3] as const;

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
export const DEFAULT_PAGE_SIZE = 10;

export const STATUS_COLORS: Record<string, string> = {
  active: 'success',
  inactive: 'default',
  pending: 'warning',
  expired: 'error',
  cancelled: 'error',
  scheduled: 'processing',
  completed: 'success',
  no_show: 'warning',
  open: 'error',
  in_progress: 'processing',
  waiting_on_customer: 'warning',
  resolved: 'success',
  closed: 'default',
};

export const TICKET_STATUS_OPTIONS: {
  value: TicketStatus;
  label: string;
  color: string;
}[] = [
  { value: 'open', label: 'Open', color: 'red' },
  { value: 'in_progress', label: 'In Progress', color: 'blue' },
  { value: 'waiting_on_customer', label: 'Waiting on Client', color: 'orange' },
  { value: 'resolved', label: 'Resolved', color: 'green' },
  { value: 'closed', label: 'Closed', color: 'default' },
];

export const TICKET_PRIORITY_OPTIONS: {
  value: TicketPriority;
  label: string;
  color: string;
}[] = [
  { value: 'low', label: 'Low', color: 'default' },
  { value: 'medium', label: 'Medium', color: 'blue' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'urgent', label: 'Urgent', color: 'red' },
];

export const TICKET_CATEGORY_OPTIONS: {
  value: TicketCategory;
  label: string;
}[] = [
  { value: 'equipment', label: 'Equipment & Machines' },
  { value: 'facility_hygiene', label: 'Facility & Hygiene' },
  { value: 'trainer_staff', label: 'Trainer / Staff' },
  { value: 'billing_subscription', label: 'Billing & Membership' },
  { value: 'pt_session', label: 'PT Sessions' },
  { value: 'app_technical', label: 'Mobile App / Technical' },
  { value: 'other', label: 'Other / General' },
];

/** Theme tokens — aligned with website brand. Do not hardcode elsewhere. */
export const THEME_TOKENS = {
  colorPrimary: '#ff5000',
  colorPrimaryHover: '#e04800',
  colorBgLayout: '#f7f8fb',
  colorBgContainer: '#ffffff',
  colorBgSoft: '#f1f3f7',
  colorText: '#16181f',
  colorTextSecondary: '#6f7685',
  colorBorder: 'rgba(22, 24, 31, 0.08)',
  colorBlush: '#fff0e8',
  colorMist: '#e8ecf2',
  borderRadius: 14,
  fontFamily: "'Outfit', system-ui, sans-serif",
  fontDisplay: "'Outfit', system-ui, sans-serif",
} as const;

export const FULL_ADMIN_PERMS = [
  'dashboard',
  'customers',
  'trainers',
  'leads',
  'expenses',
  'tickets',
  'branches',
  'subscriptions',
  'sessions',
  'group-classes',
  'events',
  'reports',
  'transactions',
  'coupons',
  'notifications',
  'monthly-gift',
  'offers',
  'settings',
  'profile',
] as const;

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  'Super Admin': [...FULL_ADMIN_PERMS],
  Admin: FULL_ADMIN_PERMS.filter((p) => p !== 'offers'),
  'Branch Manager': [
    'dashboard',
    'customers',
    'trainers',
    'leads',
    'expenses',
    'tickets',
    'subscriptions',
    'sessions',
    'group-classes',
    'events',
    'reports',
    'transactions',
    'coupons',
    'notifications',
    'profile',
  ],
  Trainer: ['dashboard', 'leads', 'sessions', 'customers', 'profile'],
  Receptionist: [
    'dashboard',
    'customers',
    'leads',
    'subscriptions',
    'sessions',
    'group-classes',
    'events',
    'coupons',
    'profile',
  ],
};

export const LEAD_STATUS_OPTIONS: {
  value: LeadStatus;
  label: string;
  color: string;
}[] = [
  { value: 'new', label: 'New', color: 'blue' },
  { value: 'contacted', label: 'Contacted', color: 'cyan' },
  { value: 'interested', label: 'Interested', color: 'purple' },
  { value: 'follow_up', label: 'Follow-up', color: 'orange' },
  { value: 'trial_scheduled', label: 'Trial Scheduled', color: 'gold' },
  { value: 'converted', label: 'Converted', color: 'green' },
  { value: 'lost', label: 'Lost', color: 'red' },
];

export const LEAD_CONVERSION_STATUS_OPTIONS: {
  value: LeadConversionStatus;
  label: string;
  color: string;
}[] = [
  { value: 'pending', label: 'Pending', color: 'default' },
  { value: 'in_progress', label: 'In Progress', color: 'processing' },
  { value: 'converted', label: 'Converted', color: 'success' },
  { value: 'lost', label: 'Lost', color: 'error' },
];

export const LEAD_SOURCE_OPTIONS: { value: LeadSource; label: string }[] = [
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'phone', label: 'Phone Call' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'other', label: 'Other' },
];

export const FOLLOWUP_TYPE_OPTIONS: { value: LeadFollowUpType; label: string }[] = [
  { value: 'call', label: 'Phone Call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'visit', label: 'Gym Visit' },
  { value: 'trial', label: 'Trial Session' },
  { value: 'meeting', label: 'In-Person Meeting' },
  { value: 'other', label: 'Other' },
];

export const FOLLOWUP_OUTCOME_OPTIONS: {
  value: LeadFollowUpOutcome;
  label: string;
}[] = [
  { value: 'connected', label: 'Connected' },
  { value: 'call_back_later', label: 'Call Back Later' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'interested', label: 'Interested' },
  { value: 'trial_booked', label: 'Trial Booked' },
  { value: 'converted', label: 'Converted to Member' },
  { value: 'not_interested', label: 'Not Interested' },
];
