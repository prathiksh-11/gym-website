import { Form, Input, Modal, Select } from 'antd';
import { useEffect, useMemo } from 'react';
import {
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
  trainerTypeLabel,
} from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { useCustomersAll } from '@/hooks/useCustomers';
import { useTicketMutations } from '@/hooks/useTickets';
import { useTrainersAll } from '@/hooks/useTrainers';
import { useAuthStore } from '@/store/auth.store';
import type { CreateTicketPayload } from '@/types';

interface CreateTicketModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreateTicketModal = ({ open, onClose }: CreateTicketModalProps) => {
  const [form] = Form.useForm<CreateTicketPayload>();
  const user = useAuthStore((s) => s.user);
  const isBranchManager = user?.role === 'Branch Manager';

  const { data: branches = [] } = useBranchesAll();
  const { data: customers = [] } = useCustomersAll();
  const { data: trainers = [] } = useTrainersAll();
  const { create } = useTicketMutations();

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
    return allowed.size > 0
      ? branches.filter((b) => allowed.has(String(b.id)))
      : branches;
  }, [branches, isBranchManager, user?.branchId, user?.branchIds]);

  const selectedBranchId = Form.useWatch('branchId', form);

  const branchEmployees = useMemo(() => {
    if (!selectedBranchId) return trainers;
    return trainers.filter(
      (t) =>
        t.status !== 'inactive' &&
        (String(t.branchId) === String(selectedBranchId) ||
          t.branchIds?.some((id) => String(id) === String(selectedBranchId))),
    );
  }, [trainers, selectedBranchId]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      priority: 'medium',
      category: 'other',
      branchId:
        visibleBranches.length === 1 ? String(visibleBranches[0].id) : undefined,
    });
  }, [open, form, visibleBranches]);

  const handleSubmit = async () => {
    const values = await form.validateFields();
    const customer = values.customerId
      ? customers.find((c) => String(c.id) === String(values.customerId))
      : undefined;

    await create.mutateAsync({
      ...values,
      customerName: customer?.name ?? values.customerName,
      customerMobile: customer?.phone ?? values.customerMobile,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Log Client Ticket / Complaint"
      okText="Create Ticket"
      okButtonProps={{ loading: create.isPending }}
      onCancel={onClose}
      onOk={() => void handleSubmit()}
      width={600}
      centered
      destroyOnHidden
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item
          name="branchId"
          label="Branch"
          rules={[{ required: true, message: 'Select a branch' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select branch"
            options={visibleBranches.map((b) => ({
              value: String(b.id),
              label: b.name,
            }))}
          />
        </Form.Item>

        <Form.Item name="customerId" label="Client (optional — select existing member)">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Search client by name or mobile"
            options={customers.map((c) => ({
              value: String(c.id),
              label: `${c.name}${c.phone ? ` · ${c.phone}` : ''}`,
            }))}
          />
        </Form.Item>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: 'Select a category' }]}
          >
            <Select options={TICKET_CATEGORY_OPTIONS} />
          </Form.Item>

          <Form.Item
            name="priority"
            label="Priority"
            rules={[{ required: true, message: 'Select priority' }]}
          >
            <Select
              options={TICKET_PRIORITY_OPTIONS.map((p) => ({
                value: p.value,
                label: p.label,
              }))}
            />
          </Form.Item>
        </div>

        <Form.Item name="assignedToId" label="Assign To (optional)">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Leave unassigned or pick staff"
            options={branchEmployees.map((emp) => ({
              value: String(emp.id),
              label: `${emp.name} (${trainerTypeLabel(emp.trainerType ?? emp.roleName)})`,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="subject"
          label="Subject"
          rules={[{ required: true, message: 'Enter a subject' }]}
        >
          <Input placeholder="Brief summary of the issue" maxLength={120} />
        </Form.Item>

        <Form.Item
          name="description"
          label="Complaint / Issue Details"
          rules={[{ required: true, message: 'Enter details' }]}
        >
          <Input.TextArea
            rows={4}
            placeholder="Describe the client's issue or complaint…"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

