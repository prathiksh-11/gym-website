import {
  Button,
  Drawer,
  Empty,
  Image,
  Input,
  Modal,
  Select,
  Skeleton,
  Switch,
  Tag,
  Timeline,
  Tooltip,
  message,
} from 'antd';
import {
  Building2,
  Clock3,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Star,
  UserCheck,
  CheckCircle2Icon,
  LockIcon,
  PhoneIcon,
  Redo2Icon,
  SendIcon,
  UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
  trainerTypeLabel,
} from '@/constants';
import { useTicketDetails, useTicketMutations } from '@/hooks/useTickets';
import { useTrainersAll } from '@/hooks/useTrainers';
import type {
  Ticket,
  TicketPriority,
  TicketSenderRole,
  TicketStatus,
  Trainer,
} from '@/types';
import { formatDateTime } from '@/utils/format';

interface TicketDetailDrawerProps {
  ticketId: string | null;
  fallbackTicket?: Ticket | null;
  branchNameById: Map<string, string>;
  onClose: () => void;
}

const senderLabel = (role: TicketSenderRole) => {
  switch (role) {
    case 'customer':
      return 'Client';
    case 'branch_manager':
      return 'Branch Manager';
    case 'admin':
      return 'Admin';
    case 'super_admin':
      return 'Super Admin';
    default:
      return 'Employee';
  }
};

const statusOption = (status: TicketStatus) =>
  TICKET_STATUS_OPTIONS.find((o) => o.value === status) ?? {
    value: status,
    label: status,
    color: 'default',
  };

const priorityOption = (priority: TicketPriority) =>
  TICKET_PRIORITY_OPTIONS.find((o) => o.value === priority) ?? {
    value: priority,
    label: priority,
    color: 'default',
  };

const categoryLabel = (category: string) =>
  TICKET_CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category;

const trainerMatchesBranch = (trainer: Trainer, branchId?: string) => {
  if (!branchId) return true;
  if (String(trainer.branchId) === String(branchId)) return true;
  return Boolean(trainer.branchIds?.some((id) => String(id) === String(branchId)));
};

export const TicketDetailDrawer = ({
  ticketId,
  fallbackTicket,
  branchNameById,
  onClose,
}: TicketDetailDrawerProps) => {
  const { data: detail, isLoading } = useTicketDetails(ticketId);
  const { data: trainers = [] } = useTrainersAll();
  const { assign, reply, updateStatus } = useTicketMutations();

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeNote, setCloseNote] = useState('');

  useEffect(() => {
    setReplyText('');
    setIsInternal(false);
    setCloseModalOpen(false);
    setCloseNote('');
  }, [ticketId]);

  const ticket = detail ?? fallbackTicket ?? null;

  const branchEmployees = useMemo(() => {
    if (!ticket) return trainers;
    const matched = trainers.filter(
      (t) =>
        t.status !== 'inactive' && trainerMatchesBranch(t, ticket.branchId),
    );
    return matched.length > 0 ? matched : trainers;
  }, [trainers, ticket]);

  const isClosed = ticket?.status === 'closed';
  const branchDisplay =
    ticket?.branchName ||
    (ticket?.branchId ? branchNameById.get(String(ticket.branchId)) : undefined) ||
    '—';

  const handleSendReply = async (nextStatus?: TicketStatus) => {
    if (!ticket) return;
    const trimmed = replyText.trim();
    if (!trimmed) {
      message.warning('Please enter a reply message');
      return;
    }

    await reply.mutateAsync({
      ticketId: ticket.id,
      message: trimmed,
      isInternal,
      nextStatus: isInternal ? undefined : nextStatus,
    });
    setReplyText('');
    setIsInternal(false);
  };

  const handleAssign = async (value?: string) => {
    if (!ticket) return;
    const chosen = value
      ? trainers.find((t) => String(t.id) === String(value))
      : undefined;

    await assign.mutateAsync({
      ticketId: ticket.id,
      assignedToId: value ?? null,
      assigneeName: chosen?.name ?? null,
      assigneeRole: chosen
        ? trainerTypeLabel(chosen.trainerType ?? chosen.roleName)
        : null,
    });
  };

  const handleCloseTicket = async () => {
    if (!ticket) return;
    await updateStatus.mutateAsync({
      ticketId: ticket.id,
      status: 'closed',
      note: closeNote.trim() || undefined,
    });
    setCloseModalOpen(false);
    setCloseNote('');
  };

  const sMeta = ticket ? statusOption(ticket.status) : null;
  const pMeta = ticket ? priorityOption(ticket.priority) : null;

  return (
    <>
      <Drawer
      afterOpenChange={setIsPanelOpen}
        open={Boolean(ticketId)}
        onClose={onClose}
        width="min(960px, 96vw)"
        destroyOnHidden
        className="ticket-drawer"
        title={
          ticket ? (
            <div className="ticket-drawer__header">
              <div className="ticket-drawer__header-top">
                <span className="ticket-number-pill">{ticket.ticketNumber}</span>
                {sMeta ? (
                  <Tag color={sMeta.color} style={{ margin: 0, fontWeight: 600 }}>
                    {sMeta.label}
                  </Tag>
                ) : null}
                {pMeta ? (
                  <Tag color={pMeta.color} style={{ margin: 0 }}>
                    {pMeta.label} Priority
                  </Tag>
                ) : null}
                <Tag style={{ margin: 0 }}>{categoryLabel(ticket.category)}</Tag>
              </div>
              <h2 className="ticket-drawer__title">{ticket.subject}</h2>
            </div>
          ) : (
            'Ticket Details'
          )
        }
        extra={
          ticket ? (
            <div style={{ display: 'flex', gap: 8 }}>
              {isClosed ? (
                <Button
                  icon={<Redo2Icon className="admin-icon" />}
                  loading={updateStatus.isPending}
                  onClick={() =>
                    void updateStatus.mutateAsync({
                      ticketId: ticket.id,
                      status: 'open',
                      note: 'Reopened from admin dashboard',
                    })
                  }
                >
                  Reopen Ticket
                </Button>
              ) : (
                <>
                  {ticket.status !== 'resolved' ? (
                    <Button
                      loading={updateStatus.isPending}
                      onClick={() =>
                        void updateStatus.mutateAsync({
                          ticketId: ticket.id,
                          status: 'resolved',
                        })
                      }
                    >
                      Mark Resolved
                    </Button>
                  ) : null}
                  <Button
                    type="primary"
                    icon={<CheckCircle2Icon className="admin-icon" />}
                    onClick={() => setCloseModalOpen(true)}
                  >
                    Close Ticket
                  </Button>
                </>
              )}
            </div>
          ) : null
        }
      >
        {isLoading && !ticket ? (
          <Skeleton active paragraph={{ rows: 10 }} />
        ) : !ticket ? (
          <Empty description="Ticket not found" />
        ) : (
          <div className="ticket-drawer__grid">
            <div className="ticket-drawer__main">
              {/* Original client complaint */}
              <div className="ticket-issue-card">
                <div className="ticket-issue-card__meta">
                  <div className="ticket-issue-card__author">
                    <span className="devreq-avatar">
                      {(ticket.customerName || 'C').charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <strong>{ticket.customerName}</strong>
                      <span>
                        <Smartphone size={12} />{' '}
                        {ticket.source === 'web'
                          ? 'Logged on Web'
                          : ticket.source === 'walk_in'
                            ? 'Walk-in'
                            : 'Mobile App'}{' '}
                        · {formatDateTime(ticket.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {ticket.description ? (
                  <p className="ticket-issue-card__body">{ticket.description}</p>
                ) : null}

                {/* Chrome measures the player once, so not while the panel slides in. */}
                {isPanelOpen && ticket.voiceNoteUrl ? (
                  <audio
                    controls
                    preload="metadata"
                    src={ticket.voiceNoteUrl}
                    aria-label={`Voice note from ${ticket.customerName}`}
                    className="ticket-voice-note"
                  />
                ) : null}

                {ticket.attachments && ticket.attachments.length > 0 ? (
                  <div className="ticket-attachments">
                    <Image.PreviewGroup>
                      {ticket.attachments.map((att, idx) => (
                        <Image
                          key={att.id ?? idx}
                          src={att.url}
                          alt={att.name ?? `Attachment ${idx + 1}`}
                          width={84}
                          height={84}
                          style={{ objectFit: 'cover', borderRadius: 10 }}
                        />
                      ))}
                    </Image.PreviewGroup>
                  </div>
                ) : null}
              </div>

              {/* Conversation Thread */}
              <div className="ticket-thread">
                <div className="ticket-thread__heading">
                  <MessageSquare size={15} />
                  <span>Conversation ({ticket.messages?.length ?? 0})</span>
                </div>

                {!ticket.messages?.length ? (
                  <div className="ticket-thread__empty">
                    No replies yet. Send a response below to notify the client on
                    their mobile app.
                  </div>
                ) : (
                  <div className="ticket-thread__list">
                    {ticket.messages.map((msg) => {
                      const isClient = msg.senderRole === 'customer';
                      return (
                        <div
                          key={msg.id}
                          className={`ticket-msg ${
                            msg.isInternal
                              ? 'ticket-msg--internal'
                              : isClient
                                ? 'ticket-msg--client'
                                : 'ticket-msg--staff'
                          }`}
                        >
                          <div className="ticket-msg__head">
                            <div className="ticket-msg__sender">
                              <strong>{msg.senderName}</strong>
                              <Tag
                                bordered={false}
                                color={
                                  msg.isInternal
                                    ? 'gold'
                                    : isClient
                                      ? 'default'
                                      : 'orange'
                                }
                                style={{ margin: 0, fontSize: 11 }}
                              >
                                {senderLabel(msg.senderRole)}
                              </Tag>
                              {msg.isInternal ? (
                                <Tooltip title="Only visible to Admin, Branch Manager & staff">
                                  <span className="ticket-msg__internal-badge">
                                    <LockIcon className="admin-icon" /> Internal Note
                                  </span>
                                </Tooltip>
                              ) : null}
                            </div>
                            <span className="ticket-msg__time">
                              {formatDateTime(msg.createdAt)}
                            </span>
                          </div>
                          <p className="ticket-msg__body">{msg.message}</p>
                          {msg.attachments && msg.attachments.length > 0 ? (
                            <div className="ticket-attachments">
                              <Image.PreviewGroup>
                                {msg.attachments.map((att, idx) => (
                                  <Image
                                    key={att.id ?? idx}
                                    src={att.url}
                                    alt={att.name ?? 'Attachment'}
                                    width={72}
                                    height={72}
                                    style={{ objectFit: 'cover', borderRadius: 8 }}
                                  />
                                ))}
                              </Image.PreviewGroup>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reply Composer */}
              <div className="ticket-composer">
                <div className="ticket-composer__top">
                  <span>
                    {isInternal ? (
                      <>
                        <LockIcon className="admin-icon" /> Writing internal staff note (hidden from
                        client)
                      </>
                    ) : (
                      <>
                        <MessageSquare size={14} /> Reply to {ticket.customerName}
                      </>
                    )}
                  </span>
                  <label className="ticket-composer__toggle">
                    <span>Internal note</span>
                    <Switch
                      size="small"
                      checked={isInternal}
                      onChange={setIsInternal}
                      disabled={isClosed}
                    />
                  </label>
                </div>

                <Input.TextArea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={isClosed}
                  placeholder={
                    isClosed
                      ? 'This ticket is closed. Reopen it to send a reply.'
                      : isInternal
                        ? 'Add a private note for Branch Managers or Admins…'
                        : 'Write your reply to the client (sent to their mobile app)…'
                  }
                />

                {!isClosed ? (
                  <div className="ticket-composer__actions">
                    <Button
                      type="primary"
                      icon={<SendIcon className="admin-icon" />}
                      loading={reply.isPending}
                      onClick={() => void handleSendReply()}
                    >
                      {isInternal ? 'Save Note' : 'Send Reply'}
                    </Button>
                    {!isInternal ? (
                      <>
                        <Button
                          loading={reply.isPending}
                          onClick={() =>
                            void handleSendReply('waiting_on_customer')
                          }
                        >
                          Reply &amp; Wait on Client
                        </Button>
                        <Button
                          icon={<CheckCircle2Icon className="admin-icon" />}
                          loading={reply.isPending}
                          onClick={() => void handleSendReply('closed')}
                        >
                          Reply &amp; Close Ticket
                        </Button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right Metadata & Controls Sidebar */}
            <aside className="ticket-drawer__side">
              <div className="ticket-side-card">
                <h4>Client &amp; Branch</h4>
                <div className="ticket-side-kv">
                  <span>
                    <UserIcon className="admin-icon" /> Client
                  </span>
                  <strong>{ticket.customerName}</strong>
                </div>
                {ticket.customerMobile ? (
                  <div className="ticket-side-kv">
                    <span>
                      <PhoneIcon className="admin-icon" /> Mobile
                    </span>
                    <a href={`tel:${ticket.customerMobile}`}>
                      {ticket.customerMobile}
                    </a>
                  </div>
                ) : null}
                <div className="ticket-side-kv">
                  <span>
                    <Building2 size={13} /> Branch
                  </span>
                  <strong>{branchDisplay}</strong>
                </div>
                <div className="ticket-side-kv">
                  <span>
                    <Clock3 size={13} /> Raised
                  </span>
                  <span>{formatDateTime(ticket.createdAt)}</span>
                </div>
              </div>

              <div className="ticket-side-card">
                <h4>Management Controls</h4>

                <div className="ticket-side-field">
                  <label>Status</label>
                  <Select
                    style={{ width: '100%' }}
                    value={ticket.status}
                    disabled={updateStatus.isPending}
                    onChange={(status) => {
                      if (status === 'closed') {
                        setCloseModalOpen(true);
                        return;
                      }
                      void updateStatus.mutateAsync({
                        ticketId: ticket.id,
                        status,
                      });
                    }}
                    options={TICKET_STATUS_OPTIONS.map((o) => ({
                      value: o.value,
                      label: o.label,
                    }))}
                  />
                </div>

                <div className="ticket-side-field">
                  <label>Priority</label>
                  <Select
                    style={{ width: '100%' }}
                    value={ticket.priority}
                    disabled={updateStatus.isPending || isClosed}
                    onChange={(priority) =>
                      void updateStatus.mutateAsync({
                        ticketId: ticket.id,
                        priority,
                      })
                    }
                    options={TICKET_PRIORITY_OPTIONS.map((o) => ({
                      value: o.value,
                      label: o.label,
                    }))}
                  />
                </div>

                <div className="ticket-side-field">
                  <label>
                    <UserCheck size={12} /> Assigned Employee / Manager
                  </label>
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    style={{ width: '100%' }}
                    placeholder="Unassigned"
                    value={ticket.assignedToId ?? undefined}
                    loading={assign.isPending}
                    disabled={isClosed}
                    onChange={(val) => void handleAssign(val)}
                    options={branchEmployees.map((emp) => ({
                      value: String(emp.id),
                      label: `${emp.name} (${trainerTypeLabel(emp.trainerType ?? emp.roleName)})`,
                    }))}
                  />
                </div>
              </div>

              {ticket.closedAt || ticket.resolvedAt || ticket.customerRating ? (
                <div className="ticket-side-card">
                  <h4>
                    <ShieldCheck size={14} /> Resolution &amp; Closure
                  </h4>
                  {ticket.resolvedAt ? (
                    <div className="ticket-side-kv">
                      <span>Resolved by</span>
                      <strong>
                        {ticket.resolvedByName ?? 'Staff'} ·{' '}
                        {formatDateTime(ticket.resolvedAt)}
                      </strong>
                    </div>
                  ) : null}
                  {ticket.closedAt ? (
                    <div className="ticket-side-kv">
                      <span>Closed by</span>
                      <strong>
                        {ticket.closedByName ?? 'Manager'}
                        {ticket.closedByRole ? ` (${ticket.closedByRole})` : ''}
                      </strong>
                    </div>
                  ) : null}
                  {ticket.closedReason || ticket.resolutionNote ? (
                    <p className="ticket-side-note">
                      {ticket.closedReason ?? ticket.resolutionNote}
                    </p>
                  ) : null}
                  {ticket.customerRating ? (
                    <div className="ticket-side-kv" style={{ marginTop: 8 }}>
                      <span>
                        <Star size={13} /> Client Rating
                      </span>
                      <strong>{ticket.customerRating} / 5</strong>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="ticket-side-card">
                <h4>Activity Log</h4>
                {ticket.activityLogs && ticket.activityLogs.length > 0 ? (
                  <Timeline
                    items={ticket.activityLogs.map((log) => ({
                      key: log.id,
                      children: (
                        <div className="ticket-log-item">
                          <strong>
                            {log.actorName}
                            {log.actorRole ? ` · ${log.actorRole}` : ''}
                          </strong>
                          <span>{log.note ?? log.action.replace(/_/g, ' ')}</span>
                          <small>{formatDateTime(log.createdAt)}</small>
                        </div>
                      ),
                    }))}
                  />
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--admin-muted)' }}>
                    Created {formatDateTime(ticket.createdAt)}
                  </span>
                )}
              </div>
            </aside>
          </div>
        )}
      </Drawer>

      <Modal
        open={closeModalOpen}
        title={`Close ${ticket?.ticketNumber ?? 'Ticket'}?`}
        okText="Close Ticket"
        okButtonProps={{ loading: updateStatus.isPending }}
        onCancel={() => {
          setCloseModalOpen(false);
          setCloseNote('');
        }}
        onOk={() => void handleCloseTicket()}
        centered
      >
        <p style={{ marginBottom: 10, color: 'var(--admin-muted)' }}>
          The client will be notified on their mobile app that this ticket is
          closed. You can optionally add a resolution summary:
        </p>
        <Input.TextArea
          rows={3}
          placeholder="Resolution summary / closing note (optional)…"
          value={closeNote}
          onChange={(e) => setCloseNote(e.target.value)}
        />
      </Modal>
    </>
  );
};

