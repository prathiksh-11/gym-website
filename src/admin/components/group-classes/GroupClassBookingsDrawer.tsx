import { SearchOutlined } from '@ant-design/icons';
import {
  Avatar,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Input,
  Skeleton,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useGroupClassBookings } from '@/hooks/useGroupClasses';
import type { GroupClass, GroupClassBooking } from '@/types';
import { formatDateTime } from '@/utils/format';
import {
  SHORT_DAY_LABEL,
  formatClassDateChip,
  formatTime12h,
  getClassOccurrenceDates,
  getNextClassDate,
} from '@/utils/group-class';

interface GroupClassBookingsDrawerProps {
  groupClass?: GroupClass;
  onClose: () => void;
}

const matches = (booking: GroupClassBooking, text: string) =>
  `${booking.name} ${booking.mobile ?? ''} ${booking.branchName ?? ''}`
    .toLowerCase()
    .includes(text.trim().toLowerCase());

export const GroupClassBookingsDrawer = ({
  groupClass,
  onClose,
}: GroupClassBookingsDrawerProps) => {
  const [search, setSearch] = useState('');
  const defaultDate = useMemo(
    () =>
      groupClass
        ? (getNextClassDate(groupClass.daysOfWeek) ??
          dayjs().format('YYYY-MM-DD'))
        : dayjs().format('YYYY-MM-DD'),
    [groupClass],
  );
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);

  useEffect(() => {
    if (groupClass) {
      setSelectedDate(defaultDate);
      setSearch('');
    }
  }, [groupClass, defaultDate]);

  const occurrenceDates = useMemo(
    () =>
      groupClass ? getClassOccurrenceDates(groupClass.daysOfWeek, 1, 2) : [],
    [groupClass],
  );

  const { data, isLoading, isError, refetch } = useGroupClassBookings(
    groupClass?.id,
    selectedDate,
  );

  const bookings = (data ?? []).filter((b) => b.status !== 'cancelled');
  const shown = bookings.filter((b) => matches(b, search));

  const renderList = () => {
    if (isLoading) return <Skeleton active avatar paragraph={{ rows: 3 }} />;
    if (isError) {
      return (
        <Empty description="Could not load registered members">
          <Button onClick={() => void refetch()}>Try again</Button>
        </Empty>
      );
    }
    if (!bookings.length) {
      return (
        <Empty
          description={`No members registered for ${formatClassDateChip(selectedDate)}`}
        />
      );
    }
    if (!shown.length) return <Empty description="No matching member found" />;

    return (
      <ul className="evt-who__list">
        {shown.map((b) => (
          <li key={b.id}>
            <Avatar size={40} src={b.image}>
              {b.name.charAt(0).toUpperCase()}
            </Avatar>
            <div className="evt-who__member">
              <strong>{b.name}</strong>
              {b.mobile && <a href={`tel:${b.mobile}`}>{b.mobile}</a>}
            </div>
            <div className="evt-who__paid">
              <span>{b.bookedAt ? formatDateTime(b.bookedAt) : '—'}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <Drawer
      title="Registered Members"
      open={Boolean(groupClass)}
      onClose={onClose}
      width={520}
      destroyOnHidden
    >
      {groupClass && (
        <div className="evt-who">
          <div>
            <h3>{groupClass.title}</h3>
            <p>
              {groupClass.branchName}
              {groupClass.daysOfWeek.length > 0
                ? ` · ${groupClass.daysOfWeek.map((d) => SHORT_DAY_LABEL[d]).join(', ')}`
                : ''}{' '}
              · {formatTime12h(groupClass.startTime)} –{' '}
              {formatTime12h(groupClass.endTime)}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-neutral-600">
                Class Date
              </span>
              <DatePicker
                size="small"
                allowClear={false}
                format="ddd, DD MMM YYYY"
                value={dayjs(selectedDate, 'YYYY-MM-DD')}
                onChange={(d) => {
                  if (d) setSelectedDate(d.format('YYYY-MM-DD'));
                }}
              />
            </div>
            {occurrenceDates.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {occurrenceDates.map((dateStr) => {
                  const isSelected = dateStr === selectedDate;
                  return (
                    <Button
                      key={dateStr}
                      size="small"
                      type={isSelected ? 'primary' : 'default'}
                      onClick={() => setSelectedDate(dateStr)}
                    >
                      {formatClassDateChip(dateStr)}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <dl className="evt-who__totals">
            <div>
              <dt>Total Registered</dt>
              <dd>{bookings.length}</dd>
            </div>
            <div>
              <dt>For Date</dt>
              <dd>{dayjs(selectedDate, 'YYYY-MM-DD').format('DD MMM YYYY')}</dd>
            </div>
          </dl>

          {bookings.length > 0 && (
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search member name or mobile"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}

          {renderList()}
        </div>
      )}
    </Drawer>
  );
};

