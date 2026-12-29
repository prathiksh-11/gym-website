import {
  Button,
  Checkbox,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Select,
} from 'antd';
import {
  Dumbbell,
  Layers,
  Percent,
  Tag,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader, StatusBadge, PageSkeleton, confirmDelete } from '@/components/common';
import { useBranches } from '@/hooks/useBranches';
import {
  useSessionMutations,
  useSessions,
  useSessionsAll,
} from '@/hooks/useSessions';
import { useAuthStore } from '@/store/auth.store';
import { useTableParams } from '@/hooks/useTableParams';
import type { PtSession } from '@/types';
import { formatCurrency } from '@/utils/format';

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

const GST_TYPE_OPTIONS = [
  { value: 'exclusive', label: 'GST Exclusive' },
  { value: 'inclusive', label: 'GST Inclusive' },
];

const GST_PERCENTAGE_OPTIONS = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
];

const gstLabel = (type?: string, percentage?: number) => {
  const pct = Number.isFinite(percentage) ? Number(percentage) : 0;
  if (type === 'inclusive') return `${pct}% GST included`;
  return `${pct}% GST extra`;
};

const parseFeatures = (raw?: string): string[] => {
  if (!raw || typeof raw !== 'string') return [];
  const cleaned = raw.trim();
  if (!cleaned) return [];

  // If explicit delimiters exist (*, •, ,, |, ;, \n, bullet unicode)
  if (/[*•,|\n;\u2022]/.test(cleaned)) {
    return cleaned
      .split(/[*•,|\n;\u2022]+/)
      .map((f) => f.replace(/^[-*\s]+|[-*\s]+$/g, '').trim())
      .filter((f) => f.length > 0);
  }

  // Known fitness tags fallback if no delimiters are present
  const knownKeywords = [
    'Strength Training',
    'Muscle Building',
    'Functional Training',
    'Core Training',
    'Cardio Training',
    'Endurance Training',
    'Weight Loss',
    'Fat Loss',
    'HIIT',
    'Flexibility',
    'Mobility',
    'Personal Training',
    'Body Building',
    'CrossFit',
    'Boxing',
    'Yoga',
    'Pilates',
  ];

  let remaining = cleaned;
  const found: string[] = [];

  for (const kw of knownKeywords) {
    const reg = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    if (reg.test(remaining)) {
      found.push(kw);
      remaining = remaining.replace(reg, '').trim();
    }
  }

  if (found.length > 0) {
    if (remaining.replace(/[-*\s]/g, '').length > 0) {
      found.push(remaining.trim());
    }
    return found;
  }

  return [cleaned];
};

export const SessionList = () => {
  const user = useAuthStore((s) => s.user);
  const { params, setSearch, setStatus, setBranchId, setPage } = useTableParams({
    pageSize: 12,
  });
  const { data: branchesData } = useBranches({ page: 1, pageSize: 200 });
  const { data: allSessions, isLoading: loadingAll } = useSessionsAll();
  const { data, isLoading } = useSessions(params);
  const { create, update, remove } = useSessionMutations();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PtSession | null>(null);
  const [form] = Form.useForm();
  const partiallyAllow = Form.useWatch('partiallyAllow', form);

  const stats = useMemo(() => {
    const list = allSessions ?? [];
    const active = list.filter((s) => s.status === 'active').length;
    const partial = list.filter((s) => s.partiallyAllow).length;
    return { total: list.length, active, partial };
  }, [allSessions]);

  const roleHint =
    user?.role === 'Super Admin'
      ? 'PT packages across every club'
      : 'PT packages for your assigned branches';

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      status: 'active',
      qty: 1,
      price: 0,
      gstType: 'exclusive',
      gstPercentage: 5,
      partiallyAllow: false,
      installmentAmount: undefined,
    });
    setOpen(true);
  };

  const openEdit = (record: PtSession) => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      branchId: record.branchId,
      sessionFeature: record.sessionFeature,
      qty: record.qty,
      price: record.price,
      gstType: record.gstType ?? 'exclusive',
      gstPercentage: record.gstPercentage ?? 5,
      partiallyAllow: record.partiallyAllow,
      installmentAmount: record.installmentAmount ?? undefined,
      status: record.status,
    });
    setOpen(true);
  };

  const onSubmit = async () => {
    const values = await form.validateFields();
    const branch = branchesData?.data.find((b) => b.id === values.branchId);
    const payload: Omit<PtSession, 'id'> = {
      name: values.name,
      branchId: values.branchId,
      branchName: branch?.name ?? editing?.branchName ?? '',
      sessionFeature: values.sessionFeature ?? '',
      qty: Number(values.qty),
      price: Number(values.price),
      gstType: values.gstType,
      gstPercentage: Number(values.gstPercentage),
      partiallyAllow: Boolean(values.partiallyAllow),
      installmentAmount: values.partiallyAllow
        ? Number(values.installmentAmount)
        : null,
      status: values.status,
    };

    if (editing) await update.mutateAsync({ id: editing.id, payload });
    else await create.mutateAsync(payload);
    setOpen(false);
  };

  if (loadingAll && !allSessions) {
    return <PageSkeleton variant="cards" />;
  }

  return (
    <div className="sess">
      <PageHeader
        title="PT Packages"
        subtitle={roleHint}
        statsLoading={loadingAll}
        stats={[
          { label: 'Total packages', value: stats.total },
          { label: 'Active', value: stats.active, tone: 'green' },
          { label: 'Installment plans', value: stats.partial, tone: 'blue' },
        ]}
        extra={
          <Button type="primary" icon={<PlusIcon className="admin-icon" />} onClick={openCreate}>
            Add session
          </Button>
        }
      />

      <section className="sess__panel">
        <div className="sess__toolbar">
          <Input
            allowClear
            size="large"
            prefix={<SearchIcon className="admin-icon" />}
            placeholder="Search package, features, branch…"
            value={params.search}
            onChange={(e) => setSearch(e.target.value)}
            className="sess__search"
          />
          <Select
            allowClear
            size="large"
            placeholder="Status"
            className="sess__filter"
            value={params.status}
            onChange={setStatus}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            size="large"
            placeholder="Branch"
            className="sess__filter sess__filter--wide"
            value={params.branchId}
            onChange={setBranchId}
            options={[
              { value: '', label: 'All Branches' },
              ...(branchesData?.data.map((b) => ({
                value: b.id,
                label: shortBranch(b.name),
              })) || []),
            ]}
          />
        </div>

        {isLoading && !data?.data?.length ? (
          <PageSkeleton variant="cards" />
        ) : !data?.data?.length ? (
          <Empty description="No session packages found" />
        ) : (
          <div className="sess__grid">
            {data.data.map((session) => {
              const features = parseFeatures(session.sessionFeature);
              const maxVisible = 3;
              const visibleChips =
                features.length > 4 ? features.slice(0, maxVisible) : features;
              const remainingCount =
                features.length > 4 ? features.length - maxVisible : 0;
              const hiddenFeaturesText =
                remainingCount > 0 ? features.slice(maxVisible).join(' • ') : '';

              return (
                <article
                  key={session.id}
                  className={`sess-card${session.status === 'inactive' ? ' sess-card--inactive' : ''}`}
                >
                  <div
                    className={`sess-card__media${session.image ? '' : ' sess-card__media--empty'}`}
                    style={
                      session.image
                        ? { backgroundImage: `url(${session.image})` }
                        : undefined
                    }
                  >
                    {!session.image && (
                      <span className="sess-card__fallback" aria-hidden>
                        <Dumbbell size={34} strokeWidth={1.5} />
                      </span>
                    )}
                    <StatusBadge status={session.status} />
                    <div className="sess-card__price">
                      <strong>{formatCurrency(session.price)}</strong>
                    </div>
                  </div>

                  <div className="sess-card__body">
                    <div className="sess-card__header">
                      <h3 className="sess-card__title" title={session.name}>
                        {session.name}
                      </h3>
                      <span
                        className="sess-card__branch-badge"
                        title={session.branchName}
                      >
                        {shortBranch(session.branchName)}
                      </span>
                    </div>

                    <div className="sess-card__features-wrapper">
                      {features.length > 0 ? (
                        <div className="sess-card__features">
                          {visibleChips.map((chip, idx) => (
                            <span
                              key={`${chip}-${idx}`}
                              className="sess-card__chip"
                            >
                              <span className="sess-card__chip-dot" />
                              {chip}
                            </span>
                          ))}
                          {remainingCount > 0 && (
                            <span
                              className="sess-card__chip sess-card__chip--more"
                              title={hiddenFeaturesText}
                            >
                              +{remainingCount} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="sess-card__no-features">
                          No features listed
                        </p>
                      )}
                    </div>

                    <div className="sess-card__footer-info">
                      <div className="sess-card__meta-row">
                        <span className="sess-card__gst-badge">
                          <Tag size={13} />
                          {gstLabel(session.gstType, session.gstPercentage)}
                        </span>
                        <span className="sess-card__qty-badge">
                          <Layers size={13} />
                          <span>
                            <strong>{session.qty}</strong> sessions
                          </span>
                        </span>
                      </div>

                      {session.partiallyAllow &&
                        session.installmentAmount != null ? (
                        <div className="sess-card__installment-badge">
                          <Percent size={13} />
                          <span>
                            EMI:{' '}
                            <strong>
                              {formatCurrency(session.installmentAmount)}
                            </strong>
                          </span>
                        </div>
                      ) : (
                        <div className="sess-card__installment-badge sess-card__installment-badge--full">
                          <Tag size={13} />
                          <span>Full price option</span>
                        </div>
                      )}
                    </div>

                    <div className="sess-card__actions">
                      <Button
                        type="text"
                        icon={<PencilIcon className="admin-icon" />}
                        onClick={() => openEdit(session)}
                        className="sess-card__btn-edit"
                      >
                        Edit
                      </Button>
                      <Button
                        type="text"
                        danger
                        icon={<Trash2Icon className="admin-icon" />}
                        onClick={() =>
                          confirmDelete({
                            title: 'Delete session package?',
                            onOk: () => remove.mutateAsync(session.id),
                          })
                        }
                        className="sess-card__btn-delete"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {data && data.total > (data.pageSize ?? 12) && (
          <div className="sess__pager">
            <button
              type="button"
              disabled={(data.page ?? 1) <= 1}
              onClick={() => setPage((data.page ?? 1) - 1)}
            >
              Previous
            </button>
            <span>
              Page {data.page} · {data.total} packages
            </span>
            <button
              type="button"
              disabled={
                (data.page ?? 1) * (data.pageSize ?? 12) >= (data.total ?? 0)
              }
              onClick={() => setPage((data.page ?? 1) + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>

      <Drawer
        title={editing ? 'Edit session package' : 'Add session package'}
        open={open}
        onClose={() => setOpen(false)}
        width={480}
        destroyOnHidden
        extra={
          <Button
            type="primary"
            onClick={() => void onSubmit()}
            loading={create.isPending || update.isPending}
          >
            Save
          </Button>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Session name"
            rules={[{ required: true, message: 'Enter session name' }]}
          >
            <Input placeholder="High Intensity Power" />
          </Form.Item>

          <Form.Item
            name="branchId"
            label="Branch"
            rules={[{ required: true, message: 'Select a branch' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select branch"
              options={branchesData?.data.map((b) => ({
                value: b.id,
                label: shortBranch(b.name),
              }))}
            />
          </Form.Item>

          <Form.Item
            name="sessionFeature"
            label="Session features"
            rules={[{ required: true, message: 'Enter session features' }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="e.g. HIIT, Cardio, Strength"
            />
          </Form.Item>

          <Form.Item name="partiallyAllow" valuePropName="checked">
            <Checkbox
              onChange={(e) => {
                if (!e.target.checked) {
                  form.setFieldValue('installmentAmount', undefined);
                }
              }}
            >
              Partially allow
            </Checkbox>
          </Form.Item>

          <div className="sess-form-row">
            <Form.Item
              name="qty"
              label="Qty"
              rules={[{ required: true, message: 'Enter qty' }]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <InputNumber min={1} step={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              name="price"
              label="Price"
              rules={[{ required: true, message: 'Enter price' }]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <div className="sess-form-row" style={{ marginTop: 24 }}>
            <Form.Item
              name="gstType"
              label="GST type"
              rules={[{ required: true, message: 'Select GST type' }]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <Select options={GST_TYPE_OPTIONS} />
            </Form.Item>
            <Form.Item
              name="gstPercentage"
              label="GST percentage"
              rules={[{ required: true, message: 'Select GST percentage' }]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <Select options={GST_PERCENTAGE_OPTIONS} />
            </Form.Item>
          </div>

          {partiallyAllow ? (
            <Form.Item
              name="installmentAmount"
              label="Initial Payment Amount"
              rules={[
                { required: true, message: 'Enter minimum amount' },
                {
                  type: 'number',
                  min: 0,
                  message: 'Installment amount must be zero or greater',
                },
              ]}
              style={{ marginTop: 24 }}
            >
              <InputNumber
                min={0}
                precision={2}
                style={{ width: '100%' }}
                placeholder="e.g. 500"
              />
            </Form.Item>
          ) : null}

          <Form.Item
            name="status"
            label="Status"
            rules={[{ required: true }]}
            style={{ marginTop: 24 }}
          >
            <Select
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
};
