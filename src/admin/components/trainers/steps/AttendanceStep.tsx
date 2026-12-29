import { ChevronDownIcon, ChevronRightIcon, CopyIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Popover,
  Tag,
  TimePicker,
  message,
} from 'antd';
import type { FormInstance } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import type { Branch } from '@/types';
import {
  SHIFT_DAY_OPTIONS,
  SHIFT_MAX_SLOTS_PER_DAY,
  calculateDayShiftMinutes,
  formatMinutesDuration,
  parseHHMMToMinutes,
  shiftSlotDurationMinutes,
  validateShiftDaySlots,
} from '@/utils/payroll';
import type {
  DaySlotsMap,
  EmployeeShiftSlotFormItem,
  EmployeeStepperFormValues,
} from '../formTypes';
import { FieldLabel } from '../RequirementBadge';
import { YesNoSegmented } from '../YesNoSegmented';

interface AttendanceStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  branches: Branch[];
}

const EMPTY_STRING_LIST: string[] = [];

const toSlotStrings = (items?: EmployeeShiftSlotFormItem[]) =>
  (items ?? []).map((item) => ({
    start: item?.startTime ? dayjs(item.startTime).format('HH:mm') : null,
    end: item?.endTime ? dayjs(item.endTime).format('HH:mm') : null,
  }));

const cloneSlots = (items: EmployeeShiftSlotFormItem[] = []): EmployeeShiftSlotFormItem[] =>
  items
    .filter((s) => s?.startTime || s?.endTime)
    .slice(0, SHIFT_MAX_SLOTS_PER_DAY)
    .map((s) => ({
      startTime: s?.startTime ? dayjs(s.startTime) : null,
      endTime: s?.endTime ? dayjs(s.endTime) : null,
    }));

const formatSlotSummary = (items: EmployeeShiftSlotFormItem[] = []): string => {
  const parts = items
    .filter((s) => s?.startTime && s?.endTime)
    .map(
      (s) =>
        `${dayjs(s.startTime).format('hh:mm A')} – ${dayjs(s.endTime).format('hh:mm A')}`,
    );
  return parts.join(', ');
};

const isOvernightSlot = (slot?: EmployeeShiftSlotFormItem): boolean => {
  if (!slot?.startTime || !slot?.endTime) return false;
  const s = parseHHMMToMinutes(dayjs(slot.startTime).format('HH:mm'));
  const e = parseHHMMToMinutes(dayjs(slot.endTime).format('HH:mm'));
  return s !== null && e !== null && e < s;
};

interface SlotListEditorProps {
  listName: string | (string | number)[];
  slotsValue?: EmployeeShiftSlotFormItem[];
  allowEmpty?: boolean;
  compact?: boolean;
}

const SlotListEditor = ({
  listName,
  slotsValue = [],
  allowEmpty = false,
  compact = false,
}: SlotListEditorProps) => {
  const completeRawSlots = toSlotStrings(slotsValue).filter(
    (s): s is { start: string; end: string } => Boolean(s.start && s.end),
  );
  const totalMinutes = calculateDayShiftMinutes(completeRawSlots);
  const listError = validateShiftDaySlots(completeRawSlots);

  return (
    <div className="emp-shift-slots">
      <Form.List
        name={listName}
        rules={[
          {
            validator: async (_, value: EmployeeShiftSlotFormItem[] | undefined) => {
              const items = value ?? [];
              if (items.length > SHIFT_MAX_SLOTS_PER_DAY) {
                throw new Error(`Maximum ${SHIFT_MAX_SLOTS_PER_DAY} slots allowed per day`);
              }
              const strings = toSlotStrings(items);
              const err = validateShiftDaySlots(strings);
              if (err) throw new Error(err);
            },
          },
        ]}
      >
        {(fields, { add, remove }, { errors }) => (
          <div className="emp-shift-slots__stack">
            {fields.map((field, idx) => {
              const slotItem = slotsValue[field.name];
              const overnight = isOvernightSlot(slotItem);
              const duration =
                slotItem?.startTime && slotItem?.endTime
                  ? shiftSlotDurationMinutes(
                      dayjs(slotItem.startTime).format('HH:mm'),
                      dayjs(slotItem.endTime).format('HH:mm'),
                    )
                  : 0;

              return (
                <div
                  key={field.key}
                  className={`emp-shift-slot-row ${compact ? 'emp-shift-slot-row--compact' : ''}`}
                >
                  <div className="emp-shift-slot-row__label">
                    <span>Slot {idx + 1}</span>
                    {overnight && (
                      <Tag color="purple" className="emp-shift-overnight-tag">
                        Overnight
                      </Tag>
                    )}
                    {duration > 0 && (
                      <small className="emp-shift-slot-dur">
                        {formatMinutesDuration(duration)}
                      </small>
                    )}
                  </div>

                  <Form.Item
                    name={[field.name, 'startTime']}
                    dependencies={[
                      ...(Array.isArray(listName) ? [listName] : [[listName]]),
                      [...(Array.isArray(listName) ? listName : [listName]), field.name, 'endTime'],
                    ]}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator: async (_, val) => {
                          const basePath = Array.isArray(listName) ? listName : [listName];
                          const row = getFieldValue([...basePath, field.name]) as
                            | EmployeeShiftSlotFormItem
                            | undefined;
                          if (row?.endTime && !val) {
                            throw new Error('Select start time');
                          }
                        },
                      }),
                    ]}
                    style={{ marginBottom: 0 }}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      minuteStep={5}
                      style={{ width: '100%' }}
                      placeholder="Start"
                    />
                  </Form.Item>

                  <span className="emp-shift-dash">–</span>

                  <Form.Item
                    name={[field.name, 'endTime']}
                    dependencies={[
                      ...(Array.isArray(listName) ? [listName] : [[listName]]),
                      [...(Array.isArray(listName) ? listName : [listName]), field.name, 'startTime'],
                    ]}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator: async (_, val) => {
                          const basePath = Array.isArray(listName) ? listName : [listName];
                          const row = getFieldValue([...basePath, field.name]) as
                            | EmployeeShiftSlotFormItem
                            | undefined;
                          const start = row?.startTime;
                          if (start && !val) {
                            throw new Error('Select end time');
                          }
                          if (start && val && dayjs(start).format('HH:mm') === dayjs(val).format('HH:mm')) {
                            throw new Error('Start and end must differ');
                          }
                        },
                      }),
                    ]}
                    style={{ marginBottom: 0 }}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      minuteStep={5}
                      style={{ width: '100%' }}
                      placeholder="End"
                    />
                  </Form.Item>

                  {allowEmpty || fields.length > 1 ? (
                    <Button
                      type="text"
                      danger
                      icon={<Trash2Icon className="admin-icon" />}
                      onClick={() => remove(field.name)}
                      aria-label={`Remove slot ${idx + 1}`}
                    />
                  ) : (
                    <div style={{ width: 32 }} />
                  )}
                </div>
              );
            })}

            <div className="emp-shift-slots__footer">
              {fields.length < SHIFT_MAX_SLOTS_PER_DAY && (
                <Button
                  type="dashed"
                  size={compact ? 'small' : 'middle'}
                  icon={<PlusIcon className="admin-icon" />}
                  onClick={() => add({ startTime: null, endTime: null })}
                >
                  {fields.length === 0 ? 'Add slot' : `Add slot (${fields.length}/${SHIFT_MAX_SLOTS_PER_DAY})`}
                </Button>
              )}
              {totalMinutes > 0 && (
                <span
                  className={`emp-shift-hours-pill ${
                    listError ? 'emp-shift-hours-pill--error' : ''
                  }`}
                >
                  Total: {formatMinutesDuration(totalMinutes)} / 16h max
                </span>
              )}
            </div>

            {errors.length > 0 && (
              <div className="ant-form-item-explain-error" style={{ fontSize: '0.8rem' }}>
                {errors[0]}
              </div>
            )}
          </div>
        )}
      </Form.List>
    </div>
  );
};

interface CopyDayPopoverProps {
  sourceDay: number;
  sourceLabel: string;
  hasSlots: boolean;
  onCopyToDays: (sourceDay: number, targetDays: number[]) => void;
}

const CopyDayPopover = ({
  sourceDay,
  sourceLabel,
  hasSlots,
  onCopyToDays,
}: CopyDayPopoverProps) => {
  const [open, setOpen] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const otherDays = useMemo(
    () => SHIFT_DAY_OPTIONS.filter((o) => o.day !== sourceDay),
    [sourceDay],
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setSelectedDays([]);
    }
  };

  const applyTargets = (targets: number[]) => {
    const filtered = targets.filter((d) => d !== sourceDay);
    if (filtered.length === 0) {
      message.warning('Select at least one target day');
      return;
    }
    onCopyToDays(sourceDay, filtered);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      trigger="click"
      placement="bottomRight"
      title={`Copy ${sourceLabel} timing to`}
      content={
        <div
          className="emp-shift-copy-pop"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="emp-shift-copy-pop__presets">
            <Button
              size="small"
              onClick={() => applyTargets(otherDays.map((o) => o.day))}
            >
              All days
            </Button>
            <Button
              size="small"
              onClick={() => applyTargets([1, 2, 3, 4, 5, 6])}
            >
              Mon–Sat
            </Button>
            <Button
              size="small"
              onClick={() => applyTargets([1, 3, 5])}
            >
              Mon/Wed/Fri
            </Button>
            <Button
              size="small"
              onClick={() => applyTargets([2, 4, 6])}
            >
              Tue/Thu/Sat
            </Button>
          </div>

          <div className="emp-shift-copy-pop__days">
            {otherDays.map((opt) => {
              const checked = selectedDays.includes(opt.day);
              return (
                <Checkbox
                  key={opt.day}
                  checked={checked}
                  onChange={(e) => {
                    setSelectedDays((prev) =>
                      e.target.checked
                        ? [...prev, opt.day]
                        : prev.filter((d) => d !== opt.day),
                    );
                  }}
                >
                  {opt.short}
                </Checkbox>
              );
            })}
          </div>

          <div className="emp-shift-copy-pop__footer">
            <Button size="small" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="small"
              type="primary"
              disabled={selectedDays.length === 0}
              onClick={() => applyTargets(selectedDays)}
            >
              Apply ({selectedDays.length})
            </Button>
          </div>
        </div>
      }
    >
      <Button
        size="small"
        icon={<CopyIcon className="admin-icon" />}
        disabled={!hasSlots}
        onClick={(e) => e.stopPropagation()}
      >
        Duplicate
      </Button>
    </Popover>
  );
};

export const AttendanceStep = ({ form, branches }: AttendanceStepProps) => {
  const watchedAssignedBranchIds = Form.useWatch('assignedBranchIds', form);
  const assignedBranchIds = watchedAssignedBranchIds ?? EMPTY_STRING_LIST;
  const dateOfJoining = Form.useWatch('dateOfJoining', form);
  const sameTiming = Form.useWatch('sameTimingForAllDays', form) ?? true;
  const workingDays = Form.useWatch('workingDays', form) ?? [1, 2, 3, 4, 5, 6];
  const sharedSlots = Form.useWatch('sharedSlots', form) ?? [];
  const daySlots = (Form.useWatch('daySlots', form) ?? {}) as DaySlotsMap;
  const overtimeEligible = Form.useWatch('overtimeEligible', form) ?? true;

  const [expandedDays, setExpandedDays] = useState<Set<number>>(() => new Set([1]));

  const activeBranch = useMemo(
    () =>
      branches.find((b) => String(b.id) === String(assignedBranchIds[0])) ?? null,
    [branches, assignedBranchIds],
  );

  const handleToggleSameTiming = (checked: boolean) => {
    form.setFieldValue('sameTimingForAllDays', checked);

    if (!checked) {
      // Expand sharedSlots into selected working days so user doesn't lose entries
      const currentShared = (form.getFieldValue('sharedSlots') ?? []) as EmployeeShiftSlotFormItem[];
      const currentWorking = new Set<number>(
        (form.getFieldValue('workingDays') ?? [1, 2, 3, 4, 5, 6]).map(Number),
      );
      const nextDaySlots: DaySlotsMap = {};
      for (const opt of SHIFT_DAY_OPTIONS) {
        nextDaySlots[opt.day] = currentWorking.has(opt.day)
          ? cloneSlots(currentShared)
          : [];
      }
      form.setFieldValue('daySlots', nextDaySlots);
      // Collapse all except Sunday (or first day) so the per-day list is easy to scan
      setExpandedDays(new Set([0]));
    } else {
      // Collapse first active day's slots back into sharedSlots + workingDays
      const currentDays = (form.getFieldValue('daySlots') ?? {}) as DaySlotsMap;
      const activeDayNums: number[] = [];
      let firstSlots: EmployeeShiftSlotFormItem[] = [];

      for (const opt of SHIFT_DAY_OPTIONS) {
        const slots = (currentDays[opt.day] ?? []).filter((s) => s?.startTime || s?.endTime);
        if (slots.length > 0) {
          activeDayNums.push(opt.day);
          if (firstSlots.length === 0) {
            firstSlots = cloneSlots(slots);
          }
        }
      }

      if (activeDayNums.length > 0) {
        form.setFieldValue('workingDays', activeDayNums);
      }
      if (firstSlots.length > 0) {
        form.setFieldValue('sharedSlots', firstSlots);
      }
    }
  };

  const toggleWorkingDay = (dayNum: number) => {
    const current = new Set<number>((workingDays ?? []).map(Number));
    if (current.has(dayNum)) {
      current.delete(dayNum);
    } else {
      current.add(dayNum);
    }
    const ordered = SHIFT_DAY_OPTIONS.map((o) => o.day).filter((d) => current.has(d));
    form.setFieldValue('workingDays', ordered);
  };

  const toggleDayExpand = (dayNum: number) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayNum)) next.delete(dayNum);
      else next.add(dayNum);
      return next;
    });
  };

  const expandAllDays = () => {
    setExpandedDays(new Set(SHIFT_DAY_OPTIONS.map((o) => o.day)));
  };

  const collapseAllDays = () => {
    setExpandedDays(new Set());
  };

  const handleCopyToDays = (sourceDay: number, targetDays: number[]) => {
    const currentDays = (form.getFieldValue('daySlots') ?? {}) as DaySlotsMap;
    const sourceSlots = cloneSlots(currentDays[sourceDay] ?? []);
    if (sourceSlots.length === 0) {
      message.warning('No valid slots on this day to duplicate');
      return;
    }

    const nextDays: DaySlotsMap = { ...currentDays };
    for (const target of targetDays) {
      nextDays[target] = cloneSlots(sourceSlots);
    }
    form.setFieldValue('daySlots', nextDays);
    const sourceLabel = SHIFT_DAY_OPTIONS.find((o) => o.day === sourceDay)?.short ?? 'Day';
    const targetLabels = SHIFT_DAY_OPTIONS.filter((o) => targetDays.includes(o.day))
      .map((o) => o.short)
      .join(', ');
    message.success(`Copied ${sourceLabel} timing to ${targetLabels}`);
  };

  const handleClearDay = (dayNum: number) => {
    const currentDays = (form.getFieldValue('daySlots') ?? {}) as DaySlotsMap;
    form.setFieldValue('daySlots', { ...currentDays, [dayNum]: [] });
  };

  const allExpanded = expandedDays.size === SHIFT_DAY_OPTIONS.length;

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Shift & Attendance</h3>
        <p>Configure effective-dated working days, time slots, and attendance rules.</p>
      </div>

      {assignedBranchIds.length === 0 && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
          message="Select Assigned branches in the Employment step to view branch hours."
        />
      )}

      <div className="emp-section-card">
        <div className="emp-form-grid emp-form-grid--2" style={{ marginBottom: '0.85rem' }}>
          <Form.Item
            name="shiftEffectiveFrom"
            label={<FieldLabel label="Effective from" tier="before_payroll" />}
            dependencies={['dateOfJoining']}
            rules={[
              {
                validator: async (_, val) => {
                  const joining = form.getFieldValue('dateOfJoining');
                  if (val && joining && dayjs(val).isBefore(dayjs(joining), 'day')) {
                    throw new Error(
                      `Effective from must be on or after joining date (${dayjs(joining).format('YYYY-MM-DD')})`,
                    );
                  }
                },
              },
            ]}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="YYYY-MM-DD"
              disabledDate={(current) =>
                Boolean(dateOfJoining && current && current.isBefore(dayjs(dateOfJoining), 'day'))
              }
            />
          </Form.Item>

          <Form.Item
            name="shiftRemarks"
            label={<FieldLabel label="Schedule remarks" tier="optional" />}
          >
            <Input placeholder='e.g. "Moved to evening batch"' maxLength={200} />
          </Form.Item>
        </div>

        <div className="emp-section-card__head" style={{ marginBottom: '0.75rem' }}>
          <div>
            <FieldLabel label="Shift timings" tier="before_payroll" />
            <small className="emp-field-help" style={{ display: 'block', marginTop: 2 }}>
              {activeBranch?.openingTime && activeBranch?.closingTime
                ? `Branch hours: ${activeBranch.openingTime} – ${activeBranch.closingTime} · Up to 3 slots/day · Max 16h/day`
                : 'Up to 3 slots/day · Max 16h/day · Unselected days have no fixed timing'}
            </small>
          </div>
        </div>

        <Form.Item
          name="sameTimingForAllDays"
          valuePropName="checked"
          extra="Uncheck this to set different timings for each day (for example, a different timing on Sunday)."
          style={{ marginBottom: '0.85rem' }}
        >
          <Checkbox onChange={(e) => handleToggleSameTiming(e.target.checked)}>
            <strong>Same timing for all working days</strong>
          </Checkbox>
        </Form.Item>

        {sameTiming ? (
          <div className="emp-shift-shared-box">
            <Form.Item
              name="workingDays"
              label={<span className="emp-shift-sublabel">Working days</span>}
              style={{ marginBottom: '0.9rem' }}
            >
              <div className="emp-shift-days">
                {SHIFT_DAY_OPTIONS.map((opt) => {
                  const selected = (workingDays ?? []).map(Number).includes(opt.day);
                  return (
                    <button
                      key={opt.day}
                      type="button"
                      onClick={() => toggleWorkingDay(opt.day)}
                      className={`emp-shift-day-chip ${selected ? 'emp-shift-day-chip--on' : ''}`}
                    >
                      <span className="emp-shift-day-chip__box">{selected ? '✓' : ''}</span>
                      <span>{opt.short}</span>
                    </button>
                  );
                })}
              </div>
            </Form.Item>

            <SlotListEditor
              listName="sharedSlots"
              slotsValue={sharedSlots}
              allowEmpty={false}
            />
          </div>
        ) : (
          <div className="emp-shift-per-day">
            <div className="emp-shift-per-day__toolbar">
              <span className="emp-shift-sublabel">
                Click any day to edit slots, or use Duplicate to copy timings across days
              </span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <Button
                  size="small"
                  onClick={allExpanded ? collapseAllDays : expandAllDays}
                >
                  {allExpanded ? 'Collapse all' : 'Expand all'}
                </Button>
              </div>
            </div>

            {SHIFT_DAY_OPTIONS.map((opt) => {
              const slotsForDay = daySlots[opt.day] ?? [];
              const completeForDay = toSlotStrings(slotsForDay).filter(
                (s): s is { start: string; end: string } => Boolean(s.start && s.end),
              );
              const dayMinutes = calculateDayShiftMinutes(completeForDay);
              const dayError = validateShiftDaySlots(completeForDay);
              const isExpanded = expandedDays.has(opt.day);
              const summaryText = formatSlotSummary(slotsForDay);

              return (
                <div
                  key={opt.day}
                  className={`emp-shift-day-card ${dayError ? 'emp-shift-day-card--error' : ''}`}
                >
                  <div
                    className="emp-shift-day-card__head"
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleDayExpand(opt.day)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleDayExpand(opt.day);
                      }
                    }}
                  >
                    <div className="emp-shift-day-card__title">
                      <span className="emp-shift-day-card__chevron">
                        {isExpanded ? <ChevronDownIcon className="admin-icon" /> : <ChevronRightIcon className="admin-icon" />}
                      </span>
                      <strong>{opt.label}</strong>
                      {completeForDay.length === 0 ? (
                        <Tag style={{ borderRadius: 999, marginInlineEnd: 0 }}>
                          No fixed timing / Off
                        </Tag>
                      ) : dayError ? (
                        <Tag color="error" style={{ borderRadius: 999, marginInlineEnd: 0 }}>
                          {formatMinutesDuration(dayMinutes)} · Invalid
                        </Tag>
                      ) : (
                        <Tag color="orange" style={{ borderRadius: 999, marginInlineEnd: 0 }}>
                          {formatMinutesDuration(dayMinutes)}
                        </Tag>
                      )}
                      {!isExpanded && summaryText && (
                        <span className="emp-shift-day-card__summary">{summaryText}</span>
                      )}
                    </div>

                    <div
                      className="emp-shift-day-card__actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CopyDayPopover
                        sourceDay={opt.day}
                        sourceLabel={opt.short}
                        hasSlots={completeForDay.length > 0}
                        onCopyToDays={handleCopyToDays}
                      />
                      {completeForDay.length > 0 && (
                        <Button
                          size="small"
                          type="text"
                          danger
                          onClick={() => handleClearDay(opt.day)}
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: isExpanded ? 'block' : 'none' }}>
                    <SlotListEditor
                      listName={['daySlots', opt.day]}
                      slotsValue={slotsForDay}
                      allowEmpty
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name="overtimeEligible"
          label={<FieldLabel label="Overtime eligible" tier="required" />}
          rules={[{ required: true, message: 'Select overtime eligibility' }]}
        >
          <YesNoSegmented />
        </Form.Item>

        <Form.Item
          name="lateDeductionApplies"
          label={<FieldLabel label="Late deduction applies" tier="optional" />}
        >
          <YesNoSegmented />
        </Form.Item>

        {overtimeEligible && (
          <Form.Item
            name="overtimeHourlyRate"
            label={<FieldLabel label="Overtime amount (₹ / hr)" tier="optional" />}
            extra="Employee-wise hourly rate. Leave blank to use the studio Settings rate."
          >
            <InputNumber
              min={0}
              max={100000}
              precision={2}
              style={{ width: '100%' }}
              prefix="₹"
              suffix="/ hr"
              placeholder="e.g. 200"
            />
          </Form.Item>
        )}
      </div>
    </div>
  );
};
