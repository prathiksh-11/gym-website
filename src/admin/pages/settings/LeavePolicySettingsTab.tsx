import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Empty,
  Input,
  InputNumber,
  Skeleton,
  Switch,
  Table,
  Tag,
  Upload,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  CalendarCheck2,
  ClipboardList,
  Clock3,
  Percent,
  DownloadIcon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { leaveApi, type LeaveSettingsData } from '@/api/leave.api';
import { SettingRow, SettingsPanel } from './SettingsParts';

export interface HolidayEntry {
  id: string;
  date: string;
  name: string;
}

export interface LeaveSettingsUiState {
  deductLeaveSalary: boolean;
  lopCutPercent: number;
  halfDayCutPercent: number;
  allowHalfDayLeave: boolean;
  sandwichRule: boolean;
  paidHolidays: boolean;
  overtimePayEnabled: boolean;
  overtimeHourlyRate: number;
  holidays: HolidayEntry[];
}

const DEFAULT_STATE: LeaveSettingsUiState = {
  deductLeaveSalary: true,
  lopCutPercent: 100,
  halfDayCutPercent: 50,
  allowHalfDayLeave: true,
  sandwichRule: false,
  paidHolidays: true,
  overtimePayEnabled: false,
  overtimeHourlyRate: 0,
  holidays: [],
};

const toUiState = ({ settings: s, holidays }: LeaveSettingsData): LeaveSettingsUiState => ({
  deductLeaveSalary: s.deduct_leave_salary,
  lopCutPercent: s.lop_cut_percent,
  halfDayCutPercent: s.half_day_cut_percent,
  allowHalfDayLeave: s.allow_half_day_leave,
  sandwichRule: s.sandwich_rule,
  paidHolidays: s.paid_holidays,
  overtimePayEnabled: Boolean(s.overtime_pay_enabled),
  overtimeHourlyRate: Number(s.overtime_hourly_rate ?? 0),
  holidays: (holidays ?? []).map((h, idx) => ({
    id: h.id != null ? String(h.id) : `srv-${idx}`,
    date: h.date,
    name: h.name,
  })),
});

const parseFlexibleDate = (raw: string): string | null => {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = dayjs(trimmed);
    return d.isValid() ? d.format('YYYY-MM-DD') : null;
  }
  const slashMatch = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (slashMatch) {
    const d = dayjs(
      `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[1].padStart(2, '0')}`,
    );
    return d.isValid() ? d.format('YYYY-MM-DD') : null;
  }
  const d = dayjs(trimmed);
  return d.isValid() ? d.format('YYYY-MM-DD') : null;
};

const parseCsvHolidays = (text: string): HolidayEntry[] => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const list: HolidayEntry[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const cells = lines[i].split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
    if (i === 0 && /date/i.test(cells[0] ?? '')) continue;
    const date = parseFlexibleDate(cells[0] ?? '');
    const name = (cells[1] ?? '').trim();
    if (!date || !name) continue;
    list.push({ id: `csv-${Date.now()}-${i}`, date, name });
  }
  return list;
};

export const LeavePolicySettingsTab = () => {
  const qc = useQueryClient();
  const [state, setState] = useState<LeaveSettingsUiState>(DEFAULT_STATE);
  const [holidayDate, setHolidayDate] = useState<Dayjs | null>(null);
  const [holidayName, setHolidayName] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const { data: serverData, isLoading } = useQuery({
    queryKey: ['leave', 'settings'],
    queryFn: () => leaveApi.getSettings(),
  });

  useEffect(() => {
    if (!serverData) return;
    setState(toUiState(serverData));
  }, [serverData]);

  const saveMutation = useMutation({
    mutationFn: () =>
      leaveApi.saveSettings({
        deduct_leave_salary: state.deductLeaveSalary,
        lop_cut_percent: state.lopCutPercent,
        half_day_cut_percent: state.halfDayCutPercent,
        allow_half_day_leave: state.allowHalfDayLeave,
        sandwich_rule: state.sandwichRule,
        paid_holidays: state.paidHolidays,
        overtime_pay_enabled: state.overtimePayEnabled,
        overtime_hourly_rate: state.overtimePayEnabled ? state.overtimeHourlyRate : 0,
        holidays: state.holidays.map((h) => ({
          date: h.date,
          name: h.name,
          is_paid: state.paidHolidays,
        })),
      }),
    onSuccess: () => {
      message.success('Leave & holiday settings saved');
      void qc.invalidateQueries({ queryKey: ['leave'] });
      void qc.invalidateQueries({ queryKey: ['trainer-drawer'] });
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to save leave settings');
    },
  });

  const update = <K extends keyof LeaveSettingsUiState>(
    key: K,
    value: LeaveSettingsUiState[K],
  ) => {
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const handleDownloadSample = () => {
    const csv = [
      'Date,Holiday Name',
      '2026-01-26,Republic Day',
      '2026-08-15,Independence Day',
      '2026-10-02,Gandhi Jayanti',
      '2026-12-25,Christmas Day',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'holidays-sample.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUpload = (file: File) => {
    setUploadedFileName(file.name);
    const lower = file.name.toLowerCase();

    if (lower.endsWith('.csv') || file.type.includes('csv') || lower.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const parsed = parseCsvHolidays(String(ev.target?.result ?? ''));
        if (!parsed.length) {
          message.warning('No valid rows found. Use columns: Date, Holiday Name');
          return;
        }
        update('holidays', parsed);
        message.success(`Loaded ${parsed.length} holidays from ${file.name}. Click Save settings to store in DB.`);
      };
      reader.readAsText(file);
      return false;
    }

    message.info(`Selected "${file.name}". Upload a .csv file (Date, Holiday Name) to load rows.`);
    return false;
  };

  const handleAddHoliday = () => {
    if (!holidayDate || !holidayName.trim()) {
      message.warning('Select date and enter holiday name');
      return;
    }
    const next: HolidayEntry = {
      id: `h-${Date.now()}`,
      date: holidayDate.format('YYYY-MM-DD'),
      name: holidayName.trim(),
    };
    update(
      'holidays',
      [...state.holidays, next].sort((a, b) => a.date.localeCompare(b.date)),
    );
    setHolidayDate(null);
    setHolidayName('');
  };

  const removeHoliday = (id: string) => {
    update(
      'holidays',
      state.holidays.filter((h) => h.id !== id),
    );
  };

  const columns: ColumnsType<HolidayEntry> = [
    {
      title: 'Date',
      dataIndex: 'date',
      width: 170,
      render: (d: string) => dayjs(d).format('DD MMM YYYY'),
    },
    {
      title: 'Holiday Name',
      dataIndex: 'name',
    },
    {
      title: '',
      width: 56,
      align: 'right',
      render: (_, row) => (
        <Button
          type="text"
          danger
          size="small"
          icon={<Trash2Icon className="admin-icon" />}
          onClick={() => removeHoliday(row.id)}
          aria-label={`Remove ${row.name}`}
        />
      ),
    },
  ];

  const sortedHolidays = [...state.holidays].sort((a, b) => a.date.localeCompare(b.date));

  const hasChanges =
    serverData && JSON.stringify(state) !== JSON.stringify(toUiState(serverData));
  const saveNote = !serverData
    ? 'Could not load your saved settings'
    : hasChanges
      ? 'You have unsaved changes'
      : 'All changes saved';

  if (isLoading && !serverData) {
    return (
      <section className="set__panel">
        <Skeleton active paragraph={{ rows: 6 }} />
      </section>
    );
  }

  return (
    <>
      <SettingsPanel
        icon={<Percent size={18} />}
        title="Salary deduction"
        hint="What happens to pay when leave goes over the paid quota"
      >
        <SettingRow
          title="Deduct salary for extra leave"
          hint="Cut pay automatically when an employee goes over the paid leave quota"
        >
          <Switch
            aria-label="Deduct salary for extra leave"
            checked={state.deductLeaveSalary}
            onChange={(v) => update('deductLeaveSalary', v)}
          />
        </SettingRow>
        <SettingRow
          title="Loss of Pay (LOP) day"
          hint="Share of one day's pay to cut for each LOP day"
          muted={!state.deductLeaveSalary}
        >
          <InputNumber
            aria-label="Loss of Pay day deduction percentage"
            size="large"
            min={0}
            max={200}
            step={5}
            disabled={!state.deductLeaveSalary}
            value={state.lopCutPercent}
            onChange={(v) => update('lopCutPercent', Number(v ?? 100))}
            suffix="%"
            style={{ width: 120 }}
          />
        </SettingRow>
        <SettingRow
          title="Half-day leave"
          hint="Share of one day's pay to cut for a half-day leave"
          muted={!state.deductLeaveSalary}
        >
          <InputNumber
            aria-label="Half-day deduction percentage"
            size="large"
            min={0}
            max={100}
            step={5}
            disabled={!state.deductLeaveSalary}
            value={state.halfDayCutPercent}
            onChange={(v) => update('halfDayCutPercent', Number(v ?? 50))}
            suffix="%"
            style={{ width: 120 }}
          />
        </SettingRow>
      </SettingsPanel>

      <SettingsPanel
        icon={<ClipboardList size={18} />}
        title="Leave rules"
        hint="How staff can request leave and how days are counted"
      >
        <SettingRow
          title="Allow half-day leave requests"
          hint="Staff can request 1st half or 2nd half leave"
        >
          <Switch
            aria-label="Allow half-day leave requests"
            checked={state.allowHalfDayLeave}
            onChange={(v) => update('allowHalfDayLeave', v)}
          />
        </SettingRow>
        <SettingRow
          title="Sandwich rule"
          hint="Count Sundays or holidays between continuous leave days as leave"
        >
          <Switch
            aria-label="Sandwich rule"
            checked={state.sandwichRule}
            onChange={(v) => update('sandwichRule', v)}
          />
        </SettingRow>
      </SettingsPanel>

      <SettingsPanel
        icon={<Clock3 size={18} />}
        title="Overtime"
        hint="Extra pay for approved overtime hours"
      >
        <SettingRow
          title="Overtime pay"
          hint="Applies to all overtime-eligible employees, unless they have their own rate"
        >
          <Switch
            aria-label="Overtime pay"
            checked={state.overtimePayEnabled}
            onChange={(v) => update('overtimePayEnabled', v)}
          />
        </SettingRow>
        {state.overtimePayEnabled && (
          <SettingRow
            title="Amount per hour"
            hint="Studio default rate, added to base salary for approved hours"
          >
            <InputNumber
              aria-label="Overtime amount per hour"
              size="large"
              min={0}
              max={100000}
              precision={2}
              value={state.overtimeHourlyRate}
              onChange={(v) => update('overtimeHourlyRate', Number(v ?? 0))}
              prefix="₹"
              suffix="/ hr"
              style={{ width: 170 }}
            />
          </SettingRow>
        )}
      </SettingsPanel>

      <SettingsPanel
        icon={<CalendarCheck2 size={18} />}
        title="Holidays"
        hint="Add holidays one by one, or upload a CSV file"
      >
        <SettingRow
          title="Paid holidays"
          hint="Do not cut salary or leave quota on these holidays"
        >
          <Switch
            aria-label="Paid holidays"
            checked={state.paidHolidays}
            onChange={(v) => update('paidHolidays', v)}
          />
        </SettingRow>

        <div className="set-holidays__add">
          <DatePicker
            size="large"
            format="DD MMM YYYY"
            value={holidayDate}
            onChange={(d) => setHolidayDate(d)}
            placeholder="Select date"
          />
          <Input
            size="large"
            placeholder="Holiday name"
            aria-label="Holiday name"
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
          />
          <Button
            size="large"
            icon={<PlusIcon className="admin-icon" />}
            onClick={handleAddHoliday}
          >
            Add
          </Button>
        </div>

        <Table<HolidayEntry>
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={sortedHolidays}
          pagination={{ pageSize: 6, hideOnSinglePage: true }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No holidays added yet"
              />
            ),
          }}
        />

        <div className="set-holidays__file">
          <Upload accept=".csv,.xlsx,.xls" showUploadList={false} beforeUpload={handleUpload}>
            <Button icon={<UploadIcon className="admin-icon" />}>Upload list</Button>
          </Upload>
          <Button
            type="text"
            icon={<DownloadIcon className="admin-icon" />}
            onClick={handleDownloadSample}
          >
            Sample CSV
          </Button>
          {uploadedFileName && <Tag color="green">{uploadedFileName}</Tag>}
        </div>
      </SettingsPanel>

      <div className="set__save">
        <span className={saveNote === 'All changes saved' ? undefined : 'is-dirty'}>{saveNote}</span>
        <Button
          type="primary"
          size="large"
          loading={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          Save settings
        </Button>
      </div>
    </>
  );
};
