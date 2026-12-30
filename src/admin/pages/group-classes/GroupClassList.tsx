import {
  DeleteOutlined,
  EditOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Button,
  Drawer,
  Empty,
  Form,
  Input,
  Select,
  Space,
  Table,
  Tag,
  TimePicker,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import { Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageSkeleton, confirmDelete } from '@/components/common';
import { GroupClassBookingsDrawer } from '@/components/group-classes/GroupClassBookingsDrawer';
import { useBranches } from '@/hooks/useBranches';
import {
  useGroupClassCategories,
  useGroupClasses,
  useGroupClassesAll,
  useGroupClassMutations,
} from '@/hooks/useGroupClasses';
import { useTableParams } from '@/hooks/useTableParams';
import type { GroupClass, GroupClassStatus, WeekDay } from '@/types';
import {
  SHORT_DAY_LABEL,
  WEEK_DAYS,
  formatClassDateChip,
  formatTime12h,
  getNextClassDate,
} from '@/utils/group-class';

const DAY_OPTIONS = WEEK_DAYS.map((day) => ({
  value: day,
  label: day,
}));

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*[-–—]?\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*[-–—]?\s*/i, '')
    .replace(/^[-–—]\s*/, '')
    .trim() || name;

interface GroupClassFormValues {
  branchId: string;
  title: string;
  category: string;
  daysOfWeek: WeekDay[];
  timeRange: [Dayjs, Dayjs];
  status: GroupClassStatus;
  description?: string;
}

export const GroupClassList = () => {
  const { params, setSearch, setStatus, setBranchId, setPage } = useTableParams({
    pageSize: 12,
  });
  const [selectedDay, setSelectedDay] = useState<WeekDay | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<GroupClass | undefined>();
  const [bookingsFor, setBookingsFor] = useState<GroupClass | undefined>();
  const [form] = Form.useForm<GroupClassFormValues>();

  const { data: branchesData } = useBranches({ page: 1, pageSize: 200 });
  const branches = branchesData?.data ?? [];

  const branchNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of branches) map[b.id] = shortBranch(b.name);
    return map;
  }, [branches]);

  const { data: allClasses = [] } = useGroupClassesAll();
  const { data: dbCategories = [] } = useGroupClassCategories();
  const { data, isLoading } = useGroupClasses(
    { ...params, day: selectedDay },
    branchNameById,
  );
  const { create, update, remove } = useGroupClassMutations();

  const categoryOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of dbCategories) {
      const trimmed = c.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.set(trimmed.toLowerCase(), trimmed);
      }
    }
    for (const cls of allClasses) {
      const trimmed = (cls.category ?? '').trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.set(trimmed.toLowerCase(), trimmed);
      }
    }
    return Array.from(seen.values())
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value }));
  }, [dbCategories, allClasses]);

  const items = data?.data ?? [];
  const total = data?.total ?? 0;

  const activeCount = useMemo(
    () => allClasses.filter((c) => c.status === 'active').length,
    [allClasses],
  );
  const branchCoverageCount = useMemo(
    () => new Set(allClasses.map((c) => c.branchId)).size,
    [allClasses],
  );

  const openCreate = () => {
    setEditing(undefined);
    form.resetFields();
    form.setFieldsValue({
      status: 'active',
      branchId: params.branchId ?? branches[0]?.id,
      timeRange: [
        dayjs('2000-01-01 07:00', 'YYYY-MM-DD HH:mm'),
        dayjs('2000-01-01 07:45', 'YYYY-MM-DD HH:mm'),
      ],
    });
    setDrawerOpen(true);
  };

  const openEdit = (item: GroupClass) => {
    setEditing(item);
    form.setFieldsValue({
      branchId: item.branchId,
      title: item.title,
      category: item.category,
      daysOfWeek: item.daysOfWeek,
      timeRange: [
        dayjs(`2000-01-01 ${item.startTime}`, 'YYYY-MM-DD HH:mm'),
        dayjs(`2000-01-01 ${item.endTime}`, 'YYYY-MM-DD HH:mm'),
      ],
      status: item.status,
      description: item.description,
    });
    setDrawerOpen(true);
  };

  const handleSubmit = async (values: GroupClassFormValues) => {
    const payload: Omit<GroupClass, 'id'> = {
      branchId: values.branchId,
      branchName: branchNameById[values.branchId] ?? 'Branch',
      title: values.title.trim(),
      category: values.category,
      daysOfWeek: values.daysOfWeek,
      startTime: values.timeRange[0].format('HH:mm'),
      endTime: values.timeRange[1].format('HH:mm'),
      status: values.status,
      description: values.description?.trim() || undefined,
    };

    if (editing) {
      await update.mutateAsync({ id: editing.id, payload });
    } else {
      await create.mutateAsync(payload);
    }
    setDrawerOpen(false);
    setEditing(undefined);
    form.resetFields();
  };

  if (isLoading && !items.length) return <PageSkeleton variant="list" />;

  const columns: ColumnsType<GroupClass> = [
    {
      title: 'Class',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record) => (
        <div>
          <div className="font-semibold text-neutral-900">{title}</div>
          {record.description && (
            <div className="text-xs text-neutral-500 line-clamp-1 max-w-xs">
              {record.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branchName',
      key: 'branchName',
      render: (name: string) => (
        <span className="font-medium text-neutral-700">
          {shortBranch(name)}
        </span>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category: string) => <Tag>{category}</Tag>,
    },
    {
      title: 'Days',
      dataIndex: 'daysOfWeek',
      key: 'daysOfWeek',
      render: (days: WeekDay[]) =>
        days?.length ? (
          <div className="flex flex-wrap gap-1">
            {days.map((d) => (
              <Tag key={d} style={{ margin: 0 }}>
                {SHORT_DAY_LABEL[d]}
              </Tag>
            ))}
          </div>
        ) : (
          <span className="text-xs text-neutral-400">—</span>
        ),
    },
    {
      title: 'Time',
      key: 'time',
      render: (_value, record) => (
        <span className="whitespace-nowrap text-sm text-neutral-700">
          {formatTime12h(record.startTime)} – {formatTime12h(record.endTime)}
        </span>
      ),
    },
    {
      title: 'Next Session',
      key: 'nextSession',
      render: (_value, record) => {
        const nextDate =
          getNextClassDate(record.daysOfWeek) ?? dayjs().format('YYYY-MM-DD');
        const nextBooked = record.bookingsByDate?.[nextDate] ?? 0;

        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-neutral-500">
              {formatClassDateChip(nextDate)}
            </span>
            <Button
              size="small"
              type="link"
              icon={<Users size={13} />}
              onClick={() => setBookingsFor(record)}
              style={{ paddingInline: 4 }}
            >
              {nextBooked} joined
            </Button>
          </div>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: GroupClassStatus) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? 'Active' : 'Paused'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_value, record) => (
        <Space size={2}>
          <Tooltip title="Edit">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEdit(record)}
            />
          </Tooltip>
          <Tooltip title={record.status === 'active' ? 'Pause' : 'Resume'}>
            <Button
              type="text"
              size="small"
              icon={
                record.status === 'active' ? (
                  <PauseCircleOutlined />
                ) : (
                  <PlayCircleOutlined />
                )
              }
              onClick={() =>
                update.mutate({
                  id: record.id,
                  payload: {
                    status: record.status === 'active' ? 'paused' : 'active',
                  },
                })
              }
            />
          </Tooltip>
          <Tooltip title="Delete">
            <Button
              type="text"
              danger
              size="small"
              icon={<DeleteOutlined />}
              onClick={() =>
                confirmDelete({
                  title: `Delete "${record.title}"?`,
                  content: 'This removes the class from this branch.',
                  onOk: () => remove.mutateAsync(record.id),
                })
              }
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="evt" style={{ gap: 14 }}>
      <header
        className="evt__hero"
        style={{ padding: '16px 22px', marginBottom: 0 }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Group Classes</h1>
          <p className="evt__sub" style={{ marginTop: 2 }}>
            Manage branch-wise group class timings for the customer app.
          </p>
        </div>
        <div className="evt__hero-actions" style={{ gap: 12 }}>
          <div className="hidden sm:flex items-center gap-3 rounded-xl bg-white/80 px-3.5 py-1.5 border border-black/5 text-xs">
            <span>
              Total <strong className="text-sm ml-0.5">{allClasses.length}</strong>
            </span>
            <span className="text-neutral-300">|</span>
            <span>
              Active <strong className="text-sm ml-0.5">{activeCount}</strong>
            </span>
            <span className="text-neutral-300">|</span>
            <span>
              Branches{' '}
              <strong className="text-sm ml-0.5">{branchCoverageCount}</strong>
            </span>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Group Class
          </Button>
        </div>
      </header>

      <section className="evt__panel" style={{ padding: 16 }}>
        <div className="evt__toolbar" style={{ marginBottom: 14 }}>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Search class or category…"
            className="evt__search"
            value={params.search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            allowClear
            placeholder="All Days"
            className="evt__filter"
            value={selectedDay}
            onChange={(val) => {
              setSelectedDay(val);
              setPage(1);
            }}
            options={DAY_OPTIONS}
          />
          <Select
            allowClear
            placeholder="Status"
            className="evt__filter"
            value={params.status}
            onChange={(val) => setStatus(val)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'paused', label: 'Paused' },
            ]}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Branch"
            className="evt__filter evt__filter--wide"
            value={params.branchId}
            onChange={(val) => setBranchId(val)}
            options={branches.map((b) => ({
              value: b.id,
              label: shortBranch(b.name),
            }))}
          />
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={isLoading}
          scroll={{ x: 860 }}
          locale={{
            emptyText: (
              <Empty description="No group classes found">
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={openCreate}
                >
                  Add First Group Class
                </Button>
              </Empty>
            ),
          }}
          pagination={
            total > (params.pageSize ?? 12)
              ? {
                  current: params.page ?? 1,
                  pageSize: params.pageSize ?? 12,
                  total,
                  onChange: (p) => setPage(p),
                  showSizeChanger: false,
                }
              : false
          }
        />
      </section>

      <Drawer
        title={editing ? 'Edit Group Class' : 'Add Group Class'}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(undefined);
        }}
        width={480}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => void handleSubmit(values)}
        >
          <Form.Item
            name="branchId"
            label="Branch"
            rules={[{ required: true, message: 'Select a branch' }]}
          >
            <Select
              placeholder="Select branch"
              options={branches.map((b) => ({
                value: b.id,
                label: shortBranch(b.name),
              }))}
            />
          </Form.Item>

          <Form.Item
            name="title"
            label="Class Name"
            rules={[{ required: true, message: 'Enter class name' }]}
          >
            <Input placeholder="e.g. Morning Zumba" />
          </Form.Item>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: 'Select or enter category' }]}
            getValueFromEvent={(val: string[] | string) => {
              if (Array.isArray(val)) {
                return val.length > 0 ? val[val.length - 1] : undefined;
              }
              return val;
            }}
            getValueProps={(val: string | undefined) => ({
              value: val ? [val] : [],
            })}
          >
            <Select
              mode="tags"
              showSearch
              placeholder="Select or type category"
              options={categoryOptions}
            />
          </Form.Item>

          <Form.Item
            name="daysOfWeek"
            label="Repeats Weekly On"
            rules={[{ required: true, message: 'Select at least one day' }]}
          >
            <Select
              mode="multiple"
              placeholder="Select days (e.g. Mon, Wed, Fri)"
              options={DAY_OPTIONS}
            />
          </Form.Item>

          <Form.Item
            name="timeRange"
            label="Class Time"
            rules={[{ required: true, message: 'Select start and end time' }]}
          >
            <TimePicker.RangePicker
              format="h:mm A"
              use12Hours
              minuteStep={5}
              className="w-full"
            />
          </Form.Item>

          <Form.Item name="status" label="Status">
            <Select
              options={[
                { value: 'active', label: 'Active (Visible in customer app)' },
                { value: 'paused', label: 'Paused (Hidden)' },
              ]}
            />
          </Form.Item>

          <Form.Item name="description" label="Notes / Requirements">
            <Input.TextArea
              rows={3}
              placeholder="Optional notes for members (e.g. Bring a yoga mat)"
            />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={create.isPending || update.isPending}
            >
              {editing ? 'Save Changes' : 'Create Class'}
            </Button>
          </div>
        </Form>
      </Drawer>

      <GroupClassBookingsDrawer
        groupClass={bookingsFor}
        onClose={() => setBookingsFor(undefined)}
      />
    </div>
  );
};
