import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Empty, Input, Modal, Popconfirm, Segmented, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowRightLeft, Clock3, Smartphone, SmartphoneNfc } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import {
  deviceRequestApi,
  type DeviceRequest,
} from '@/api/deviceRequest.api';
import { BranchCell } from '@/components/common';
import { PAGE_SIZE_OPTIONS } from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { formatDateTime } from '@/utils/format';

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

const mask = (id?: string | null) =>
  !id ? '—' : id.length <= 6 ? id : `••••${id.slice(-6)}`;

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const DeviceRequests = () => {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>('pending');
  const [search, setSearch] = useState('');
  const [rejecting, setRejecting] = useState<DeviceRequest | null>(null);
  const [reason, setReason] = useState('');

  const { data: all = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['device-requests', 'all'],
    queryFn: () => deviceRequestApi.list('all'),
    refetchInterval: 30000,
  });

  const { data: branches = [] } = useBranchesAll();
  const branchNames = useMemo(
    () => new Map(branches.map((b) => [String(b.id), b.name])),
    [branches],
  );
  const namesFor = (ids: DeviceRequest['branchIds']) =>
    (ids ?? []).flatMap((id) => branchNames.get(String(id)) ?? []);

  const counts = useMemo(
    () => ({
      total: all.length,
      pending: all.filter((r) => r.status === 'pending').length,
      approved: all.filter((r) => r.status === 'approved').length,
      rejected: all.filter((r) => r.status === 'rejected').length,
    }),
    [all],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter(
      (r) =>
        (filter === 'all' || r.status === filter) &&
        (!q ||
          r.trainerName.toLowerCase().includes(q) ||
          r.trainerMobile.includes(q) ||
          (r.decidedByName ?? '').toLowerCase().includes(q)),
    );
  }, [all, filter, search]);

  const done = () => void qc.invalidateQueries({ queryKey: ['device-requests'] });
  const onError = (e: { message?: string }) => message.error(e.message ?? 'Action failed');

  const approve = useMutation({
    mutationFn: (id: number) => deviceRequestApi.approve(id),
    onSuccess: () => {
      message.success('Device approved — previous phone signed out');
      done();
    },
    onError,
  });
  const reject = useMutation({
    mutationFn: (v: { id: number; reason: string }) => deviceRequestApi.reject(v.id, v.reason),
    onSuccess: () => {
      message.success('Request rejected');
      setRejecting(null);
      setReason('');
      done();
    },
    onError,
  });

  const columns: ColumnsType<DeviceRequest> = [
    {
      title: 'Employee',
      render: (_, r) => (
        <div className="devreq-person">
          <span className="devreq-avatar">{(r.trainerName || '?').charAt(0).toUpperCase()}</span>
          <div className="coupon-cell">
            <strong>{r.trainerName}</strong>
            <span className="coupon-muted">{r.trainerMobile}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Branch',
      width: 260,
      render: (_, r) => <BranchCell names={namesFor(r.branchIds)} />,
    },
    {
      title: 'Type',
      dataIndex: 'requestType',
      render: (t: string) => (
        <span className="devreq-type">
          {t === 'initial' ? <SmartphoneNfc size={14} /> : <ArrowRightLeft size={14} />}
          {t === 'initial' ? 'Initial registration' : 'Device change'}
        </span>
      ),
    },
    {
      title: 'Devices',
      render: (_, r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="devreq-device devreq-device--old">
            <Smartphone size={13} />
            {mask(r.existingDeviceId)}
          </span>
          <ArrowRightLeft size={14} style={{ opacity: 0.5 }} />
          <span className="devreq-device">
            <Smartphone size={13} />
            {mask(r.requestedDeviceId)}
          </span>
        </div>
      ),
    },
    {
      title: 'Requested',
      dataIndex: 'requestedAt',
      render: (v: string) => (
        <span className="coupon-meta">
          <Clock3 size={14} />
          {formatDateTime(v)}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s: string) => (
        <span className={`coupon-status devreq-status--${s}`}>{label(s)}</span>
      ),
    },
    {
      title: 'Decided by',
      render: (_, r) =>
        r.decidedByName ? (
          <div className="devreq-decision">
            <strong>
              {r.decidedByName}
              {r.decidedByRole ? ` · ${r.decidedByRole}` : ''}
            </strong>
            <span>{formatDateTime(r.decidedAt)}</span>
            {r.rejectionReason ? <div className="devreq-reason">{r.rejectionReason}</div> : null}
          </div>
        ) : (
          <span className="coupon-muted">—</span>
        ),
    },
    {
      title: 'Action',
      width: 190,
      fixed: 'right',
      render: (_, r) =>
        r.status === 'pending' ? (
          <div className="devreq-actions">
            <Popconfirm
              title="Approve this device?"
              description="The previous phone will be signed out."
              okText="Approve"
              onConfirm={() => approve.mutate(r.id)}
            >
              <Button type="primary" loading={approve.isPending && approve.variables === r.id}>
                Approve
              </Button>
            </Popconfirm>
            <Button danger onClick={() => setRejecting(r)}>
              Reject
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="coupon">
      <header className="coupon__hero">
        <div>
          <p className="coupon__kicker">Security</p>
          <h1>Device Requests</h1>
          <p className="coupon__sub">
            Approve or reject employee device registrations and changes. One phone per employee.
          </p>
        </div>
        <div className="coupon__hero-actions">
          <div className="coupon__hero-meta">
            <Smartphone size={18} />
            <div>
              <strong>{counts.pending}</strong>
              <span>Awaiting review</span>
            </div>
          </div>
          <Button size="large" icon={<ReloadOutlined />} loading={isFetching} onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
      </header>

      <section className="coupon__stats devreq-stats" aria-label="Device request stats">
        <article className="coupon-stat">
          <span>Total</span>
          <strong>{counts.total}</strong>
        </article>
        <article className="coupon-stat">
          <span>Pending</span>
          <strong>{counts.pending}</strong>
        </article>
        <article className="coupon-stat">
          <span>Approved</span>
          <strong>{counts.approved}</strong>
        </article>
        <article className="coupon-stat">
          <span>Rejected</span>
          <strong>{counts.rejected}</strong>
        </article>
      </section>

      <section className="coupon__panel">
        <div className="coupon__toolbar">
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search employee, mobile or approver…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="coupon__search"
          />
          <Segmented
            size="large"
            value={filter}
            onChange={(v) => setFilter(v as Filter)}
            options={[
              { label: `Pending (${counts.pending})`, value: 'pending' },
              { label: 'Approved', value: 'approved' },
              { label: 'Rejected', value: 'rejected' },
              { label: 'All', value: 'all' },
            ]}
          />
        </div>

        <Table<DeviceRequest>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={rows}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No device requests found"
              />
            ),
          }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
          }}
          scroll={{ x: 1300 }}
        />
      </section>

      <Modal
        title={`Reject request from ${rejecting?.trainerName ?? ''}`}
        open={!!rejecting}
        centered
        okText="Reject"
        okButtonProps={{ danger: true, loading: reject.isPending }}
        onCancel={() => {
          setRejecting(null);
          setReason('');
        }}
        onOk={() => rejecting && reject.mutate({ id: rejecting.id, reason: reason.trim() })}
      >
        <p style={{ marginTop: 0 }}>The employee will not be able to use the new phone.</p>
        <Input.TextArea
          rows={3}
          maxLength={500}
          placeholder="Reason (optional, shown to the employee)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};
