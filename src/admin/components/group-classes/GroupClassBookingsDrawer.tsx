import { CheckOutlined, SearchOutlined, UndoOutlined } from '@ant-design/icons';
import {
  Avatar,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Input,
  Skeleton,
  Tag,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import {
  useGroupClassBookings,
  useGroupClassMutations,
} from '@/hooks/useGroupClasses';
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

const statusTagColor = (status: GroupClassBooking['status']) => {
  if (status === 'attended') return 'success';
  if (status === 'cancelled') return 'default';
  return 'processing';
};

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
      groupClass ? getClassOccurrenceDates(groupClass.daysOfWeek, 2, 4) : [],
    [groupClass],
  );

  const { data, isLoading, isError, refetch } = useGroupClassBookings(
    groupClass?.id,
    selectedDate,
  );
  const { updateBookingStatus } = useGroupClassMutations();

  const bookings = data ?? [];
  const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
  const attendedCount = bookings.filter((b) => b.status === 'attended').length;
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
          description={`No members joined for ${formatClassDateChip(selectedDate)}`}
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
              <span>
                Joined {b.bookedAt ? formatDateTime(b.bookedAt) : '—'}
              </span>
            </div>
            <div className="evt-who__paid">
              <Tag color={statusTagColor(b.status)} style={{ margin: 0 }}>
                {b.status === 'attended'
                  ? 'Attended'
                  : b.status === 'cancelled'
                    ? 'Cancelled'
                    : 'Booked'}
              </Tag>
              {groupClass && b.status !== 'cancelled' && (
                <Button
                  size="small"
                  type={b.status === 'attended' ? 'default' : 'primary'}
                  ghost={b.status !== 'attended'}
                  icon={
                    b.status === 'attended' ? (
                      <UndoOutlined />
                    ) : (
                      <CheckOutlined />
                    )
                  }
                  loading={updateBookingStatus.isPending}
                  onClick={() =>
                    updateBookingStatus.mutate({
                      classId: groupClass.id,
                      bookingId: b.id,
                      status: b.status === 'attended' ? 'booked' : 'attended',
                    })
                  }
                >
                  {b.status === 'attended' ? 'Undo' : 'Check in'}
                </Button>
              )}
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
      width={540}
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

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
                Select Class Date
              </span>
              <DatePicker
                size="small"
                allowClear={false}
                value={dayjs(selectedDate, 'YYYY-MM-DD')}
                onChange={(d) => {
                  if (d) setSelectedDate(d.format('YYYY-MM-DD'));
                }}
              />
            </div>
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
          </div>

          <dl className="evt-who__totals">
            <div>
              <dt>Joined</dt>
              <dd>{activeBookings.length}</dd>
            </div>
            <div>
              <dt>Attended</dt>
              <dd>{attendedCount}</dd>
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

