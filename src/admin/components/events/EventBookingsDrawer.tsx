import { SearchIcon } from 'lucide-react';
import { Avatar, Button, Drawer, Empty, Input, Skeleton } from 'antd';
import { useState } from 'react';
import { useEventBookings } from '@/hooks/useEvents';
import type { EventBooking, GymEvent } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format';

interface EventBookingsDrawerProps {
  event?: GymEvent;
  onClose: () => void;
}

const methodLabel = (method?: string) => {
  if (!method) return 'Paid online';
  if (method.toLowerCase() === 'upi') return 'Paid by UPI';
  return `Paid by ${method.replace(/_/g, ' ')}`;
};

const matches = (booking: EventBooking, text: string) =>
  `${booking.name} ${booking.mobile} ${booking.branchName}`
    .toLowerCase()
    .includes(text.trim().toLowerCase());

export const EventBookingsDrawer = ({
  event,
  onClose,
}: EventBookingsDrawerProps) => {
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch } = useEventBookings(event?.id);

  const bookings = data ?? [];
  const shown = bookings.filter((b) => matches(b, search));
  const received = bookings.reduce((sum, b) => sum + b.amount, 0);

  const list = () => {
    if (isLoading) return <Skeleton active avatar paragraph={{ rows: 3 }} />;
    if (isError) {
      return (
        <Empty description="Could not load the bookings">
          <Button onClick={() => void refetch()}>Try again</Button>
        </Empty>
      );
    }
    if (!bookings.length) return <Empty description="No one has booked yet" />;
    if (!shown.length) return <Empty description="No member found" />;
    return (
      <ul className="evt-who__list">
        {shown.map((b) => (
          <li key={b.id}>
            <Avatar size={42} src={b.image}>
              {b.name.charAt(0).toUpperCase()}
            </Avatar>
            <div className="evt-who__member">
              <strong>{b.name}</strong>
              {b.mobile && <a href={`tel:${b.mobile}`}>{b.mobile}</a>}
              <span>{b.branchName}</span>
            </div>
            <div className="evt-who__paid">
              <strong>{formatCurrency(b.amount)}</strong>
              <span>{methodLabel(b.paymentMethod)}</span>
              <span>{formatDateTime(b.bookedAt)}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <Drawer
      title="Who booked"
      open={Boolean(event)}
      onClose={onClose}
      afterOpenChange={(isOpen) => !isOpen && setSearch('')}
      width={520}
      destroyOnHidden
    >
      {event && (
        <div className="evt-who">
          <div>
            <h3>{event.title}</h3>
            <p>
              {formatDate(event.startAt)}
              {event.startTime ? ` · ${event.startTime}` : ''}
              {event.startTime && event.endTime ? `–${event.endTime}` : ''}
            </p>
          </div>

          <dl className="evt-who__totals">
            <div>
              <dt>Booked</dt>
              <dd>
                {event.registeredCount} of {event.capacity}
              </dd>
            </div>
            <div>
              <dt>Places left</dt>
              <dd>{Math.max(0, event.capacity - event.registeredCount)}</dd>
            </div>
            <div>
              <dt>Received</dt>
              <dd>{data ? formatCurrency(received) : '—'}</dd>
            </div>
          </dl>

          {bookings.length > 0 && (
            <Input
              allowClear
              prefix={<SearchIcon className="admin-icon" />}
              placeholder="Search name or mobile"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}

          {list()}
        </div>
      )}
    </Drawer>
  );
};
