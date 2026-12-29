import dayjs from 'dayjs';
import {
  App,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Input,
  Modal,
  Popover,
  Segmented,
  Select,
  Skeleton,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import {
  BarChart3,
  Download,
  Eye,
  FileSpreadsheet,
  LogOut,
  Pencil,
  Plus,
  Search,
  User,
  UserCheck,
  UserX,
} from 'lucide-react';
import type { MenuProps } from 'antd';
import { useMemo, useState } from 'react';
import { PageHeader, PageSkeleton, RowMenu, StatusBadge } from '@/components/common';
import { EmployeeAttendanceLeaveTab } from '@/components/trainers/EmployeeAttendanceLeaveTab';
import { EmployeeFormStepper } from '@/components/trainers/EmployeeFormStepper';
import { EmployeeOnboardingSummary } from '@/components/trainers/EmployeeOnboardingSummary';
import { EmployeePerformanceAnalytics } from '@/components/trainers/EmployeePerformanceAnalytics';
import { OfferLetterModal } from '@/components/trainers/OfferLetterModal';
import { TrainerLeadsTab } from '@/pages/leads/TrainerLeadsTab';
import { PAGE_SIZE_OPTIONS, TRAINER_TYPE_OPTIONS, resolveTrainerType, trainerTypeLabel, trainerTypeTagColor } from '@/constants';
import { useBranches } from '@/hooks/useBranches';
import {
  useTrainerDetails,
  useTrainerMutations,
  useTrainers,
  useTrainersAll,
  filterTrainers,
} from '@/hooks/useTrainers';
import { trainerService } from '@/services/trainer.service';
import { useAuthStore } from '@/store/auth.store';
import { useTableParams } from '@/hooks/useTableParams';
import type { Branch, EmployeeExitDetails, Trainer } from '@/types';

const EMPTY_TRAINERS: Trainer[] = [];
const EMPTY_BRANCHES: Branch[] = [];

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const resolveTrainerAvatar = (trainer?: Trainer | null) => {
  if (!trainer) return undefined;
  if (trainer.avatar) return trainer.avatar;
  const photoDoc = trainer.onboarding?.documents?.find((d) => d.docType === 'photo')?.fileUrl;
  if (photoDoc && !/\.pdf(\?|$)/i.test(photoDoc) && !/^data:application\/pdf/i.test(photoDoc)) {
    return photoDoc;
  }
  return undefined;
};

const TrainerAvatar = ({
  trainer,
  imgClassName,
  fallbackClassName,
}: {
  trainer: Trainer;
  imgClassName: string;
  fallbackClassName: string;
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = resolveTrainerAvatar(trainer);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={trainer.name}
        className={imgClassName}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span className={`${imgClassName} ${fallbackClassName}`}>
      {initials(trainer.name) || <User size={18} />}
    </span>
  );
};

/** The first branch; the others open on hover or click. */
const StaffBranches = ({ names }: { names: string[] }) => {
  if (!names.length) return <span className="staff-muted">Unassigned</span>;
  const [first, ...rest] = names;
  return (
    <span className="staff-branch">
      {first}
      {rest.length > 0 && (
        <Popover
          trigger={['hover', 'click']}
          title={`${names.length} branches`}
          content={
            <ul className="staff-branch__list">
              {names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          }
        >
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            aria-label={`See all ${names.length} branches`}
          >
            +{rest.length}
          </button>
        </Popover>
      )}
    </span>
  );
};

const StaffStatus = ({ trainer }: { trainer: Trainer }) => {
  const [tone, label] =
    trainer.status === 'inactive'
      ? ['off', 'Disabled']
      : trainer.employmentStatus === 'on_notice'
        ? ['notice', 'On notice']
        : ['on', 'Active'];
  return (
    <div className="staff-status">
      <span className={`staff-status__state is-${tone}`}>{label}</span>
      {trainer.payrollReady === false && (
        <Tooltip
          title={
            trainer.missingPayrollFields?.length
              ? `Missing for payroll: ${trainer.missingPayrollFields.join(', ')}`
              : 'Missing required payroll details'
          }
        >
          <small>Profile incomplete</small>
        </Tooltip>
      )}
    </div>
  );
};

export const TrainerList = () => {
  const user = useAuthStore((s) => s.user);
  const { message, modal } = App.useApp();
  const { params, setSearch, setBranchId, setTrainerType, setPage } = useTableParams({
    pageSize: 12,
  });
  const { data: branchesData } = useBranches({ page: 1, pageSize: 200 });
  const branchNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of branchesData?.data ?? []) map[b.id] = b.name;
    return map;
  }, [branchesData?.data]);

  const branchById = useMemo(() => {
    const map: Record<string, (typeof branchesData extends { data: (infer B)[] } | undefined ? B : never)> = {};
    for (const b of branchesData?.data ?? []) map[b.id] = b;
    return map;
  }, [branchesData?.data]);

  const { data: allTrainers, isLoading: loadingAll } = useTrainersAll();
  const { data, isLoading } = useTrainers(params, branchNameById);
  const { create, update, setStatus, initiateExit } = useTrainerMutations();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<
    'analytics' | 'onboarding' | 'attendance_leave' | 'leads'
  >('analytics');
  const { data: details, isLoading: loadingDetails } = useTrainerDetails(selectedId);

  const canViewSalary =
    user?.role === 'Super Admin' ||
    user?.role === 'Admin' ||
    user?.roleId === 1 ||
    user?.roleId === 2;

  const openAnalyticsDrawer = (id: string) => {
    setDrawerTab('analytics');
    setSelectedId(id);
  };

  const [stepperOpen, setStepperOpen] = useState(false);
  const [stepperMode, setStepperMode] = useState<'create' | 'edit' | 'exit'>('create');
  const [editing, setEditing] = useState<Trainer | null>(null);
  /** The employee just added, whose offer letter is open to check and send. */
  const [offerTrainer, setOfferTrainer] = useState<Trainer | null>(null);

  const needsOnboardingFetch =
    stepperOpen &&
    (stepperMode === 'edit' || stepperMode === 'exit') &&
    Boolean(editing?.id) &&
    !editing?.onboarding;
  const { data: editingDetails, isLoading: loadingEditingDetails } =
    useTrainerDetails(needsOnboardingFetch ? editing?.id : null);

  const resolvedEditing = useMemo(() => {
    if (!editing) return null;
    if (editing.onboarding || !editingDetails?.trainer) return editing;
    const fetched = editingDetails.trainer;
    const resolvedBranchIds = editing.branchIds?.length
      ? editing.branchIds
      : fetched.branchIds;
    return {
      ...fetched,
      branchIds: resolvedBranchIds,
      branchId: editing.branchId || fetched.branchId || resolvedBranchIds?.[0] || '',
    };
  }, [editing, editingDetails?.trainer]);

  // Export Modal state
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState<'summary' | 'detailed'>('summary');
  const [exportTrainer, setExportTrainer] = useState<Trainer | null>(null);
  const [exportDates, setExportDates] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [exportBranchId, setExportBranchId] = useState<string | undefined>(undefined);
  const [branchError, setBranchError] = useState(false);
  const [dateError, setDateError] = useState(false);
  const [exporting, setExporting] = useState(false);

  const openSummaryExport = () => {
    setExportType('summary');
    setExportTrainer(null);
    setExportDates(null);
    setExportBranchId(params.branchId);
    setBranchError(false);
    setDateError(false);
    setExportModalOpen(true);
  };

  const openDetailedExport = (trainer: Trainer) => {
    setExportType('detailed');
    setExportTrainer(trainer);
    setExportDates(null);
    setExportBranchId(trainer.branchId || params.branchId);
    setBranchError(false);
    setDateError(false);
    setExportModalOpen(true);
  };

  const handleExportDownload = async () => {
    const targetBranch = exportBranchId || (exportType === 'summary' ? params.branchId : exportTrainer?.branchId || params.branchId);

    if (!targetBranch) {
      setBranchError(true);
      message.error('Branch selection is required to export the report');
      return;
    }
    setBranchError(false);

    if (exportDates) {
      if (!exportDates[0] || !exportDates[1]) {
        setDateError(true);
        message.error('Incomplete date range. Please select both From Date and To Date.');
        return;
      }
      if (exportDates[0].isAfter(exportDates[1], 'day')) {
        setDateError(true);
        message.error('From Date cannot be after To Date');
        return;
      }
    }
    setDateError(false);

    const fromDate = exportDates?.[0] ? exportDates[0].format('YYYY-MM-DD') : undefined;
    const toDate = exportDates?.[1] ? exportDates[1].format('YYYY-MM-DD') : undefined;

    setExporting(true);
    const hideMsg = message.loading('Generating Excel report...', 0);

    try {
      if (exportType === 'summary') {
        await trainerService.downloadSummaryReport({
          branchId: targetBranch,
          fromDate,
          toDate,
        });
        message.success('Trainer Summary Excel report downloaded successfully');
      } else if (exportTrainer) {
        await trainerService.downloadDetailedReport({
          trainerId: exportTrainer.id,
          branchId: targetBranch,
          fromDate,
          toDate,
        });
        message.success(`Detailed Excel report for ${exportTrainer.name} downloaded successfully`);
      }
      setExportModalOpen(false);
    } catch (err: unknown) {
      const errMsg =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message?: string }).message)
          : 'Failed to download report';
      message.error(errMsg);
    } finally {
      hideMsg();
      setExporting(false);
    }
  };

  const stats = useMemo(() => {
    const list = filterTrainers(allTrainers ?? [], params, branchNameById);
    const branches = new Set(
      list.flatMap((t) => t.branchNames).filter(Boolean),
    ).size;
    return { total: list.length, branches };
  }, [allTrainers, params, branchNameById]);

  const selectedListItem = useMemo(
    () => (allTrainers ?? []).find((t) => t.id === selectedId) ?? null,
    [allTrainers, selectedId],
  );

  const summary = `${stats.total} ${stats.total === 1 ? 'person' : 'people'} across ${stats.branches} ${stats.branches === 1 ? 'branch' : 'branches'}`;

  const resolveRecordBranchIds = (record: Trainer): string[] => {
    if (record.branchIds && record.branchIds.length > 0) {
      return Array.from(new Set(record.branchIds.map(String)));
    }
    const namesSet = new Set(
      (record.branchNames?.length ? record.branchNames : [record.branchName])
        .filter(Boolean)
        .map((n) => n.trim().toLowerCase()),
    );
    const matchedIds = (branchesData?.data ?? [])
      .filter((b) => {
        const fullName = b.name.trim().toLowerCase();
        const shortName = shortBranch(b.name).trim().toLowerCase();
        return namesSet.has(fullName) || namesSet.has(shortName);
      })
      .map((b) => String(b.id));

    if (matchedIds.length > 0) return Array.from(new Set(matchedIds));
    return record.branchId ? [String(record.branchId)] : [];
  };

  const openCreate = () => {
    setEditing(null);
    setStepperMode('create');
    setStepperOpen(true);
  };

  const openEdit = (record: Trainer) => {
    const resolvedBranchIds = resolveRecordBranchIds(record);
    setEditing({
      ...record,
      branchIds: resolvedBranchIds,
      branchId: record.branchId || resolvedBranchIds[0] || '',
    });
    setStepperMode('edit');
    setStepperOpen(true);
  };

  const openInitiateExit = (record: Trainer) => {
    const resolvedBranchIds = resolveRecordBranchIds(record);
    setEditing({
      ...record,
      branchIds: resolvedBranchIds,
      branchId: record.branchId || resolvedBranchIds[0] || '',
    });
    setStepperMode('exit');
    setStepperOpen(true);
  };

  const handleSubmitEmployee = async (
    payload: Omit<Trainer, 'id'>,
    { openOfferLetter }: { openOfferLetter: boolean },
  ) => {
    if (editing && stepperMode === 'edit') {
      await update.mutateAsync({ id: editing.id, payload });
    } else {
      const created = await create.mutateAsync(payload);
      if (openOfferLetter) setOfferTrainer(created);
    }
    setStepperOpen(false);
  };

  const handleSubmitExit = async (id: string, exit: EmployeeExitDetails) => {
    await initiateExit.mutateAsync({ id, exit });
    setStepperOpen(false);
  };

  const confirmStatus = (record: Trainer) => {
    const disabled = record.status === 'inactive';
    modal.confirm({
      title: `${disabled ? 'Enable' : 'Disable'} ${record.name}?`,
      content: disabled
        ? 'They will be able to sign in again.'
        : 'They will be signed out and unable to sign in.',
      okText: disabled ? 'Enable' : 'Disable',
      okButtonProps: { danger: !disabled },
      centered: true,
      // A failure is already shown by the mutation.
      onOk: () =>
        setStatus
          .mutateAsync({ id: record.id, status: disabled ? 'active' : 'inactive' })
          .catch(() => undefined),
    });
  };

  const rowMenu = (record: Trainer): MenuProps['items'] => {
    const disabled = record.status === 'inactive';
    return [
      {
        key: 'view',
        icon: <Eye size={16} />,
        label: 'View details',
        onClick: () => openAnalyticsDrawer(record.id),
      },
      {
        key: 'report',
        icon: <FileSpreadsheet size={16} />,
        label: 'Download report',
        onClick: () => openDetailedExport(record),
      },
      // Nobody can end or disable their own account.
      ...(record.id === String(user?.id)
        ? []
        : [
            { type: 'divider' as const },
            {
              key: 'exit',
              icon: <LogOut size={16} />,
              label: 'Start exit',
              onClick: () => openInitiateExit(record),
            },
            {
              key: 'status',
              icon: disabled ? <UserCheck size={16} /> : <UserX size={16} />,
              label: disabled ? 'Enable login' : 'Disable login',
              danger: !disabled,
              onClick: () => confirmStatus(record),
            },
          ]),
    ];
  };

  const allTrainerCount = Array.isArray(allTrainers) ? allTrainers.length : 0;
  if (loadingAll && allTrainerCount === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="staff">
      <PageHeader
        title="Employees"
        subtitle={isLoading ? 'Loading…' : summary}
        extra={
          <>
            <Button size="large" icon={<Download size={17} />} onClick={openSummaryExport}>
              Export summary
            </Button>
            <Button size="large" type="primary" icon={<Plus size={18} />} onClick={openCreate}>
              Add employee
            </Button>
          </>
        }
      />

      <section className="staff__panel">
        <div className="staff__toolbar">
          <Input
            allowClear
            size="large"
            variant="filled"
            prefix={<Search size={17} />}
            placeholder="Search name, mobile or specialization"
            aria-label="Search employees"
            value={params.search}
            onChange={(e) => setSearch(e.target.value)}
            className="staff__search"
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            size="large"
            variant="filled"
            placeholder="All branches"
            aria-label="Branch"
            className="staff__filter"
            value={params.branchId || undefined}
            onChange={setBranchId}
            options={branchesData?.data.map((b) => ({
              value: b.id,
              label: shortBranch(b.name),
            }))}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            size="large"
            variant="filled"
            placeholder="All roles"
            aria-label="Role"
            className="staff__filter"
            value={params.trainerType}
            onChange={setTrainerType}
            options={TRAINER_TYPE_OPTIONS}
          />
        </div>

        <Table<Trainer>
          rowKey="id"
          loading={isLoading}
          dataSource={data?.data}
          className="staff__table"
          scroll={{ x: 900 }}
          onRow={(record) => ({
            onClick: () => openAnalyticsDrawer(record.id),
          })}
          rowClassName={(record) => (record.status === 'inactive' ? 'is-disabled' : '')}
          locale={{
            emptyText: <Empty description="No employees match your filters" />,
          }}
          pagination={{
            current: data?.page,
            pageSize: data?.pageSize,
            total: data?.total,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            showTotal: (total, [from, to]) => `${from}–${to} of ${total}`,
            onChange: setPage,
          }}
          columns={[
            {
              title: 'Name',
              dataIndex: 'name',
              width: 290,
              render: (_, record) => (
                <div className="staff-person">
                  <TrainerAvatar
                    trainer={record}
                    imgClassName="staff-person__avatar"
                    fallbackClassName="staff-person__avatar--fallback"
                  />
                  <div>
                    <strong>{record.name}</strong>
                    {(record.employeeCode || record.gender) && (
                      <small>
                        {[record.employeeCode, record.gender].filter(Boolean).join(' · ')}
                      </small>
                    )}
                  </div>
                </div>
              ),
            },
            {
              title: 'Role',
              dataIndex: 'trainerType',
              width: 190,
              render: (_, record) => {
                const role = trainerTypeLabel(resolveTrainerType(record));
                const skill = record.specialization?.trim();
                return (
                  <div className="staff-role">
                    <span>{role}</span>
                    {skill && skill.toLowerCase() !== role.toLowerCase() && (
                      <small title={skill}>{skill}</small>
                    )}
                  </div>
                );
              },
            },
            {
              title: 'Mobile',
              dataIndex: 'phone',
              width: 140,
              render: (phone: string) =>
                phone ? (
                  <a
                    className="staff-phone"
                    href={`tel:${phone}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {phone}
                  </a>
                ) : (
                  '—'
                ),
            },
            {
              title: 'Branch',
              dataIndex: 'branchNames',
              width: 200,
              render: (names: string[], record) => (
                <StaffBranches
                  names={(names?.length ? names : [record.branchName])
                    .filter(Boolean)
                    .map(shortBranch)}
                />
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              width: 170,
              render: (_, record) => <StaffStatus trainer={record} />,
            },
            {
              title: <span className="staff__sr">Actions</span>,
              key: 'actions',
              width: 100,
              align: 'right',
              render: (_, record) => (
                <div className="staff-actions" onClick={(e) => e.stopPropagation()}>
                  <Tooltip title="Edit">
                    <Button
                      type="text"
                      icon={<Pencil size={17} />}
                      onClick={() => openEdit(record)}
                      aria-label={`Edit ${record.name}`}
                    />
                  </Tooltip>
                  <RowMenu name={record.name} items={rowMenu(record)} />
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* Trainer Analytics Sidebar Drawer */}
      <Drawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        width="75%"
        destroyOnClose
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={18} style={{ color: '#ff5000' }} />
            <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Employee Performance & Session Analytics</span>
          </div>
        }
        className="emp-drawer"
      >
        {loadingDetails && !details ? (
          <Skeleton active paragraph={{ rows: 12 }} />
        ) : (
          (() => {
            const trainer = details?.trainer ?? selectedListItem;
            if (!trainer) return <Empty description="Employee details not found" />;

            return (
              <div className="emp-detail">
                {/* Hero Header Card */}
                <div className="emp-detail__hero">
                  <div className="emp-detail__hero-top">
                    <TrainerAvatar
                      trainer={trainer}
                      imgClassName="emp-detail__avatar"
                      fallbackClassName="emp-detail__avatar--fallback"
                    />
                    <div className="emp-detail__hero-info">
                      <h3 className="emp-detail__name">{trainer.name}</h3>
                      <div className="emp-detail__badges">
                        <StatusBadge status={trainer.status} />
                        <Tag color={trainerTypeTagColor(trainer.trainerType)}>
                          {trainerTypeLabel(trainer.trainerType)}
                        </Tag>
                        <Tag>
                          {trainer.employeeCode || `ID #${trainer.id}`}
                        </Tag>
                        {(() => {
                          const savedPct =
                            trainer.onboarding?.trainerCommission?.ptCommissionPercentage;
                          const effectivePct = savedPct ?? details?.ptCommissionPercentage;
                          if (savedPct == null && trainer.trainerType !== 'pt_trainer') {
                            return null;
                          }
                          const displayPct =
                            effectivePct != null && Number.isFinite(Number(effectivePct))
                              ? Number(Number(effectivePct).toFixed(2))
                              : 0;
                          return (
                            <Tag color={savedPct != null ? 'orange' : 'default'}>
                              PT Commission: {displayPct}%
                            </Tag>
                          );
                        })()}
                        {trainer.payrollReady === false && (
                          <Tag
                            color="gold"
                            style={{ cursor: 'pointer' }}
                            onClick={() => setDrawerTab('onboarding')}
                          >
                            Profile incomplete
                          </Tag>
                        )}
                        {details?.isCheckin !== undefined && (
                          <Tag color={details.isCheckin ? 'success' : 'default'}>
                            {details.isCheckin ? 'Checked In' : 'Checked Out'}
                          </Tag>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="emp-detail__hero-actions">
                    <div className="emp-detail__hero-actions-left">
                      <Button
                        icon={<Pencil size={16} />}
                        onClick={() => {
                          setSelectedId(null);
                          openEdit(trainer);
                        }}
                        className="emp-detail__action-btn"
                      >
                        Edit
                      </Button>
                      {trainer.id !== String(user?.id) && (
                        <Button
                          danger
                          icon={<LogOut size={16} />}
                          onClick={() => openInitiateExit(trainer)}
                          className="emp-detail__action-btn"
                        >
                          Initiate Exit
                        </Button>
                      )}
                    </div>
                    <Button
                      type="primary"
                      icon={<FileSpreadsheet size={16} />}
                      onClick={() => openDetailedExport(trainer)}
                      className="emp-detail__export-btn"
                    >
                      Download Excel Report
                    </Button>
                  </div>
                </div>

                {/* Clean View Switcher: Analytics vs Onboarding Details vs Attendance & Leave vs Leads */}
                <Segmented
                  block
                  size="large"
                  value={drawerTab}
                  onChange={(val) =>
                    setDrawerTab(
                      val as
                        | 'analytics'
                        | 'onboarding'
                        | 'attendance_leave'
                        | 'leads',
                    )
                  }
                  className="emp-detail__tabs"
                  options={[
                    { label: 'Performance & Sessions', value: 'analytics' },
                    {
                      label: (
                        <span className="emp-detail__tab-label">
                          <span>Onboarding</span>
                          {trainer.payrollReady === false && (
                            <span className="emp-detail__tab-pill">Incomplete</span>
                          )}
                        </span>
                      ),
                      value: 'onboarding',
                    },
                    { label: 'Attendance & Leave', value: 'attendance_leave' },
                    { label: 'Leads', value: 'leads' },
                  ]}
                />

                {drawerTab === 'onboarding' ? (
                  <EmployeeOnboardingSummary
                    trainer={trainer}
                    branchNameById={branchNameById}
                    branchById={branchById}
                    canViewSalary={canViewSalary}
                    onEdit={(target) => {
                      setSelectedId(null);
                      openEdit(target);
                    }}
                  />
                ) : drawerTab === 'attendance_leave' ? (
                  <EmployeeAttendanceLeaveTab
                    trainerId={trainer.id}
                    canViewSalary={canViewSalary}
                  />
                ) : drawerTab === 'leads' ? (
                  <TrainerLeadsTab
                    trainerId={trainer.id}
                    trainerName={trainer.name}
                    trainerBranchIds={trainer.branchIds}
                  />
                ) : (
                  <EmployeePerformanceAnalytics trainer={trainer} details={details} />
                )}
              </div>
            );
          })()
        )}
      </Drawer>

      {/* Add / Edit / Exit Employee Stepper Drawer */}
      <EmployeeFormStepper
        open={stepperOpen}
        mode={stepperMode}
        editing={resolvedEditing}
        loading={needsOnboardingFetch && loadingEditingDetails}
        defaultBranchId={params.branchId}
        existingTrainers={allTrainers ?? EMPTY_TRAINERS}
        branches={branchesData?.data ?? EMPTY_BRANCHES}
        currentUser={user}
        saving={create.isPending || update.isPending || initiateExit.isPending}
        onCancel={() => setStepperOpen(false)}
        onSubmitEmployee={handleSubmitEmployee}
        onSubmitExit={handleSubmitExit}
      />

      {offerTrainer && (
        <OfferLetterModal
          open
          trainer={offerTrainer}
          branchNameById={branchNameById}
          branchById={branchById}
          onClose={() => setOfferTrainer(null)}
          onEditOnboarding={openEdit}
        />
      )}

      {/* Export Report Date Selection Modal */}
      <Modal
        open={exportModalOpen}
        onCancel={() => !exporting && setExportModalOpen(false)}
        destroyOnClose
        centered
        width={500}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: '#fff0e8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ff5000',
            }}>
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#16181f' }}>
                {exportType === 'summary' ? 'Export Trainer Summary Report' : `Export Report: ${exportTrainer?.name}`}
              </h4>
              <small style={{ color: '#6f7685', fontSize: '0.78rem' }}>
                {exportType === 'summary'
                  ? 'Download Personal Trainers overview report as an Excel (.xlsx) file'
                  : 'Download 2-sheet performance & customer details report'}
              </small>
            </div>
          </div>
        }
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem' }}>
            <Button disabled={exporting} onClick={() => setExportModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="primary"
              icon={<Download size={16} />}
              loading={exporting}
              onClick={handleExportDownload}
              style={{
                background: '#ff5000',
                borderColor: '#ff5000',
                fontWeight: 600,
                borderRadius: 10,
                boxShadow: '0 3px 10px rgba(255, 80, 0, 0.22)',
              }}
            >
              Download Excel (.xlsx)
            </Button>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', paddingTop: '0.75rem' }}>
          {/* Context Card */}
          {exportType === 'detailed' && exportTrainer ? (
            <div style={{
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: '#f8fafc',
              border: '1px solid rgba(22, 24, 31, 0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
            }}>
              {exportTrainer.avatar ? (
                <img src={exportTrainer.avatar} alt="" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} />
              ) : (
                <span style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: '#fff0e8',
                  color: '#ff5000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}>
                  {initials(exportTrainer.name) || <User size={18} />}
                </span>
              )}
              <div>
                <strong style={{ fontSize: '0.95rem', color: '#16181f', display: 'block' }}>
                  {exportTrainer.name}
                </strong>
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: 2, alignItems: 'center' }}>
                  <Tag color={trainerTypeTagColor(exportTrainer.trainerType)} style={{ borderRadius: 6, fontWeight: 600, fontSize: '0.72rem' }}>
                    {trainerTypeLabel(exportTrainer.trainerType)}
                  </Tag>
                  {exportTrainer.phone && (
                    <span style={{ fontSize: '0.78rem', color: '#6f7685' }}>
                      {exportTrainer.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: '#f8fafc',
              border: branchError ? '1px solid #ff4d4f' : '1px solid rgba(22, 24, 31, 0.08)',
              transition: 'border-color 0.2s ease',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#6f7685', fontWeight: 600 }}>
                  Target Branch <span style={{ color: '#ff4d4f' }}>*</span>
                </span>
                {branchError && (
                  <span style={{ fontSize: '0.75rem', color: '#ff4d4f', fontWeight: 600 }}>
                    Selection Required
                  </span>
                )}
              </div>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                style={{ width: '100%' }}
                placeholder="Select Branch (Required)"
                status={branchError ? 'error' : ''}
                value={exportBranchId}
                onChange={(val) => {
                  setExportBranchId(val);
                  if (val) setBranchError(false);
                }}
                options={[
                  { value: 'all', label: 'All Branches' },
                  ...(branchesData?.data.map((b) => ({
                    value: String(b.id),
                    label: shortBranch(b.name),
                  })) ?? []),
                ]}
              />
              {branchError && (
                <small style={{ color: '#ff4d4f', fontSize: '0.75rem', marginTop: 4, display: 'block' }}>
                  Please select a branch to generate the trainer summary report.
                </small>
              )}
            </div>
          )}

          {/* Quick Presets */}
          <div>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#16181f', display: 'block', marginBottom: '0.5rem' }}>
              Quick Date Presets
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {[
                { label: 'This Month', range: [dayjs().startOf('month'), dayjs()] },
                { label: 'Last 30 Days', range: [dayjs().subtract(30, 'day'), dayjs()] },
                { label: 'This Year', range: [dayjs().startOf('year'), dayjs().endOf('year')] },
                { label: 'All Time', range: null },
              ].map((preset) => (
                <Tag
                  key={preset.label}
                  onClick={() => {
                    setExportDates(preset.range as [dayjs.Dayjs, dayjs.Dayjs] | null);
                    setDateError(false);
                  }}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    background:
                      (preset.range === null && !exportDates) ||
                        (exportDates &&
                          preset.range &&
                          exportDates[0]?.isSame(preset.range[0], 'day') &&
                          exportDates[1]?.isSame(preset.range[1], 'day'))
                        ? '#ff5000'
                        : '#f1f3f6',
                    color:
                      (preset.range === null && !exportDates) ||
                        (exportDates &&
                          preset.range &&
                          exportDates[0]?.isSame(preset.range[0], 'day') &&
                          exportDates[1]?.isSame(preset.range[1], 'day'))
                        ? '#ffffff'
                        : '#4b5563',
                    border: 'none',
                  }}
                >
                  {preset.label}
                </Tag>
              ))}
            </div>
          </div>

          {/* Custom Date Range Picker */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#16181f' }}>
                Custom Date Range (YYYY-MM-DD)
              </span>
              {dateError && (
                <span style={{ fontSize: '0.75rem', color: '#ff4d4f', fontWeight: 600 }}>
                  Selection Invalid
                </span>
              )}
            </div>
            <DatePicker.RangePicker
              style={{ width: '100%', borderRadius: 10 }}
              format="YYYY-MM-DD"
              status={dateError ? 'error' : ''}
              value={exportDates}
              onChange={(dates) => {
                setExportDates(dates);
                if (!dates || (dates[0] && dates[1])) setDateError(false);
              }}
            />
            {dateError && (
              <small style={{ color: '#ff4d4f', fontSize: '0.75rem', marginTop: 4, display: 'block' }}>
                Incomplete date range. Please select both From Date and To Date.
              </small>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
