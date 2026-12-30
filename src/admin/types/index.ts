export type UserRole =
  | 'Super Admin'
  | 'Admin'
  | 'Branch Manager'
  | 'Trainer'
  | 'Receptionist';

export type Status = 'active' | 'inactive' | 'pending' | 'expired' | 'cancelled';

/** Stored in users.type */
export type TrainerType =
  | 'general_trainer'
  | 'pt_trainer'
  | 'membership_coordinator'
  | 'receptionist'
  | 'branch_manager'
  | 'admin'
  | 'manager'
  | 'employee';

export type MaritalStatus = 'single' | 'married' | 'divorced' | 'widowed';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type RelationshipOption =
  | 'Father'
  | 'Mother'
  | 'Spouse'
  | 'Son'
  | 'Daughter'
  | 'Brother'
  | 'Sister'
  | 'Other';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'freelance';
export type SystemRoleValue = 'super_admin' | 'admin' | 'manager' | 'employee';
export type EmploymentLifecycleStatus = 'active' | 'on_notice' | 'inactive';
export type AttendanceMode = 'mobile_app' | 'biometric' | 'both';
export type WeekDay =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';
export type SalaryType = 'monthly' | 'daily' | 'hourly';
export type SalaryTemplateId = 'standard' | 'trainer_split' | 'consolidated' | 'custom';
export type PaymentMode = 'bank_transfer' | 'upi' | 'cash' | 'cheque';
export type PfWageBasis = 'capped_15000' | 'actual_basic';
export type TaxRegime = 'old' | 'new';
export type LeavePolicyId = 'standard_staff' | 'trainer' | 'probation';
export type TrainerCommissionCategory = 'personal' | 'general' | 'group_class';
export type CommissionMethod = 'percentage_of_package' | 'fixed_per_session';
export type DocumentTypeKey =
  | 'aadhaar'
  | 'pan'
  | 'bank_passbook'
  | 'photo'
  | 'appointment_letter'
  | 'agreement'
  | 'education_certificate'
  | 'experience_letter'
  | 'pf_esi_form'
  | 'trainer_certification'
  | 'cpr_first_aid'
  | 'police_verification';

export interface EmployeeAddress {
  addressLine?: string;
  city?: string;
  state?: string;
  pinCode?: string;
}

export interface EmployeeEmergencyContact {
  name?: string;
  relationship?: RelationshipOption;
  mobile?: string;
}

export interface EmployeeNominee {
  name?: string;
  relationship?: RelationshipOption;
  dateOfBirth?: string;
  sharePercent?: number;
}

export interface EmployeeSalaryComponentSplit {
  basic?: number;
  hra?: number;
  conveyance?: number;
  specialAllowance?: number;
}

export interface EmployeeSalaryDetails {
  salaryType?: SalaryType;
  salaryTemplate?: SalaryTemplateId;
  grossAmount?: number;
  componentSplit?: EmployeeSalaryComponentSplit;
  effectiveFrom?: string;
  revisionReason?: string;
  monthlyGross?: number;
  perDayRate?: number;
  perHourRate?: number;
  employerPf?: number;
  employerEsi?: number;
  monthlyCtc?: number;
  annualCtc?: number;
}

export interface EmployeeBankDetails {
  paymentMode?: PaymentMode;
  accountHolderName?: string;
  accountNumber?: string;
  confirmAccountNumber?: string;
  ifsc?: string;
  bankName?: string;
  bankBranch?: string;
  upiId?: string;
}

export interface EmployeeStatutoryDetails {
  pan?: string;
  aadhaar?: string;
  aadhaarMasked?: string;
  pfApplicable: boolean;
  newToPf?: boolean;
  uan?: string;
  pfJoiningDate?: string;
  pfWageBasis?: PfWageBasis;
  pfAccountNumber?: string;
  previousUan?: string;
  esiApplicable: boolean;
  esiIpNumber?: string;
  esiJoiningDate?: string;
  ptApplicable: boolean;
  ptState?: string;
  taxRegime?: TaxRegime;
}

export interface EmployeeLeaveOpeningBalance {
  casual?: number;
  sick?: number;
  earned?: number;
}

export interface EmployeeLeaveDetails {
  leavePolicy?: LeavePolicyId;
  openingBalance?: EmployeeLeaveOpeningBalance;
}

export interface EmployeeTrainerCommissionDetails {
  trainerCategory?: TrainerCommissionCategory;
  ptCommissionPercentage?: number;
  commissionMethod?: CommissionMethod;
  commissionValue?: number;
  perSessionPay?: number;
  monthlyTargetType?: 'amount' | 'sessions';
  monthlyTargetValue?: number;
  targetIncentiveType?: 'amount' | 'percentage';
  targetIncentiveValue?: number;
}

export interface EmployeeDocumentItem {
  docType: DocumentTypeKey;
  fileName?: string;
  fileUrl?: string;
  documentNumber?: string;
  expiryDate?: string;
}

export interface EmployeeExitDetails {
  noticeDate?: string;
  lastWorkingDate?: string;
  exitReason?: string;
  remarks?: string;
  targetStatus?: Extract<EmploymentLifecycleStatus, 'on_notice' | 'inactive'>;
  clearanceAssetsReturned?: boolean;
  clearanceBiometricRevoked?: boolean;
  clearanceFnfSettled?: boolean;
}

export interface EmployeeCustomShift {
  startTime: string;
  endTime: string;
}

export interface EmployeeShiftSlot {
  slotNo?: number;
  start: string;
  end: string;
}

export interface EmployeeShiftDay {
  day: number; // 0 = Sunday ... 6 = Saturday
  slots: EmployeeShiftSlot[];
}

export interface EmployeeShiftSchedule {
  id?: string;
  branchId?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  remarks?: string;
  days: EmployeeShiftDay[];
}

export interface EmployeeOnboardingProfile {
  employeeCode?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  fatherOrSpouseName?: string;
  maritalStatus?: MaritalStatus;
  bloodGroup?: BloodGroup;
  currentAddress?: EmployeeAddress;
  permanentSameAsCurrent?: boolean;
  permanentAddress?: EmployeeAddress;
  emergencyContact?: EmployeeEmergencyContact;
  nominees?: EmployeeNominee[];
  dateOfJoining?: string;
  employmentType?: EmploymentType;
  systemRole?: SystemRoleValue;
  assignedBranchIds?: string[];
  primaryBranchId?: string;
  designation?: string;
  reportingManagerId?: string;
  probationEndDate?: string;
  confirmationDate?: string;
  employmentStatus?: EmploymentLifecycleStatus;
  shiftId?: string;
  customShifts?: EmployeeCustomShift[];
  shiftSchedule?: EmployeeShiftSchedule;
  weeklyOff?: WeekDay[];
  shiftEffectiveFrom?: string;
  attendanceMode?: AttendanceMode;
  biometricUserId?: string;
  overtimeEligible?: boolean;
  overtimeHourlyRate?: number | null;
  lateDeductionApplies?: boolean;
  salary?: EmployeeSalaryDetails;
  bank?: EmployeeBankDetails;
  statutory?: EmployeeStatutoryDetails;
  leave?: EmployeeLeaveDetails;
  trainerCommission?: EmployeeTrainerCommissionDetails;
  documents?: EmployeeDocumentItem[];
  exit?: EmployeeExitDetails;
}

export interface MissingPayrollField {
  stepKey: string;
  stepTitle: string;
  field: string;
  label: string;
}

export interface PayrollReadinessResult {
  isReady: boolean;
  missingFields: MissingPayrollField[];
}

export interface User {
  id: string;
  name: string;
  lastName?: string;
  email?: string;
  role: UserRole;
  roleId?: number;
  avatar?: string;
  branchId?: string;
  branchIds?: string[];
  phone?: string;
  showActivityDashboard?: boolean;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export interface LoginPayload {
  mobile: string;
  password: string;
  fcmToken?: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
  referenceId?: string;
  branchId?: string;
}

export type NotificationSendTarget =
  | 'all_customers'
  | 'all_employees'
  | 'all_admins'
  | 'branch'
  | 'user_ids';

export interface SendNotificationPayload {
  title: string;
  message: string;
  type?: string;
  target: NotificationSendTarget;
  branchId?: string;
  userIds?: string[];
}

export interface SendNotificationResult {
  sent: number;
  failed: number;
  recipientIds: string[];
}

export interface PaginatedRequest {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  branchId?: string;
  trainerType?: string;
  startDate?: string;
  endDate?: string;
}

export type ActivitySessionStatus =
  | 'online'
  | 'active_today'
  | 'this_week'
  | 'inactive';

export interface UserActivitySession {
  id: string;
  userId: string;
  name: string;
  mobile?: string;
  branchNames?: string[];
  lastActive: string;
  status: ActivitySessionStatus;
}

export interface UserActivityListParams extends PaginatedRequest { }

export interface UserActivityListResult {
  items: UserActivitySession[];
  total: number;
  page: number;
  pageSize: number;
  scope?: 'all' | 'self';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: 'male' | 'female' | 'other';
  branchId: string;
  branchName: string;
  membershipStatus: Status;
  joinDate: string;
  avatar?: string;
  address?: string;
  dateOfBirth?: string;
}

export interface CustomerSubscriptionDetail {
  plan_name: string;
  start_date: string;
  end_date: string;
  amount: string | number;
  status: string;
  billing_cycle: string;
}

export interface CustomerSessionPlanDetail {
  plan_name: string;
  total_sessions: number;
  used_sessions: number;
  price: string | number;
  purchased_on: string;
  status: string;
  is_partial?: boolean;
  amount_pending?: number | string;
  amount_paid?: number | string;
}

export interface CustomerAttendanceHistoryItem {
  id: string;
  session_name: string;
  date: string;
  time: string;
  trainer: string;
  status: string;
}

export interface CustomerFullDetails {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  membership_type?: string | null;
  status: string;
  last_visit?: string | null;
  joined_on?: string | null;
  branch_name?: string | null;
  profile_image_url?: string | null;
  subscription?: CustomerSubscriptionDetail | null;
  session_plan?: CustomerSessionPlanDetail | null;
  session_plans?: CustomerSessionPlanDetail[] | null;
  remaining_sessions?: number;
  payment_due?: number | string;
  payment_due_note?: string | null;
  attendance_history?: CustomerAttendanceHistoryItem[] | null;
}

export interface CustomerDetailsApiResponse {
  success: boolean;
  CustomerDetails: CustomerFullDetails;
  message?: string;
}


export interface Trainer {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  employeeCode?: string;
  email: string;
  phone: string;
  specialization: string;
  branchId: string;
  branchIds?: string[];
  primaryBranchId?: string;
  branchName: string;
  branchNames: string[];
  status: Status;
  employmentStatus?: EmploymentLifecycleStatus;
  experienceYears: number;
  avatar?: string;
  certifications?: string[];
  roleId?: number;
  roleName?: string;
  gender?: string;
  description?: string;
  /** Staff type stored as users.type */
  trainerType?: TrainerType;
  payrollReady?: boolean;
  missingPayrollFields?: string[];
  onboarding?: EmployeeOnboardingProfile;
}

export interface TrainerHistorySummary {
  totalSessionsTaken: number;
  totalSessionsCompleted: number;
  totalAmount: number;
  totalCustomers: number;
}

export interface TrainerCustomerTotal {
  customerId: string;
  customerName: string;
  mobile?: string;
  image?: string;
  totalPurchasedSessions: number;
  totalUsedSessions: number;
  totalAmount: number;
}

export interface TrainerBooking {
  bookingId: string;
  sessionId: string;
  customerId: string;
  customerName: string;
  customerMobile?: string;
  customerImage?: string;
  sessionName: string;
  branchName?: string;
  bookingDate?: string;
  slotStart?: string;
  slotEnd?: string;
  status: string;
}

export interface TrainerStartedSession {
  checkinId: string;
  customerId: string;
  customerName: string;
  customerMobile?: string;
  customerImage?: string;
  sessionId: string;
  sessionName: string;
  branchId?: string;
  branchName?: string;
  slotStart?: string;
  slotEnd?: string | null;
  status: string;
  sessionDate?: string;
}

export interface TrainerAttendance {
  id: string;
  checkInTime?: string;
  checkOutTime?: string | null;
  branchId?: string;
  workMinutes?: number | null;
}

export interface TrainerDetails {
  trainer: Trainer;
  summary: TrainerHistorySummary;
  customers: TrainerCustomerTotal[];
  ptCommissionPercentage?: number;
  totalPurchasedSessionAmount?: number;
  myEarnings?: number;
  totalSessionsPurchasedQty?: number;
  todaySessionsTotal?: number;
  isCheckin?: boolean;
  lastAttendance?: TrainerAttendance | null;
  todayBookings?: TrainerBooking[];
  startedSession?: TrainerStartedSession[];
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  email?: string;
  managerName: string;
  status: Status;
  capacity: number;
  customerCount: number;
  trainerCount: number;
  image?: string;
  openingTime?: string;
  closingTime?: string;
  location?: string;
  accountId?: string;
}

export interface BranchPerson {
  id: string;
  name: string;
  mobile?: string;
  image?: string;
  roleId?: number;
  roleName?: string;
}

export interface BranchDetails extends Branch {
  counts: {
    customers: number;
    employees: number;
    managers: number;
    admins: number;
  };
  customers: BranchPerson[];
  employees: BranchPerson[];
  managers: BranchPerson[];
  admins: BranchPerson[];
}

/** Sellable membership plan (owner addsubscription). */
export interface Subscription {
  id: string;
  planName: string;
  price: number;
  cycle: 'Monthly' | 'Quarterly' | 'Yearly' | string;
  branchId: string;
  branchName: string;
  features: string[];
  gstType: 'inclusive' | 'exclusive' | string;
  gstPercentage: number;
}

/** Sellable PT session package (owner create-sessions). */
export interface PtSession {
  id: string;
  name: string;
  sessionFeature: string;
  branchId: string;
  branchName: string;
  price: number;
  qty: number;
  partiallyAllow: boolean;
  installmentAmount?: number | null;
  status: 'active' | 'inactive';
  image?: string;
  gstType?: string;
  gstPercentage?: number;
  employeeId?: string;
  employeeName?: string;
}

/** Booked / scheduled PT slot shown on dashboard. */
export interface BookedPtSession {
  id: string;
  customerId: string;
  customerName: string;
  trainerId: string;
  trainerName: string;
  branchId: string;
  branchName: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
}

export interface EventBooking {
  id: string;
  name: string;
  mobile: string;
  image?: string;
  branchName: string;
  amount: number;
  paymentMethod?: string;
  paymentId?: string;
  bookedAt: string;
}

export interface GymEvent {
  id: string;
  title: string;
  description: string;
  branchId: string;
  branchIds: string[];
  branchName: string;
  branchNames: string[];
  startAt: string;
  endAt: string;
  startTime?: string;
  endTime?: string;
  capacity: number;
  registeredCount: number;
  status: Status;
  type: string;
  image?: string;
  price?: number;
  offerPrice?: number;
  gstType?: string;
  gstPercentage?: number;
  location?: string;
}

export type GroupClassStatus = 'active' | 'paused';

export type GroupClassBookingStatus = 'booked' | 'attended' | 'cancelled';

export interface GroupClass {
  id: string;
  title: string;
  category: string;
  description?: string;
  branchId: string;
  branchName: string;
  daysOfWeek: WeekDay[];
  startTime: string;
  endTime: string;
  status: GroupClassStatus;
  bookingsByDate?: Record<string, number>;
}

export interface GroupClassBooking {
  id: string;
  classId: string;
  classDate: string;
  customerId: string;
  name: string;
  mobile?: string;
  image?: string;
  branchName?: string;
  bookedAt: string;
  status: GroupClassBookingStatus;
}

export interface DashboardSummary {
  totalEmployees: number;
  totalBranches: number;
  totalRevenue: number;
  totalSubscriptionRevenue: number;
  totalPtRevenue: number;
  yesterdayRevenue: number;
  todayRevenue: number;
  todayPtRevenue: number;
  todaySubscriptionRevenue: number;
  filteredRevenue?: number;
  filteredPtRevenue?: number;
  filteredSubscriptionRevenue?: number;
  filterDate?: string | null;
  filterStartDate?: string | null;
  filterEndDate?: string | null;
}

export interface DashboardData {
  summary: DashboardSummary;
}

export type TransactionType = 'subscription' | 'sessions' | 'events';
export type TransactionPaymentStatus =
  | 'paid'
  | 'failed'
  | 'pending'
  | 'created';

export interface PaymentTransaction {
  id: string;
  branchId?: string;
  branchName?: string;
  userId?: string;
  userName?: string;
  userMobile?: string;
  type: TransactionType | string;
  amount: number;
  currency: string;
  paymentStatus: string;
  paymentMethod?: string;
  receipt?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  itemName?: string;
  qty?: number;
  subscriptionId?: string;
  sessionId?: string;
  eventId?: string;
  trainerId?: string;
  trainerName?: string;
  trainerMobile?: string;
  raisedBy?: string;
  raisedByName?: string;
  failureReason?: string;
  paidAt?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedByMobile?: string;
  approvedAt?: string;
  isPartial?: boolean;
  packageAmount?: number;
  amountPending?: number;
  lastPaidAmount?: number;
  payments?: TransactionPaymentHistory[];
  purchaseId?: string;
  couponId?: string;
  couponCode?: string;
  couponDiscount?: number;
  originalAmount?: number;
  razorpayTransferId?: string;
  linkedAccountId?: string;
  merchantBranchName?: string;
  transferAmount?: number;
  transferStatus?: string;
  settlementStatus?: string;
  settlementId?: string;
  onHold?: boolean;
  onHoldUntil?: string;
  settledAt?: string;
  settlesAt?: string;
  settlementUtr?: string;
  settlementHint?: string;
  transferError?: TransactionTransferError;
  razorpayFee?: number;
  razorpayTax?: number;
  transferFees?: number;
  transferTax?: number;
  receivingAmount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface TransactionPaymentHistory {
  id: string;
  transactionId?: string;
  installmentTransactionId?: string;
  amount: number;
  amountPaid?: number;
  amountPending?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  receipt?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedByMobile?: string;
  approvedAt?: string;
  paidAt?: string;
  createdAt?: string;
}

export interface TransactionTransferError {
  code?: string;
  reason?: string;
  description?: string;
}

export interface TransactionSettlement {
  routed: boolean;
  from?: string | null;
  linkedAccountId?: string | null;
  transferId?: string | null;
  transferAmount?: number | null;
  transferStatus?: string | null;
  settlementStatus?: string | null;
  settlementId?: string | null;
  onHold?: boolean;
  onHoldUntil?: string | null;
  settledAt?: string | null;
  settlesAt?: string | null;
  settlementUtr?: string | null;
  settlementHint?: string | null;
  transferError?: TransactionTransferError | null;
  razorpayFee?: number | null;
  razorpayTax?: number | null;
  transferFees?: number | null;
  transferTax?: number | null;
  receivingAmount?: number | null;
  paymentId?: string | null;
  orderId?: string | null;
  paidAmount?: number | null;
  branchId?: string | null;
  branchName?: string | null;
  merchantBranchName?: string | null;
  paymentMethod?: string | null;
}

export interface TransactionListParams extends PaginatedRequest {
  type?: string;
  paymentStatus?: string;
}

export interface TransactionListResult {
  items: PaymentTransaction[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    paidAmount: number;
    paidCount: number;
    failedCount: number;
    pendingCount: number;
  };
}

export type CouponStatus = 'active' | 'used' | 'expired' | 'inactive' | string;

export interface Coupon {
  id: string;
  couponName: string;
  couponCode: string;
  price: number;
  branchId: string;
  branchName: string;
  createdBy: string;
  createdByName: string;
  usedBy?: string;
  usedByName?: string;
  usedAt?: string;
  transactionId?: string;
  status: CouponStatus;
  createdAt: string;
  /** ISO timestamp — unused coupons expire 1 hour after create */
  expiresAt?: string;
}

export interface CouponListParams extends PaginatedRequest {
  status?: string;
}

export interface CouponListResult {
  items: Coupon[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    total: number;
    active: number;
    used: number;
    expired: number;
    totalValue: number;
  };
}

export interface CreateCouponPayload {
  couponName: string;
  price: number;
  branchId: string;
}

export interface ReportRow {
  id: string;
  [key: string]: string | number | boolean | null | undefined;
}

export type ReportType =
  | 'booked-sessions'
  | 'revenue'
  | 'subscriptions'
  | 'trainer-attendance'
  | 'customer-attendance'
  | 'branch-performance';

export type ReportDateFilter =
  | 'all'
  | 'today'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'custom';

export type ReportExportType = 'branch' | 'attendance' | 'revenue' | 'pending' | 'all';

export interface ReportQuery {
  filter: ReportDateFilter;
  startDate?: string;
  endDate?: string;
  branchId?: string | string[];
  trainerId?: string | string[];
  /** Which Excel/PDF section to download (separate files, not one combined report) */
  reportType?: ReportExportType;
}

export interface ReportBranchSummary {
  totalCustomers: number;
  subscriberClients: number;
  subscriberRevenue: number;
  ptClients: number;
  ptRevenue: number;
  eventClients: number;
  eventRevenue: number;
  totalRevenue: number;
  /** Collected paid amount (same as totalRevenue) */
  paidAmount: number;
  /** Cash/online payments awaiting approval */
  pendingAmount: number;
  pendingCount: number;
  failedAmount: number;
  failedCount: number;
  /** Amount collected via partial installments */
  partialPaidAmount: number;
  partialPaidCount: number;
  /** Full package value for those partial payments */
  partialPackageAmount: number;
  /** Outstanding installment balance still owed */
  amountDue: number;
  partialOpenCount: number;
  /** Booked package value for purchases in period */
  packageAmount: number;
  amountPaidPurchases: number;
}

export interface ReportBranchHighlights {
  activeTrainers: number;
  sessionsPurchased: number;
  sessionsCompleted: number;
  sessionsRemaining: number;
  sessionUtilization: number;
}

export interface ReportStaffCounts {
  generalTrainer: number;
  ptTrainer: number;
  membershipCoordinator: number;
  receptionist: number;
  manager: number;
  total: number;
  managerNames: string[];
}

export interface ReportTrainerAttendance {
  presentDays: number;
  totalDays: number;
  scheduledDays: number;
  presentFullDays: number;
  halfDays: number;
  shortDays: number;
  absentDays: number;
  weeklyOffDays: number;
  holidayDays: number;
  paidLeaveDays: number;
  lopLeaveDays: number;
  otWorkedDays: number;
  missedCheckoutCount: number;
  lateCount: number;
  totalLateMinutes: number;
  earlyExitCount: number;
  approvedOtMinutes: number;
  hasShiftSchedule: boolean;
  attendanceDisplay: string;
  attendancePercentage: number;
}

export interface ReportTrainer {
  id: string;
  name: string;
  mobile?: string;
  image?: string;
  status?: Status;
  ptClients: number;
  sessionsPurchased: number;
  sessionsCompleted: number;
  sessionsDisplay: string;
  completionPercentage: number;
  totalRevenue: number;
  utilizedRevenue: number;
  revenueUtilization: number;
  attendance: ReportTrainerAttendance;
  workingHours: string;
  branchId: string;
  branchName: string;
}

export interface ReportBranch {
  id: string;
  name: string;
  managerName?: string;
  summary: ReportBranchSummary;
  highlights: ReportBranchHighlights;
  staff?: ReportStaffCounts;
  trainers: ReportTrainer[];
}

export interface GymReport {
  branchIds: string[];
  branches: ReportBranch[];
  staff?: ReportStaffCounts;
  totals: ReportBranchSummary &
  ReportBranchHighlights & {
    branchCount: number;
    trainerCount: number;
  };
}

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_on_customer'
  | 'resolved'
  | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TicketCategory =
  | 'equipment'
  | 'facility_hygiene'
  | 'trainer_staff'
  | 'billing_subscription'
  | 'pt_session'
  | 'app_technical'
  | 'other';

export type TicketSenderRole =
  | 'customer'
  | 'employee'
  | 'branch_manager'
  | 'admin'
  | 'super_admin';

export interface TicketAttachment {
  id?: string;
  url: string;
  name?: string;
  mimeType?: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: TicketSenderRole;
  message: string;
  attachments?: TicketAttachment[];
  isInternal: boolean;
  createdAt: string;
}

export interface TicketActivityLog {
  id: string;
  ticketId: string;
  actorId?: string;
  actorName: string;
  actorRole?: string;
  action:
  | 'created'
  | 'assigned'
  | 'reassigned'
  | 'status_changed'
  | 'priority_changed'
  | 'replied'
  | 'internal_note'
  | 'resolved'
  | 'closed'
  | 'reopened';
  note?: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerMobile?: string;
  customerEmail?: string;
  customerAvatar?: string;
  branchId: string;
  branchName?: string;
  category: TicketCategory;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  source?: 'mobile_app' | 'web' | 'walk_in';
  attachments?: TicketAttachment[];
  voiceNoteUrl?: string;
  /** Not opened yet, or the client wrote again since. */
  isNew?: boolean;
  assignedToId?: string | null;
  assignedToName?: string | null;
  assignedToRole?: string | null;
  assignedByName?: string | null;
  assignedAt?: string | null;
  resolvedByName?: string | null;
  resolvedAt?: string | null;
  resolutionNote?: string | null;
  closedByName?: string | null;
  closedByRole?: string | null;
  closedAt?: string | null;
  closedReason?: string | null;
  customerRating?: number | null;
  customerFeedback?: string | null;
  lastReplyAt?: string | null;
  lastReplyByRole?: TicketSenderRole | null;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
  messages?: TicketMessage[];
  activityLogs?: TicketActivityLog[];
}

export interface TicketListParams extends PaginatedRequest {
  priority?: TicketPriority | 'all';
  category?: TicketCategory | 'all';
  assignedTo?: string;
  unassignedOnly?: boolean;
}

export interface CreateTicketPayload {
  customerId?: string;
  customerName?: string;
  customerMobile?: string;
  branchId: string;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description: string;
  assignedToId?: string;
}

export interface ReplyTicketPayload {
  ticketId: string;
  message: string;
  isInternal?: boolean;
  nextStatus?: TicketStatus;
  attachments?: TicketAttachment[];
}

export interface AssignTicketPayload {
  ticketId: string;
  assignedToId: string | null;
}

export interface UpdateTicketStatusPayload {
  ticketId: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  note?: string;
}

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'follow_up'
  | 'trial_scheduled'
  | 'converted'
  | 'lost';

export type LeadConversionStatus =
  | 'pending'
  | 'in_progress'
  | 'converted'
  | 'lost';

export type LeadSource =
  | 'walk_in'
  | 'phone'
  | 'instagram'
  | 'website'
  | 'referral'
  | 'whatsapp'
  | 'other';

export type LeadFollowUpType =
  | 'call'
  | 'whatsapp'
  | 'visit'
  | 'trial'
  | 'meeting'
  | 'other';

export type LeadFollowUpOutcome =
  | 'connected'
  | 'no_answer'
  | 'call_back_later'
  | 'interested'
  | 'trial_booked'
  | 'converted'
  | 'not_interested';

export type LeadReminderState =
  | 'none'
  | 'overdue'
  | 'due_today'
  | 'upcoming'
  | 'scheduled';

export interface LeadFollowUp {
  id: string;
  leadId: string;
  createdBy?: string | null;
  createdByName: string;
  createdByImage?: string | null;
  createdByRole?: string | null;
  followUpType: LeadFollowUpType;
  followUpDate: string;
  outcome?: LeadFollowUpOutcome | null;
  notes: string;
  leadStatus?: LeadStatus | null;
  conversionStatus?: LeadConversionStatus | null;
  nextFollowUpAt?: string | null;
  reminderEnabled: boolean;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  source: LeadSource;
  interest?: string | null;
  status: LeadStatus;
  conversionStatus: LeadConversionStatus;
  assignedTo?: string | null;
  assignedToName?: string | null;
  assignedToMobile?: string | null;
  assignedToImage?: string | null;
  assignedToType?: string | null;
  assignedToRole?: string | null;
  assignedByName?: string | null;
  assignedAt?: string | null;
  createdByName?: string | null;
  nextFollowUpAt?: string | null;
  lastFollowUpAt?: string | null;
  reminderEnabled: boolean;
  reminderSentAt?: string | null;
  reminderState: LeadReminderState;
  isOverdue: boolean;
  isDueToday: boolean;
  convertedAt?: string | null;
  lostReason?: string | null;
  notes?: string | null;
  followUpCount: number;
  lastFollowUpNotes?: string | null;
  lastFollowUpType?: LeadFollowUpType | null;
  lastFollowUpOutcome?: LeadFollowUpOutcome | null;
  createdAt: string;
  updatedAt: string;
  followUps?: LeadFollowUp[];
}

export interface LeadSummary {
  total: number;
  newCount: number;
  inProgress: number;
  converted: number;
  lost: number;
  unassigned: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  conversionRate: number;
}

export interface TrainerLeadOverviewItem {
  id: string;
  name: string;
  mobile?: string;
  email?: string | null;
  image?: string | null;
  type?: string | null;
  roleId?: number;
  roleName?: string | null;
  employeeCode?: string | null;
  branchIds: string[];
  branchNames: string[];
  leadSummary: LeadSummary;
  leads: Lead[];
}

export interface TrainerLeadOverviewResponse {
  trainers: TrainerLeadOverviewItem[];
  unassignedLeads: Lead[];
  summary: LeadSummary;
}

export interface LeadRemindersResponse {
  overdue: Lead[];
  dueToday: Lead[];
  upcoming: Lead[];
  counts: {
    overdue: number;
    dueToday: number;
    upcoming: number;
    totalActionable: number;
  };
}

export interface CreateLeadPayload {
  name: string;
  mobile: string;
  email?: string;
  branchId?: string;
  source?: LeadSource;
  interest?: string;
  status?: LeadStatus;
  conversionStatus?: LeadConversionStatus;
  assignedTo?: string | null;
  nextFollowUpAt?: string | null;
  reminderEnabled?: boolean;
  notes?: string;
  followUpNotes?: string;
  followUpType?: LeadFollowUpType;
  outcome?: LeadFollowUpOutcome;
}

export interface UpdateLeadPayload {
  name?: string;
  mobile?: string;
  email?: string | null;
  branchId?: string;
  source?: LeadSource;
  interest?: string | null;
  status?: LeadStatus;
  conversionStatus?: LeadConversionStatus;
  assignedTo?: string | null;
  nextFollowUpAt?: string | null;
  reminderEnabled?: boolean;
  lostReason?: string | null;
  notes?: string | null;
}

export interface AddLeadFollowUpPayload {
  leadId: string;
  followUpType: LeadFollowUpType;
  followUpDate?: string;
  outcome?: LeadFollowUpOutcome | null;
  notes: string;
  leadStatus?: LeadStatus;
  conversionStatus?: LeadConversionStatus;
  nextFollowUpAt?: string | null;
  reminderEnabled?: boolean;
  lostReason?: string;
}

export type ExpenseStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type ExpenseCategory =
  | 'travel'
  | 'equipment'
  | 'refreshments'
  | 'marketing'
  | 'maintenance'
  | 'other';

export interface EmployeeExpense {
  id: string;
  userId: string;
  employeeName: string;
  employeeMobile?: string | null;
  employeeRoleId?: number | null;
  employeeType?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  payrollMonth: string;
  description: string;
  receiptUrl?: string | null;
  status: ExpenseStatus;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  approvedAmount: number;
  pendingAmount: number;
}

export interface CreateExpensePayload {
  userId?: string;
  branchId?: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  description: string;
  receiptUrl?: string;
}
