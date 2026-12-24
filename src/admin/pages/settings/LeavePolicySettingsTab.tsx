import {
  DeleteOutlined,
  DownloadOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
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
import { CalendarCheck2, Percent } from 'lucide-react';
import { useEffect, useState } from 'react';
import { leaveApi } from '@/api/leave.api';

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
    const s = serverData.settings;
    setState({
      deductLeaveSalary: s.deduct_leave_salary,
      lopCutPercent: s.lop_cut_percent,
      halfDayCutPercent: s.half_day_cut_percent,
      allowHalfDayLeave: s.allow_half_day_leave,
      sandwichRule: s.sandwich_rule,
      paidHolidays: s.paid_holidays,
      overtimePayEnabled: Boolean(s.overtime_pay_enabled),
      overtimeHourlyRate: Number(s.overtime_hourly_rate ?? 0),
      holidays: (serverData.holidays ?? []).map((h, idx) => ({
        id: h.id != null ? String(h.id) : `srv-${idx}`,
        date: h.date,
        name: h.name,
      })),
    });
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
          icon={<DeleteOutlined />}
          onClick={() => removeHoliday(row.id)}
          aria-label={`Remove ${row.name}`}
        />
      ),
    },
  ];

  const sortedHolidays = [...state.holidays].sort((a, b) => a.date.localeCompare(b.date));

  if (isLoading && !serverData) {
    return (
      <section className="set__panel">
        <Skeleton active paragraph={{ rows: 6 }} />
      </section>
    );
  }

  return (
    <div className="leave-set-wrap">
      <section className="set__panel">
        <div className="set__panel-head">
          <Percent size={18} />
          <div>
            <h2>Leave &amp; Deduction Settings</h2>
            <p>Configure salary deduction, LOP cut percentage, half-day cut, and basic leave rules</p>
          </div>
        </div>

        <div className="set-row">
          <div>
            <strong>Employee leave salary deduction</strong>
            <p>Deduct pay automatically when employee exceeds paid leave quota</p>
          </div>
          <Switch
            checked={state.deductLeaveSalary}
            onChange={(v) => update('deductLeaveSalary', v)}
          />
        </div>

        <div className="set-row">
          <div>
            <strong>LOP deduction percentage</strong>
            <p>How much % of daily pay to cut per Loss of Pay day</p>
          </div>
          <InputNumber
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
        </div>

        <div className="set-row">
          <div>
            <strong>Half-day deduction percentage</strong>
            <p>How much % of daily pay to deduct for a half-day leave</p>
          </div>
          <InputNumber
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
        </div>

        <div className="set-row">
          <div>
            <strong>Allow half-day leave requests</strong>
            <p>Staff can request 1st half or 2nd half leave</p>
          </div>
          <Switch
            checked={state.allowHalfDayLeave}
            onChange={(v) => update('allowHalfDayLeave', v)}
          />
        </div>

        <div className="set-row">
          <div>
            <strong>Sandwich rule</strong>
            <p>Count Sundays or holidays falling between continuous leave days as leave</p>
          </div>
          <Switch
            checked={state.sandwichRule}
            onChange={(v) => update('sandwichRule', v)}
          />
        </div>

        <div className="set-row">
          <div>
            <strong>Overtime pay</strong>
            <p>Applicable to all overtime-eligible employees (unless a custom employee rate is set)</p>
          </div>
          <Switch
            checked={state.overtimePayEnabled}
            onChange={(v) => update('overtimePayEnabled', v)}
          />
        </div>

        {state.overtimePayEnabled && (
          <div className="set-row">
            <div>
              <strong>Overtime amount per hour</strong>
              <p>Studio default hourly rate added to base salary for approved overtime hours</p>
            </div>
            <InputNumber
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
          </div>
        )}

        <div className="set__actions" style={{ marginTop: '0.9rem' }}>
          <Button
            type="primary"
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            Save settings
          </Button>
        </div>
      </section>

      <section className="set__panel">
        <div className="set__panel-head">
          <CalendarCheck2 size={18} />
          <div>
            <h2>Holidays List</h2>
            <p>Upload a holiday CSV / Excel file or add holidays below</p>
          </div>
        </div>

        <div className="set-row">
          <div>
            <strong>Paid holidays</strong>
            <p>Do not deduct salary or leave quota on uploaded holidays</p>
          </div>
          <Switch
            checked={state.paidHolidays}
            onChange={(v) => update('paidHolidays', v)}
          />
        </div>

        <div className="leave-holiday-bar">
          <div className="leave-holiday-bar__left">
            <Upload
              accept=".csv,.xlsx,.xls"
              showUploadList={false}
              beforeUpload={handleUpload}
            >
              <Button type="primary" icon={<UploadOutlined />}>
                Upload Holidays List
              </Button>
            </Upload>
            <Button icon={<DownloadOutlined />} onClick={handleDownloadSample}>
              Sample CSV
            </Button>
            {uploadedFileName && <Tag color="green">{uploadedFileName}</Tag>}
          </div>
        </div>

        <div className="leave-holiday-add__row" style={{ marginBottom: '0.85rem' }}>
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
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
            style={{ flex: 1, minWidth: 180 }}
          />
          <Button
            size="large"
            icon={<PlusOutlined />}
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
                description="No holidays uploaded yet"
              />
            ),
          }}
        />

        <div className="set__actions" style={{ marginTop: '1rem' }}>
          <Button
            type="primary"
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            Save settings
          </Button>
        </div>
      </section>
    </div>
  );
};
