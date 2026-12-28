import { DatePicker, Form, Input, Modal, Select, Switch } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo } from 'react';
import {
  LEAD_CONVERSION_STATUS_OPTIONS,
  LEAD_STATUS_OPTIONS,
  trainerTypeLabel,
} from '@/constants';
import type {
  Branch,
  CreateLeadPayload,
  Lead,
  Trainer,
  UpdateLeadPayload,
} from '@/types';
import { trainerMatchesBranch } from './leadHelpers';

interface LeadFormModalProps {
  open: boolean;
  editing: Lead | null;
  branches: Branch[];
  trainers: Trainer[];
  defaultBranchId?: string;
  defaultTrainerId?: string;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (
    values: CreateLeadPayload | { id: string; payload: UpdateLeadPayload },
  ) => Promise<void>;
}

export const LeadFormModal = ({
  open,
  editing,
  branches,
  trainers,
  defaultBranchId,
  defaultTrainerId,
  saving,
  onCancel,
  onSubmit,
}: LeadFormModalProps) => {
  const [form] = Form.useForm();
  const watchedBranchId = Form.useWatch('branchId', form) as string | undefined;
  const watchedStatus = Form.useWatch('status', form) as string | undefined;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        mobile: editing.mobile,
        branchId: editing.branchId ?? branches[0]?.id,
        status: editing.status,
        conversionStatus: editing.conversionStatus,
        assignedTo: editing.assignedTo ?? undefined,
        nextFollowUpAt: editing.nextFollowUpAt
          ? dayjs(editing.nextFollowUpAt)
          : null,
        reminderEnabled: editing.reminderEnabled,
        notes: editing.notes ?? '',
        lostReason: editing.lostReason ?? '',
      });
    } else {
      form.setFieldsValue({
        name: '',
        mobile: '',
        branchId:
          defaultBranchId && defaultBranchId !== 'all'
            ? defaultBranchId
            : branches[0]?.id,
        status: 'new',
        conversionStatus: 'pending',
        assignedTo: defaultTrainerId || undefined,
        nextFollowUpAt: dayjs().add(1, 'day').hour(11).minute(0).second(0),
        reminderEnabled: true,
        notes: '',
        lostReason: '',
      });
    }
  }, [open, editing, branches, defaultBranchId, defaultTrainerId, form]);

  const branchTrainers = useMemo(
    () =>
      trainers.filter(
        (t) =>
          t.status !== 'inactive' &&
          trainerMatchesBranch(t, watchedBranchId),
      ),
    [trainers, watchedBranchId],
  );

  const handleFinish = async (values: Record<string, unknown>) => {
    const nextFollowUp = values.nextFollowUpAt
      ? (values.nextFollowUpAt as dayjs.Dayjs).toISOString()
      : null;

    if (editing) {
      await onSubmit({
        id: editing.id,
        payload: {
          name: String(values.name).trim(),
          mobile: String(values.mobile).trim(),
          branchId: values.branchId ? String(values.branchId) : undefined,
          status: values.status as UpdateLeadPayload['status'],
          conversionStatus:
            values.conversionStatus as UpdateLeadPayload['conversionStatus'],
          assignedTo: values.assignedTo ? String(values.assignedTo) : null,
          nextFollowUpAt: nextFollowUp,
          reminderEnabled: Boolean(values.reminderEnabled),
          notes: values.notes ? String(values.notes).trim() : null,
          lostReason: values.lostReason ? String(values.lostReason).trim() : null,
        },
      });
      return;
    }

    await onSubmit({
      name: String(values.name).trim(),
      mobile: String(values.mobile).trim(),
      branchId: values.branchId ? String(values.branchId) : undefined,
      status: values.status as CreateLeadPayload['status'],
      conversionStatus:
        values.conversionStatus as CreateLeadPayload['conversionStatus'],
      assignedTo: values.assignedTo ? String(values.assignedTo) : null,
      nextFollowUpAt: nextFollowUp,
      reminderEnabled: Boolean(values.reminderEnabled),
      notes: values.notes ? String(values.notes).trim() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={saving}
      destroyOnClose
      centered
      width={640}
      title={editing ? `Edit Lead — ${editing.name}` : 'Add New Lead'}
      okText={editing ? 'Save Changes' : 'Create Lead'}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark="optional"
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '0 14px',
          }}
        >
          <Form.Item
            name="name"
            label="Lead Name"
            rules={[{ required: true, message: 'Enter lead name' }]}
          >
            <Input placeholder="e.g. Rohan Sharma" />
          </Form.Item>

          <Form.Item
            name="mobile"
            label="Mobile Number"
            rules={[
              { required: true, message: 'Enter mobile number' },
              { min: 8, message: 'Enter a valid mobile number' },
            ]}
          >
            <Input placeholder="10-digit mobile" maxLength={15} />
          </Form.Item>

          <Form.Item
            name="branchId"
            label="Branch"
            rules={[{ required: true, message: 'Select branch' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select branch"
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </Form.Item>

          <Form.Item name="status" label="Stage">
            <Select options={LEAD_STATUS_OPTIONS} />
          </Form.Item>

          <Form.Item name="conversionStatus" label="Conversion Status">
            <Select options={LEAD_CONVERSION_STATUS_OPTIONS} />
          </Form.Item>

          <Form.Item name="assignedTo" label="Assign to Trainer / Staff">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select trainer (optional)"
              options={branchTrainers.map((t) => ({
                value: t.id,
                label: `${t.name} (${trainerTypeLabel(t.trainerType)})`,
              }))}
            />
          </Form.Item>

          <Form.Item name="nextFollowUpAt" label="Next Follow-up Date & Time">
            <DatePicker
              showTime={{ format: 'HH:mm' }}
              format="DD MMM YYYY, hh:mm A"
              style={{ width: '100%' }}
              placeholder="Schedule follow-up"
            />
          </Form.Item>
        </div>

        {watchedStatus === 'lost' ? (
          <Form.Item name="lostReason" label="Lost Reason">
            <Input placeholder="Why was this lead lost?" />
          </Form.Item>
        ) : null}

        <Form.Item name="notes" label="Notes / Requirements">
          <Input.TextArea
            rows={3}
            placeholder="Preferred timing, fitness goals, budget, remarks..."
          />
        </Form.Item>

        <Form.Item
          name="reminderEnabled"
          label="Enable Follow-up Reminder Notification"
          valuePropName="checked"
          style={{ marginBottom: 0 }}
        >
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
};

