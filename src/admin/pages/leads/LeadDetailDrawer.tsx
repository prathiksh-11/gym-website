import { BellIcon, CalendarIcon, PencilIcon, PhoneIcon, PlusIcon, UserIcon } from 'lucide-react';
import {
  Avatar,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Form,
  Input,
  Select,
  Skeleton,
  Switch,
  Tag,
  Timeline,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo } from 'react';
import {
  FOLLOWUP_OUTCOME_OPTIONS,
  FOLLOWUP_TYPE_OPTIONS,
  LEAD_CONVERSION_STATUS_OPTIONS,
  LEAD_STATUS_OPTIONS,
  trainerTypeLabel,
} from '@/constants';
import { useLeadDetails, useLeadMutations } from '@/hooks/useLeads';
import type {
  Lead,
  LeadConversionStatus,
  LeadFollowUpOutcome,
  LeadFollowUpType,
  LeadStatus,
  Trainer,
} from '@/types';
import {
  conversionStatusMeta,
  followUpOutcomeLabel,
  followUpTypeLabel,
  leadStatusMeta,
  renderReminderTag,
  trainerMatchesBranch,
} from './leadHelpers';

interface LeadDetailDrawerProps {
  leadId: string | null;
  fallbackLead?: Lead | null;
  trainers: Trainer[];
  onClose: () => void;
  onEdit: (lead: Lead) => void;
}

export const LeadDetailDrawer = ({
  leadId,
  fallbackLead,
  trainers,
  onClose,
  onEdit,
}: LeadDetailDrawerProps) => {
  const { data: detail, isLoading } = useLeadDetails(leadId);
  const { update, assign, addFollowUp } = useLeadMutations();
  const [followUpForm] = Form.useForm();

  const lead = detail ?? fallbackLead ?? null;

  useEffect(() => {
    if (!leadId) return;
    followUpForm.setFieldsValue({
      followUpType: 'call',
      outcome: undefined,
      leadStatus: lead?.status,
      conversionStatus: lead?.conversionStatus,
      nextFollowUpAt: lead?.nextFollowUpAt ? dayjs(lead.nextFollowUpAt) : null,
      reminderEnabled: lead?.reminderEnabled ?? true,
      notes: '',
    });
  }, [leadId, lead?.id, lead?.status, lead?.conversionStatus, lead?.nextFollowUpAt, lead?.reminderEnabled, followUpForm]);

  const branchTrainers = useMemo(() => {
    if (!lead) return [];
    return trainers.filter(
      (t) => t.status !== 'inactive' && trainerMatchesBranch(t, lead.branchId),
    );
  }, [lead, trainers]);

  const handleAddFollowUp = async (values: Record<string, unknown>) => {
    if (!lead) return;
    await addFollowUp.mutateAsync({
      leadId: lead.id,
      followUpType: values.followUpType as LeadFollowUpType,
      outcome: (values.outcome as LeadFollowUpOutcome) || null,
      notes: String(values.notes).trim(),
      leadStatus: values.leadStatus as LeadStatus | undefined,
      conversionStatus: values.conversionStatus as
        | LeadConversionStatus
        | undefined,
      nextFollowUpAt: values.nextFollowUpAt
        ? (values.nextFollowUpAt as dayjs.Dayjs).toISOString()
        : null,
      reminderEnabled: Boolean(values.reminderEnabled),
    });
    followUpForm.setFieldsValue({ notes: '', outcome: undefined });
  };

  return (
    <Drawer
      open={Boolean(leadId)}
      onClose={onClose}
      width={620}
      destroyOnClose
      title={
        lead ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{lead.name}</div>
              <div style={{ fontSize: 12, color: '#6f7685', fontWeight: 400 }}>
                {lead.mobile}
                {lead.branchName ? ` · ${lead.branchName}` : ''}
              </div>
            </div>
            <Button icon={<PencilIcon className="admin-icon" />} onClick={() => onEdit(lead)}>
              Edit Lead
            </Button>
          </div>
        ) : (
          'Lead Details'
        )
      }
    >
      {isLoading && !lead ? (
        <Skeleton active paragraph={{ rows: 10 }} />
      ) : !lead ? (
        <Empty description="Lead not found" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Status, Conversion, Assignment & Reminder Controls */}
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: '#f8fafc',
              border: '1px solid rgba(22, 24, 31, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Tag color={leadStatusMeta(lead.status).color} style={{ fontWeight: 600 }}>
                Stage: {leadStatusMeta(lead.status).label}
              </Tag>
              <Tag
                color={conversionStatusMeta(lead.conversionStatus).color}
                style={{ fontWeight: 600 }}
              >
                Conversion: {conversionStatusMeta(lead.conversionStatus).label}
              </Tag>
              {renderReminderTag(lead)}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: '#6f7685', marginBottom: 4 }}>
                  Assigned Trainer / Employee
                </div>
                <Select
                  allowClear
                  showSearch
                  style={{ width: '100%' }}
                  optionFilterProp="label"
                  placeholder="Unassigned — select trainer"
                  value={lead.assignedTo ?? undefined}
                  loading={assign.isPending}
                  onChange={(val) =>
                    void assign.mutateAsync({
                      leadId: lead.id,
                      assignedTo: val ?? null,
                    })
                  }
                  options={branchTrainers.map((t) => ({
                    value: t.id,
                    label: `${t.name} (${trainerTypeLabel(t.trainerType)})`,
                  }))}
                />
              </div>

              <div>
                <div style={{ fontSize: 12, color: '#6f7685', marginBottom: 4 }}>
                  Stage
                </div>
                <Select
                  style={{ width: '100%' }}
                  value={lead.status}
                  loading={update.isPending}
                  onChange={(status) =>
                    void update.mutateAsync({
                      id: lead.id,
                      payload: { status },
                    })
                  }
                  options={LEAD_STATUS_OPTIONS}
                />
              </div>

              <div>
                <div style={{ fontSize: 12, color: '#6f7685', marginBottom: 4 }}>
                  Conversion Status
                </div>
                <Select
                  style={{ width: '100%' }}
                  value={lead.conversionStatus}
                  loading={update.isPending}
                  onChange={(conversionStatus) =>
                    void update.mutateAsync({
                      id: lead.id,
                      payload: { conversionStatus },
                    })
                  }
                  options={LEAD_CONVERSION_STATUS_OPTIONS}
                />
              </div>

              <div>
                <div style={{ fontSize: 12, color: '#6f7685', marginBottom: 4 }}>
                  Reminder Alerts
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 32 }}>
                  <Switch
                    checked={lead.reminderEnabled}
                    loading={update.isPending}
                    onChange={(checked) =>
                      void update.mutateAsync({
                        id: lead.id,
                        payload: { reminderEnabled: checked },
                      })
                    }
                  />
                  <span style={{ fontSize: 13, color: '#16181f' }}>
                    <BellIcon className="admin-icon" style={{ marginRight: 4, color: '#ff5000' }} />
                    {lead.reminderEnabled ? 'Reminders On' : 'Muted'}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13, color: '#4b5563' }}>
              <span>
                <PhoneIcon className="admin-icon" style={{ marginRight: 6, color: '#ff5000' }} />
                <a href={`tel:${lead.mobile}`}>{lead.mobile}</a>
              </span>
            </div>

            {lead.notes ? (
              <div style={{ fontSize: 13, color: '#374151', background: '#fff', padding: '8px 12px', borderRadius: 8 }}>
                <strong>Initial Notes:</strong> {lead.notes}
              </div>
            ) : null}
          </div>

          {/* Add Follow-up Form */}
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              border: '1px solid rgba(22, 24, 31, 0.1)',
              background: '#fff',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <PlusIcon className="admin-icon" style={{ color: '#ff5000' }} />
              Add Follow-up Details
            </div>

            <Form
              form={followUpForm}
              layout="vertical"
              onFinish={handleAddFollowUp}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '0 12px',
                }}
              >
                <Form.Item
                  name="followUpType"
                  label="Follow-up Mode"
                  rules={[{ required: true }]}
                >
                  <Select options={FOLLOWUP_TYPE_OPTIONS} />
                </Form.Item>

                <Form.Item name="outcome" label="Outcome">
                  <Select
                    allowClear
                    placeholder="Select outcome"
                    options={FOLLOWUP_OUTCOME_OPTIONS}
                  />
                </Form.Item>

                <Form.Item name="leadStatus" label="Update Stage">
                  <Select options={LEAD_STATUS_OPTIONS} />
                </Form.Item>

                <Form.Item name="nextFollowUpAt" label="Next Follow-up Date & Time">
                  <DatePicker
                    showTime={{ format: 'HH:mm' }}
                    format="DD MMM YYYY, hh:mm A"
                    style={{ width: '100%' }}
                    placeholder="Optional next reminder"
                  />
                </Form.Item>
              </div>

              <Form.Item
                name="notes"
                label="Follow-up Notes"
                rules={[{ required: true, message: 'Enter follow-up details' }]}
              >
                <Input.TextArea
                  rows={2}
                  placeholder="Summary of conversation, client feedback, next action..."
                />
              </Form.Item>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Form.Item
                  name="reminderEnabled"
                  valuePropName="checked"
                  style={{ marginBottom: 0 }}
                >
                  <Switch checkedChildren="Reminder On" unCheckedChildren="Off" />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  loading={addFollowUp.isPending}
                >
                  Save Follow-up
                </Button>
              </div>
            </Form>
          </div>

          {/* Chronological Follow-up History */}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
              Follow-up Timeline ({lead.followUps?.length ?? lead.followUpCount})
            </div>

            {lead.followUps && lead.followUps.length > 0 ? (
              <Timeline
                items={lead.followUps.map((f) => ({
                  color: f.outcome === 'converted' ? 'green' : '#ff5000',
                  children: (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid rgba(22, 24, 31, 0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                        <Tag color="orange">{followUpTypeLabel(f.followUpType)}</Tag>
                        {f.outcome ? (
                          <Tag color="blue">{followUpOutcomeLabel(f.outcome)}</Tag>
                        ) : null}
                        {f.leadStatus ? (
                          <Tag color={leadStatusMeta(f.leadStatus).color}>
                            {leadStatusMeta(f.leadStatus).label}
                          </Tag>
                        ) : null}
                        <span style={{ fontSize: 12, color: '#6f7685', marginLeft: 'auto' }}>
                          {dayjs(f.followUpDate).format('DD MMM YYYY, hh:mm A')}
                        </span>
                      </div>

                      <div style={{ fontSize: 13.5, color: '#16181f', whiteSpace: 'pre-wrap' }}>
                        {f.notes}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6, fontSize: 12, color: '#6f7685' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Avatar size={16} src={f.createdByImage} icon={<UserIcon className="admin-icon" />} />
                          {f.createdByName}
                        </span>
                        {f.nextFollowUpAt ? (
                          <span>
                            <CalendarIcon className="admin-icon" style={{ marginRight: 4 }} />
                            Next: {dayjs(f.nextFollowUpAt).format('DD MMM, hh:mm A')}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ),
                }))}
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No follow-ups logged yet"
              />
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

