import dayjs from 'dayjs';
import type { WeekDay } from '@/types';

const DAY_INDEX: Record<WeekDay, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

export const WEEK_DAYS: WeekDay[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const SHORT_DAY_LABEL: Record<WeekDay, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

/**
 * Returns the next upcoming YYYY-MM-DD occurrence (including today) for a recurring class.
 */
export const getNextClassDate = (
  daysOfWeek: WeekDay[],
  fromDate = dayjs(),
): string | null => {
  if (!daysOfWeek.length) return null;
  const targetIndices = new Set(daysOfWeek.map((d) => DAY_INDEX[d]));
  const start = fromDate.startOf('day');

  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = start.add(offset, 'day');
    if (targetIndices.has(candidate.day())) {
      return candidate.format('YYYY-MM-DD');
    }
  }
  return null;
};

/**
 * Returns upcoming and recent YYYY-MM-DD occurrences for quick date switching in the bookings drawer.
 */
export const getClassOccurrenceDates = (
  daysOfWeek: WeekDay[],
  pastCount = 2,
  upcomingCount = 4,
  referenceDate = dayjs(),
): string[] => {
  if (!daysOfWeek.length) return [referenceDate.format('YYYY-MM-DD')];
  const targetIndices = new Set(daysOfWeek.map((d) => DAY_INDEX[d]));
  const today = referenceDate.startOf('day');

  const past: string[] = [];
  for (let offset = 1; offset <= 21 && past.length < pastCount; offset += 1) {
    const candidate = today.subtract(offset, 'day');
    if (targetIndices.has(candidate.day())) {
      past.unshift(candidate.format('YYYY-MM-DD'));
    }
  }

  const upcoming: string[] = [];
  for (let offset = 0; offset < 28 && upcoming.length < upcomingCount; offset += 1) {
    const candidate = today.add(offset, 'day');
    if (targetIndices.has(candidate.day())) {
      upcoming.push(candidate.format('YYYY-MM-DD'));
    }
  }

  return [...past, ...upcoming];
};

export const formatTime12h = (hhmm?: string): string => {
  if (!hhmm) return '';
  const parsed = dayjs(`2000-01-01 ${hhmm}`, 'YYYY-MM-DD HH:mm');
  return parsed.isValid() ? parsed.format('h:mm A') : hhmm;
};

export const formatClassDateChip = (dateStr: string): string => {
  const d = dayjs(dateStr, 'YYYY-MM-DD');
  if (!d.isValid()) return dateStr;
  const today = dayjs().startOf('day');
  if (d.isSame(today, 'day')) return `Today · ${d.format('DD MMM')}`;
  if (d.isSame(today.add(1, 'day'), 'day')) return `Tomorrow · ${d.format('DD MMM')}`;
  return d.format('ddd, DD MMM');
};

