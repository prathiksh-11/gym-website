import { Tag } from 'antd';
import dayjs from 'dayjs';
import {
  FOLLOWUP_OUTCOME_OPTIONS,
  FOLLOWUP_TYPE_OPTIONS,
  LEAD_CONVERSION_STATUS_OPTIONS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
} from '@/constants';
import type {
  Lead,
  LeadConversionStatus,
  LeadFollowUpOutcome,
  LeadFollowUpType,
  LeadReminderState,
  LeadSource,
  LeadStatus,
  Trainer,
} from '@/types';

export const leadStatusMeta = (status: LeadStatus) =>
  LEAD_STATUS_OPTIONS.find((o) => o.value === status) ?? {
    value: status,
    label: status,
    color: 'default',
  };

export const conversionStatusMeta = (status: LeadConversionStatus) =>
  LEAD_CONVERSION_STATUS_OPTIONS.find((o) => o.value === status) ?? {
    value: status,
    label: status,
    color: 'default',
  };

export const sourceLabel = (source?: LeadSource | string | null) =>
  LEAD_SOURCE_OPTIONS.find((o) => o.value === source)?.label ??
  (source ? source.replace(/_/g, ' ') : 'Walk-in');

export const followUpTypeLabel = (type?: LeadFollowUpType | string | null) =>
  FOLLOWUP_TYPE_OPTIONS.find((o) => o.value === type)?.label ??
  (type ? type.replace(/_/g, ' ') : 'Call');

export const followUpOutcomeLabel = (
  outcome?: LeadFollowUpOutcome | string | null,
) => {
  if (!outcome) return null;
  return (
    FOLLOWUP_OUTCOME_OPTIONS.find((o) => o.value === outcome)?.label ??
    outcome.replace(/_/g, ' ')
  );
};

export const renderReminderTag = (lead: Lead) => {
  const state: LeadReminderState = lead.reminderState;
  if (!lead.nextFollowUpAt) {
    return <span style={{ color: '#8c93a3', fontSize: 12 }}>Not scheduled</span>;
  }

  const formatted = dayjs(lead.nextFollowUpAt).format('DD MMM, hh:mm A');
  if (state === 'overdue') {
    return (
      <Tag color="red" style={{ borderRadius: 8, fontWeight: 600 }}>
        Overdue · {formatted}
      </Tag>
    );
  }
  if (state === 'due_today') {
    return (
      <Tag color="orange" style={{ borderRadius: 8, fontWeight: 600 }}>
        Due Today · {dayjs(lead.nextFollowUpAt).format('hh:mm A')}
      </Tag>
    );
  }
  if (state === 'upcoming') {
    return (
      <Tag color="blue" style={{ borderRadius: 8, fontWeight: 600 }}>
        Upcoming · {formatted}
      </Tag>
    );
  }
  if (state === 'none') {
    return <span style={{ color: '#8c93a3', fontSize: 12 }}>{formatted}</span>;
  }
  return <Tag style={{ borderRadius: 8 }}>{formatted}</Tag>;
};

export const trainerMatchesBranch = (
  trainer: Trainer,
  branchId?: string | null,
) => {
  if (!branchId) return true;
  if (String(trainer.branchId) === String(branchId)) return true;
  return Boolean(
    trainer.branchIds?.some((id) => String(id) === String(branchId)),
  );
};

