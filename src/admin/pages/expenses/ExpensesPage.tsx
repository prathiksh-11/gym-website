import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { ReceiptIndianRupee } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageSkeleton } from '@/components/common';
import { PAGE_SIZE_OPTIONS } from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { useExpenseMutations, useExpenses } from '@/hooks/useExpenses';
import { useTrainersAll } from '@/hooks/useTrainers';
import { useAuthStore } from '@/store/auth.store';
import type {
  CreateExpensePayload,
  EmployeeExpense,
  ExpenseCategory,
  ExpenseStatus,
} from '@/types';
import { formatCurrency } from '@/utils/format';

const CATEGORY_OPTIONS: { value: ExpenseCategory; label: string }[] = [
  { value: 'travel', label: 'Travel / Fuel' },
  { value: 'equipment', label: 'Equipment / Supplies' },
  { value: 'refreshments', label: 'Client Refreshments' },
  { value: 'marketing', label: 'Marketing / Events' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'other', label: 'Other' },
];

const resolveBackendOrigin = () => {
  const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
  if (!apiBase) return '';
  try {
    return new URL(apiBase).origin;
  } catch {
    return apiBase.replace(/\/api\/?$/, '');
  }
};

const parseReceiptUrls = (raw?: string | null): string[] => {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  let list: string[] = [trimmed];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        list = parsed.map((v) => String(v ?? '').trim()).filter(Boolean);
      }
    } catch {
      list = [trimmed];
    }
  }
  const origin = resolveBackendOrigin();
  return list.map((u) => {
    if (/^https?:\/\//i.test(u)) return u;
    if (!origin) return u;
    return `${origin}${u.startsWith('/') ? '' : '/'}${u}`;
  });
};

const STATUS_META: Record<ExpenseStatus, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'orange' },
  approved: { label: 'Approved', color: 'green' },
  rejected: { label: 'Rejected', color: 'red' },
  cancelled: { label: 'Cancelled', color: 'default' },
};

export const ExpensesPage = () => {
  const user = useAuthStore((s) => s.user);
  const isBranchManager = user?.role === 'Branch Manager';

  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<dayjs.Dayjs | null>(dayjs());
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<EmployeeExpense | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [previewReceipts, setPreviewReceipts] = useState<{
    title: string;
    urls: string[];
  } | null>(null);
  const [form] = Form.useForm();

  const { data: branches = [] } = useBranchesAll();
  const { data: trainers = [] } = useTrainersAll();
  const { data, isLoading, isFetching, refetch } = useExpenses({
    branchId: branchFilter,
    status: statusFilter,
    category: categoryFilter,
    month: monthFilter ? monthFilter.format('YYYY-MM') : undefined,
    search,
  });
  const { submit, approve, reject } = useExpenseMutations();

  const visibleBranches = useMemo(() => {
    if (!isBranchManager) return branches;
    const allowed = new Set(
      (user?.branchIds?.length
        ? user.branchIds
        : user?.branchId
          ? [user.branchId]
          : []
      ).map(String),
    );
    if (!allowed.size) return branches;
    return branches.filter((b) => allowed.has(String(b.id)));
  }, [branches, isBranchManager, user?.branchId, user?.branchIds]);

  const activeEmployees = useMemo(
    () => trainers.filter((t) => t.status !== 'inactive'),
    [trainers],
  );

  const items = data?.items ?? [];
  const summary = data?.summary;

  const handleCreate = async (values: Record<string, unknown>) => {
    const payload: CreateExpensePayload = {
      userId: values.userId ? String(values.userId) : undefined,
      branchId: values.branchId ? String(values.branchId) : undefined,
      category: values.category as ExpenseCategory,
      amount: Number(values.amount),
      expenseDate: (values.expenseDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      description: String(values.description).trim(),
      receiptUrl: values.receiptUrl ? String(values.receiptUrl).trim() : undefined,
    };
    await submit.mutateAsync(payload);
    setAddOpen(false);
    form.resetFields();
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    await reject.mutateAsync({ id: rejectTarget.id, reason: rejectReason.trim() });
    setRejectTarget(null);
    setRejectReason('');
  };

  const columns: ColumnsType<EmployeeExpense> = [
    {
      title: 'Employee',
      dataIndex: 'employeeName',
      render: (_, r) => (
        <div>
          <strong style={{ color: '#16181f', display: 'block' }}>
            {r.employeeName}
          </strong>
          {r.employeeMobile ? (
            <span style={{ fontSize: 12, color: '#6f7685' }}>
              {r.employeeMobile}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      render: (cat: ExpenseCategory) => (
        <Tag style={{ borderRadius: 8 }}>
          {CATEGORY_OPTIONS.find((c) => c.value === cat)?.label ?? cat}
        </Tag>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      render: (amt: number) => (
        <strong style={{ color: '#16181f' }}>{formatCurrency(amt)}</strong>
      ),
    },
    {
      title: 'Date & Branch',
      dataIndex: 'expenseDate',
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 500 }}>
            {dayjs(r.expenseDate).format('DD MMM YYYY')}
          </div>
          <div style={{ fontSize: 12, color: '#6f7685' }}>
            {r.branchName || '—'}
          </div>
        </div>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      ellipsis: true,
      render: (desc: string, r) => {
        const urls = parseReceiptUrls(r.receiptUrl);
        return (
          <div>
            <span>{desc}</span>
            {urls.length > 0 ? (
              <div>
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, height: 'auto', fontSize: 12, color: '#ff5000' }}
                  onClick={() =>
                    setPreviewReceipts({
                      title: `${r.employeeName} — Receipt${urls.length > 1 ? `s (${urls.length})` : ''}`,
                      urls,
                    })
                  }
                >
                  {urls.length > 1 ? `View receipts (${urls.length})` : 'View receipt'}
                </Button>
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (status: ExpenseStatus, r) => {
        const meta = STATUS_META[status] ?? { label: status, color: 'default' };
        return (
          <div>
            <Tag color={meta.color} style={{ borderRadius: 8, fontWeight: 600 }}>
              {meta.label}
            </Tag>
            {r.rejectionReason ? (
              <div style={{ fontSize: 11.5, color: '#dc2626', marginTop: 2 }}>
                {r.rejectionReason}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 130,
      render: (_, r) => {
        if (r.status !== 'pending') {
          return (
            <span style={{ fontSize: 12, color: '#6f7685' }}>
              {r.reviewedByName ? `By ${r.reviewedByName}` : '—'}
            </span>
          );
        }
        const isSelf = r.userId === String(user?.id) && user?.roleId !== 1;
        if (isSelf) {
          return <span style={{ fontSize: 12, color: '#6f7685' }}>Awaiting review</span>;
        }
        return (
          <div style={{ display: 'flex', gap: 4 }}>
            <Popconfirm
              title="Approve this expense?"
              description="Approved amount will be added to Monthly Salary & Payout."
              okText="Approve"
              onConfirm={() => void approve.mutateAsync(r.id)}
            >
              <Tooltip title="Approve">
                <Button
                  type="text"
                  icon={<CheckCircleOutlined style={{ color: '#16a34a' }} />}
                />
              </Tooltip>
            </Popconfirm>
            <Tooltip title="Reject">
              <Button
                type="text"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => {
                  setRejectTarget(r);
                  setRejectReason('');
                }}
              />
            </Tooltip>
          </div>
        );
      },
    },
  ];

  if (isLoading && !data) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="emp">
      <header className="emp__hero">
        <div>
          <p className="emp__kicker">Payroll &amp; Reimbursements</p>
          <h1>Employee Expenses</h1>
          <p className="emp__sub">
            Review and approve staff expense claims. Approved claims are automatically added to Monthly Salary &amp; Payout.
          </p>
        </div>
        <div className="emp__hero-actions">
          <div className="emp__hero-meta">
            <ReceiptIndianRupee size={18} style={{ color: '#ff5000' }} />
            <div>
              <strong>{formatCurrency(summary?.approvedAmount ?? 0)}</strong>
              <span>approved</span>
            </div>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => {
              form.setFieldsValue({
                userId: user?.id,
                branchId: visibleBranches[0]?.id,
                category: 'travel',
                expenseDate: dayjs(),
              });
              setAddOpen(true);
            }}
          >
            Add Expense
          </Button>
          <Button
            size="large"
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => void refetch()}
          >
            Refresh
          </Button>
        </div>
      </header>

      <section className="coupon__stats" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <article className="coupon-stat">
          <span>Total Claims</span>
          <strong>{summary?.total ?? 0}</strong>
        </article>
        <article className="coupon-stat">
          <span>Pending Approval</span>
          <strong>{summary?.pending ?? 0}</strong>
        </article>
        <article className="coupon-stat">
          <span>Approved Claims</span>
          <strong>{summary?.approved ?? 0}</strong>
        </article>
        <article className="coupon-stat">
          <span>Approved Payout</span>
          <strong>{formatCurrency(summary?.approvedAmount ?? 0)}</strong>
        </article>
      </section>

      <section className="emp__panel">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search employee or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <DatePicker
            picker="month"
            size="large"
            allowClear
            value={monthFilter}
            onChange={setMonthFilter}
            format="MMM YYYY"
            placeholder="All Months"
          />
          <Select
            size="large"
            value={branchFilter}
            onChange={setBranchFilter}
            options={[
              { value: 'all', label: 'All Branches' },
              ...visibleBranches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
          <Select
            size="large"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />
          <Select
            size="large"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'all', label: 'All Categories' },
              ...CATEGORY_OPTIONS,
            ]}
          />
        </div>

        <Table<EmployeeExpense>
          rowKey="id"
          loading={isLoading}
          dataSource={items}
          className="emp__table"
          locale={{ emptyText: <Empty description="No expense claims found" /> }}
          pagination={{
            pageSize: 12,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            showTotal: (total) => `${total} ${total === 1 ? 'expense' : 'expenses'}`,
          }}
          columns={columns}
        />
      </section>

      <Modal
        open={addOpen}
        onCancel={() => setAddOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submit.isPending}
        destroyOnClose
        centered
        title="Add Expense Claim"
        okText="Submit for Approval"
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="userId" label="Employee">
            <Select
              showSearch
              optionFilterProp="label"
              options={activeEmployees.map((e) => ({
                value: e.id,
                label: `${e.name}${e.phone ? ` (${e.phone})` : ''}`,
              }))}
            />
          </Form.Item>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="category"
              label="Category"
              rules={[{ required: true }]}
            >
              <Select options={CATEGORY_OPTIONS} />
            </Form.Item>
            <Form.Item
              name="amount"
              label="Amount (₹)"
              rules={[{ required: true, message: 'Enter amount' }]}
            >
              <InputNumber min={1} style={{ width: '100%' }} prefix="₹" />
            </Form.Item>
            <Form.Item
              name="expenseDate"
              label="Expense Date"
              rules={[{ required: true }]}
            >
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
            <Form.Item name="branchId" label="Branch">
              <Select
                options={visibleBranches.map((b) => ({
                  value: b.id,
                  label: b.name,
                }))}
              />
            </Form.Item>
          </div>
          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Enter expense details' }]}
          >
            <Input.TextArea rows={2} placeholder="Purpose of expense..." />
          </Form.Item>
          <Form.Item name="receiptUrl" label="Receipt URL (Optional)">
            <Input placeholder="https://..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        onOk={() => void handleReject()}
        confirmLoading={reject.isPending}
        okButtonProps={{ danger: true, disabled: !rejectReason.trim() }}
        okText="Reject Expense"
        title="Reject Expense Claim"
        centered
      >
        <p style={{ color: '#6f7685', marginBottom: 10 }}>
          Provide a reason for rejecting {rejectTarget?.employeeName}&apos;s{' '}
          {rejectTarget ? formatCurrency(rejectTarget.amount) : ''} claim:
        </p>
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Missing receipt or outside policy..."
        />
      </Modal>

      <Modal
        open={Boolean(previewReceipts)}
        onCancel={() => setPreviewReceipts(null)}
        footer={null}
        centered
        width={640}
        title={previewReceipts?.title ?? 'Receipt'}
      >
        {previewReceipts ? (
          <Image.PreviewGroup>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              {previewReceipts.urls.map((url, idx) =>
                /\.pdf(\?|$)/i.test(url) ? (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid rgba(22,24,31,0.12)',
                      color: '#ff5000',
                      fontWeight: 600,
                    }}
                  >
                    Open PDF Receipt {idx + 1}
                  </a>
                ) : (
                  <Image
                    key={idx}
                    src={url}
                    alt={`Receipt ${idx + 1}`}
                    width={180}
                    height={180}
                    style={{ objectFit: 'cover', borderRadius: 10 }}
                  />
                ),
              )}
            </div>
          </Image.PreviewGroup>
        ) : null}
      </Modal>
    </div>
  );
};

