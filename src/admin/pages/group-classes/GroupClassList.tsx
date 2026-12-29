import {
  ClockCircleOutlined,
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
  Pagination,
  Select,
  Tag,
  TimePicker,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { CalendarDays, Users } from 'lucide-react';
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

  if (isLoading && !items.length) return <PageSkeleton variant="cards" />;

  return (
    <div className="evt">
      <header className="evt__hero">
        <div>
          <p className="evt__kicker">Classes</p>
          <h1>Group Classes</h1>
          <p className="evt__sub">
            Manage branch-wise group class timings for the customer app.
          </p>
        </div>
        <div className="evt__hero-actions">
          <div className="evt__hero-meta">
            <CalendarDays size={18} />
            <div>
              <strong>{allClasses.length}</strong>
              <span>classes</span>
            </div>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Group Class
          </Button>
        </div>
      </header>

      <section className="evt__stats" aria-label="Group class stats">
        <article className="evt-stat">
          <span>Total classes</span>
          <strong>{allClasses.length}</strong>
        </article>
        <article className="evt-stat">
          <span>Active classes</span>
          <strong>{activeCount}</strong>
        </article>
        <article className="evt-stat">
          <span>Branches covered</span>
          <strong>{branchCoverageCount}</strong>
        </article>
      </section>

      <section className="evt__panel">
        <div className="evt__toolbar">
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search class or category…"
            className="evt__search"
            value={params.search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            allowClear
            size="large"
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
            size="large"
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
            size="large"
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

        {!items.length ? (
          <Empty description="No group classes found">
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Add First Group Class
            </Button>
          </Empty>
        ) : (
          <div className="evt__grid">
            {items.map((item) => {
              const nextDate =
                getNextClassDate(item.daysOfWeek) ??
                dayjs().format('YYYY-MM-DD');
              const nextBooked = item.bookingsByDate?.[nextDate] ?? 0;

              return (
                <article key={item.id} className="evt-card">
                  <div className="evt-card__body" style={{ paddingTop: 18 }}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="evt-card__branches" style={{ margin: 0 }}>
                        <em>{shortBranch(item.branchName)}</em>
                        <em>{item.category}</em>
                      </div>
                      <Tag
                        color={item.status === 'active' ? 'success' : 'default'}
                        style={{ margin: 0 }}
                      >
                        {item.status === 'active' ? 'Active' : 'Paused'}
                      </Tag>
                    </div>

                    <h3>{item.title}</h3>
                    <p className="evt-card__desc">
                      {item.description || 'No notes added'}
                    </p>

                    {item.daysOfWeek.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {item.daysOfWeek.map((day) => (
                          <Tag key={day} style={{ margin: 0 }}>
                            {SHORT_DAY_LABEL[day]}
                          </Tag>
                        ))}
                      </div>
                    )}

                    <div className="evt-card__meta">
                      <span>
                        <ClockCircleOutlined />
                        {formatTime12h(item.startTime)} –{' '}
                        {formatTime12h(item.endTime)}
                      </span>
                    </div>

                    <div className="evt-card__slots">
                      <div>
                        <CalendarDays size={14} />
                        <span>Next: {formatClassDateChip(nextDate)}</span>
                      </div>
                      <strong>{nextBooked} joined</strong>
                    </div>

                    <div className="evt-card__actions">
                      <Button
                        type="text"
                        className="evt-card__who"
                        icon={<Users size={15} />}
                        onClick={() => setBookingsFor(item)}
                      >
                        Joined ({nextBooked})
                      </Button>
                      <Button
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => openEdit(item)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="text"
                        icon={
                          item.status === 'active' ? (
                            <PauseCircleOutlined />
                          ) : (
                            <PlayCircleOutlined />
                          )
                        }
                        onClick={() =>
                          update.mutate({
                            id: item.id,
                            payload: {
                              status:
                                item.status === 'active' ? 'paused' : 'active',
                            },
                          })
                        }
                      >
                        {item.status === 'active' ? 'Pause' : 'Resume'}
                      </Button>
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() =>
                          confirmDelete({
                            title: `Delete "${item.title}"?`,
                            content:
                              'This removes the class from this branch.',
                            onOk: () => remove.mutateAsync(item.id),
                          })
                        }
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

        {total > (params.pageSize ?? 12) && (
          <div className="flex justify-end mt-4">
            <Pagination
              current={params.page ?? 1}
              pageSize={params.pageSize ?? 12}
              total={total}
              onChange={(p) => setPage(p)}
              showSizeChanger={false}
            />
          </div>
        )}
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
