import { PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Result,
  Table,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import { Gift } from 'lucide-react';
import { useState } from 'react';
import { monthlyGiftApi, type MonthlyGift, type MonthlyGiftForm } from '@/api/monthlyGift.api';
import { GiftWinnersModal } from './GiftWinnersModal';

interface FormValues {
  month: Dayjs;
  title: string;
  note?: string;
}

const monthName = (month: string) => dayjs(`${month}-01`).format('MMMM YYYY');

export const MonthlyGiftPage = () => {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MonthlyGift | null>(null);
  const [winnersOf, setWinnersOf] = useState<MonthlyGift | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['monthly-gifts', 'list'],
    queryFn: monthlyGiftApi.list,
  });
  const gifts = data?.gifts ?? [];
  const thisMonth = data?.this_month ?? dayjs().format('YYYY-MM');
  const current = gifts.find((g) => g.month === thisMonth);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['monthly-gifts'] });
  const onError = (e: { message?: string }) => message.error(e.message ?? 'Could not save');
  const save = useMutation({
    mutationFn: (gift: MonthlyGiftForm) => monthlyGiftApi.save(gift),
    onSuccess: () => {
      message.success('Gift saved');
      setFormOpen(false);
      void refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: monthlyGiftApi.remove,
    onSuccess: () => {
      message.success('Gift removed');
      void refresh();
    },
    onError,
  });

  /** A new gift starts on the first month that has none. */
  const openForm = (gift: MonthlyGift | null) => {
    let month = dayjs(`${thisMonth}-01`);
    while (!gift && gifts.some((g) => g.month === month.format('YYYY-MM'))) {
      month = month.add(1, 'month');
    }
    setEditing(gift);
    form.setFieldsValue({
      month: gift ? dayjs(`${gift.month}-01`) : month,
      title: gift?.title ?? '',
      note: gift?.note ?? '',
    });
    setFormOpen(true);
  };

  const monthTaken = (month: Dayjs) => {
    const value = month.format('YYYY-MM');
    return value < thisMonth || (value !== editing?.month && gifts.some((g) => g.month === value));
  };

  const columns: ColumnsType<MonthlyGift> = [
    { title: 'Month', dataIndex: 'month', width: 170, render: monthName },
    {
      title: 'Gift',
      render: (_, g) => (
        <div className="coupon-cell">
          <strong>{g.title}</strong>
          {g.note ? <span className="coupon-muted">{g.note}</span> : null}
        </div>
      ),
    },
    {
      title: 'Winners',
      width: 200,
      render: (_, g) =>
        g.month > thisMonth ? (
          <span className="coupon-muted">Not started</span>
        ) : (
          <Button onClick={() => setWinnersOf(g)}>
            {g.winners} won, {g.given} given
          </Button>
        ),
    },
    {
      title: 'Action',
      width: 190,
      render: (_, g) =>
        g.month < thisMonth ? null : (
          <div className="devreq-actions">
            <Button onClick={() => openForm(g)}>Edit</Button>
            {g.winners === 0 ? (
              <Popconfirm
                title={`Remove the gift for ${monthName(g.month)}?`}
                okText="Remove"
                onConfirm={() => remove.mutate(g.month)}
              >
                <Button danger>Remove</Button>
              </Popconfirm>
            ) : null}
          </div>
        ),
    },
  ];

  return (
    <div className="coupon">
      <header className="coupon__hero">
        <div>
          <p className="coupon__kicker">Members</p>
          <h1>Monthly Gift</h1>
          <p className="coupon__sub">
            Members who come on every gym day of the month win this gift. It stays a surprise in the
            app until they complete the month. Sundays and holidays are not counted.
          </p>
        </div>
        <div className="coupon__hero-actions">
          <div className="coupon__hero-meta">
            <Gift size={18} />
            <div>
              <strong>{current?.title ?? 'No gift yet'}</strong>
              <span>{monthName(thisMonth)}</span>
            </div>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            disabled={!data}
            onClick={() => openForm(null)}
          >
            Add gift
          </Button>
        </div>
      </header>

      <section className="coupon__panel">
        {isError ? (
          <Result
            status="warning"
            title="Could not load the gifts"
            extra={<Button onClick={() => void refetch()}>Try again</Button>}
          />
        ) : (
          <Table<MonthlyGift>
            rowKey="month"
            loading={isLoading}
            columns={columns}
            dataSource={gifts}
            pagination={{ pageSize: 12, hideOnSinglePage: true }}
            scroll={{ x: 760 }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No gifts yet. Add one for this month or the next."
                />
              ),
            }}
          />
        )}
      </section>

      <Modal
        open={formOpen}
        title={editing ? 'Edit gift' : 'Add gift'}
        okText="Save"
        confirmLoading={save.isPending}
        centered
        forceRender
        onCancel={() => setFormOpen(false)}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={(v) =>
            save.mutate({ month: v.month.format('YYYY-MM'), title: v.title, note: v.note })
          }
        >
          <Form.Item
            name="month"
            label="Month"
            rules={[{ required: true, message: 'Choose a month' }]}
          >
            <DatePicker
              picker="month"
              format="MMMM YYYY"
              allowClear={false}
              disabled={Boolean(editing)}
              disabledDate={monthTaken}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item
            name="title"
            label="Gift"
            rules={[{ required: true, whitespace: true, message: 'Write the gift name' }]}
          >
            <Input maxLength={80} placeholder="Steel water bottle" />
          </Form.Item>
          <Form.Item name="note" label="Note for the member (optional)">
            <Input.TextArea
              rows={3}
              maxLength={200}
              showCount
              placeholder="Collect it from the front desk within 30 days"
            />
          </Form.Item>
        </Form>
        {editing && editing.winners > 0 ? (
          <p className="coupon-muted">
            {editing.winners} already won this month. They keep the gift they were shown.
          </p>
        ) : null}
      </Modal>

      <GiftWinnersModal gift={winnersOf} onClose={() => setWinnersOf(null)} />
    </div>
  );
};
