import {
  format,
  formatDistanceToNow,
  isAfter,
  isBefore,
  parseISO,
  differenceInDays,
  subDays,
  startOfDay,
  endOfDay,
  isValid,
} from 'date-fns';

export const parseSafeDate = (dateValue) => {
  if (!dateValue) return null;
  if (dateValue instanceof Date) return isValid(dateValue) ? dateValue : null;
  const parsed = parseISO(String(dateValue));
  return isValid(parsed) ? parsed : null;
};

export const formatDate = (dateValue, pattern = 'dd MMM yyyy') => {
  const date = parseSafeDate(dateValue);
  return date ? format(date, pattern) : '—';
};

export const formatDateTime = (dateValue) => {
  const date = parseSafeDate(dateValue);
  return date ? format(date, 'dd MMM yyyy, hh:mm a') : '—';
};

export const formatRelativeTime = (dateValue) => {
  const date = parseSafeDate(dateValue);
  return date ? formatDistanceToNow(date, { addSuffix: true }) : '—';
};

export const isTaskOverdue = (dueDate, status) => {
  if (!dueDate || status === 'Completed') return false;
  const date = parseSafeDate(dueDate);
  if (!date) return false;
  return isBefore(endOfDay(date), new Date());
};

export const isDueSoon = (dueDate, status, withinDays = 3) => {
  if (!dueDate || status === 'Completed') return false;
  const date = parseSafeDate(dueDate);
  if (!date) return false;
  const now = new Date();
  const diff = differenceInDays(date, startOfDay(now));
  return diff >= 0 && diff <= withinDays;
};

export const isWithinDateRange = (dateValue, daysOrRange) => {
  const date = parseSafeDate(dateValue);
  if (!date) return true;
  if (typeof daysOrRange === 'number') {
    const threshold = subDays(startOfDay(new Date()), daysOrRange);
    return isAfter(date, threshold) || date.getTime() === threshold.getTime();
  }
  if (daysOrRange?.from && daysOrRange?.to) {
    const from = startOfDay(parseSafeDate(daysOrRange.from));
    const to = endOfDay(parseSafeDate(daysOrRange.to));
    if (from && to) {
      return !isBefore(date, from) && !isAfter(date, to);
    }
  }
  return true;
};

export const toInputDate = (dateValue) => {
  const date = parseSafeDate(dateValue);
  return date ? format(date, 'yyyy-MM-dd') : '';
};
