import {
  format,
  formatDistanceToNow,
  formatDistance,
  formatDuration,
  intervalToDuration,
  differenceInMinutes,
  differenceInSeconds,
  differenceInHours,
  differenceInDays,
  differenceInMilliseconds,
  addMinutes,
  addHours,
  addDays,
  isValid,
  isPast,
  isFuture,
  isToday,
  isYesterday,
  isTomorrow,
  parseISO,
  parse,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek
} from 'date-fns';

import { enGB } from 'date-fns/locale';

// ============================================================
// CONFIGURATION
// ============================================================

export const DATE_LOCALE = enGB;

export const DEFAULT_DATE_FORMAT = 'dd MMM yyyy';

export const DEFAULT_DATETIME_FORMAT = 'dd MMM yyyy, HH:mm';

export const DEFAULT_TIME_FORMAT = 'HH:mm';

export const DEFAULT_TIMEZONE = 'Africa/Nairobi';

export const toDate = (date) => {
  if (date === null || date === undefined || date === '') {
    return null;
  }

  try {
    let parsed;

    if (date instanceof Date) {
      parsed = date;
    } else if (typeof date === 'number') {
      parsed = new Date(date);
    } else if (typeof date === 'string') {
      parsed = parseISO(date);
    } else {
      return null;
    }

    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Check whether a date is valid.
 */
export const isValidDate = (date) => {
  return toDate(date) !== null;
};

/**
 * Get current date.
 */
export const getCurrentDate = () => new Date();

/**
 * Get current Unix timestamp in milliseconds.
 */
export const getCurrentTimestamp = () => Date.now();

export const timeAgo = (date) => {
  const parsed = toDate(date);

  if (!parsed) return 'Unknown';

  try {
    return formatDistanceToNow(parsed, {
      addSuffix: true,
      locale: DATE_LOCALE
    });
  } catch {
    return 'Unknown';
  }
};

export const relativeTime = (date) => {
  const parsed = toDate(date);

  if (!parsed) return 'Unknown';

  try {
    return formatDistance(parsed, new Date(), {
      locale: DATE_LOCALE
    });
  } catch {
    return 'Unknown';
  }
};

export const smartDate = (date) => {
  const parsed = toDate(date);

  if (!parsed) return 'Unknown';

  try {
    if (isToday(parsed)) return 'Today';

    if (isYesterday(parsed)) return 'Yesterday';

    if (isTomorrow(parsed)) return 'Tomorrow';

    return formatDate(parsed);
  } catch {
    return 'Unknown';
  }
};

/**
 * Return a readable date and relative time.
 */
export const formatDateWithRelativeTime = (date) => {
  const parsed = toDate(date);

  if (!parsed) return 'Unknown';

  return `${formatDate(parsed)} (${timeAgo(parsed)})`;
};

export const formatDate = (date, fmt = DEFAULT_DATE_FORMAT) => {
  const parsed = toDate(date);

  if (!parsed) return '—';

  try {
    return format(parsed, fmt, {
      locale: DATE_LOCALE
    });
  } catch {
    return '—';
  }
};

export const formatDateTime = (date) => {
  return formatDate(date, DEFAULT_DATETIME_FORMAT);
};

export const formatTime = (date, use24Hour = true) => {
  return formatDate(
    date,
    use24Hour ? 'HH:mm' : 'hh:mm a'
  );
};

export const formatFullDate = (date) => {
  return formatDate(date, 'EEEE, dd MMMM yyyy');
};

export const formatShortDate = (date) => {
  return formatDate(date, 'dd/MM/yyyy');
};

export const formatMonthYear = (date) => {
  return formatDate(date, 'MMMM yyyy');
};

export const formatDayMonth = (date) => {
  return formatDate(date, 'dd MMM');
};

export const formatInputDate = (date) => {
  return formatDate(date, 'yyyy-MM-dd');
};

export const formatInputDateTime = (date) => {
  return formatDate(date, "yyyy-MM-dd'T'HH:mm");
};

export const formatInTimezone = (
  date,
  fmt = DEFAULT_DATETIME_FORMAT,
  timezone = DEFAULT_TIMEZONE
) => {
  const parsed = toDate(date);

  if (!parsed) return '—';

  try {
    const options = {
      timeZone: timezone,
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    };

    if (fmt.includes('HH') || fmt.includes('hh')) {
      options.hour = '2-digit';
      options.minute = '2-digit';
      options.hour12 = fmt.includes('a');
    }

    if (fmt.includes('EEEE')) {
      options.weekday = 'long';
    }

    return new Intl.DateTimeFormat('en-GB', options)
      .format(parsed);
  } catch {
    return '—';
  }
};

export const formatKenyanDateTime = (date) => {
  return formatInTimezone(
    date,
    DEFAULT_DATETIME_FORMAT,
    DEFAULT_TIMEZONE
  );
};

export const getTimezoneName = (
  date = new Date(),
  timezone = DEFAULT_TIMEZONE
) => {
  const parsed = toDate(date);

  if (!parsed) return 'Unknown';

  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      timeZoneName: 'short'
    })
      .formatToParts(parsed)
      .find((part) => part.type === 'timeZoneName')?.value || '';
  } catch {
    return 'Unknown';
  }
};

export const minutesToHumanReadable = (minutes) => {
  if (
    minutes === null ||
    minutes === undefined ||
    !Number.isFinite(Number(minutes)) ||
    Number(minutes) < 0
  ) {
    return '—';
  }

  const totalMinutes = Math.floor(Number(minutes));

  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const remainingMinutes = totalMinutes % 60;

  if (days > 0) {
    return remainingMinutes > 0
      ? `${days}d ${hours}h ${remainingMinutes}m`
      : hours > 0
        ? `${days}d ${hours}h`
        : `${days}d`;
  }

  return remainingMinutes > 0
    ? `${hours}h ${remainingMinutes}m`
    : `${hours}h`;
};

/**
 * Convert seconds into readable duration.
 */
export const secondsToHumanReadable = (seconds) => {
  if (
    !Number.isFinite(Number(seconds)) ||
    Number(seconds) < 0
  ) {
    return '—';
  }

  const totalSeconds = Math.floor(Number(seconds));

  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  return minutesToHumanReadable(totalSeconds / 60);
};

/**
 * Convert milliseconds into readable duration.
 */
export const millisecondsToHumanReadable = (milliseconds) => {
  if (
    !Number.isFinite(Number(milliseconds)) ||
    Number(milliseconds) < 0
  ) {
    return '—';
  }

  return secondsToHumanReadable(
    Number(milliseconds) / 1000
  );
};

/**
 * Calculate readable duration between two dates.
 */
export const getDurationBetween = (start, end = new Date()) => {
  const startDate = toDate(start);
  const endDate = toDate(end);

  if (!startDate || !endDate || endDate < startDate) {
    return '—';
  }

  const minutes = differenceInMinutes(endDate, startDate);

  return minutesToHumanReadable(minutes);
};

/**
 * Get detailed duration breakdown.
 */
export const getDurationBreakdown = (start, end = new Date()) => {
  const startDate = toDate(start);
  const endDate = toDate(end);

  if (!startDate || !endDate || endDate < startDate) {
    return null;
  }

  return intervalToDuration({
    start: startDate,
    end: endDate
  });
};

/**
 * Format duration object.
 */
export const formatDurationBreakdown = (duration) => {
  if (!duration) return '—';

  try {
    return formatDuration(duration, {
      format: ['days', 'hours', 'minutes'],
      zero: false
    });
  } catch {
    return '—';
  }
};

export const getEmergencyElapsedTime = (createdAt) => {
  const date = toDate(createdAt);

  if (!date) return '—';

  const elapsed = differenceInMinutes(new Date(), date);

  if (elapsed < 0) return 'Not started';

  return minutesToHumanReadable(elapsed);
};

/**
 * Calculate ambulance response time.
 */
export const getResponseTime = (createdAt, dispatchedAt) => {
  const start = toDate(createdAt);
  const end = toDate(dispatchedAt);

  if (!start || !end || end < start) return '—';

  return minutesToHumanReadable(
    differenceInMinutes(end, start)
  );
};

/**
 * Calculate ambulance arrival time.
 */
export const getArrivalTime = (dispatchedAt, arrivedAt) => {
  const start = toDate(dispatchedAt);
  const end = toDate(arrivedAt);

  if (!start || !end || end < start) return '—';

  return minutesToHumanReadable(
    differenceInMinutes(end, start)
  );
};

/**
 * Calculate total emergency resolution time.
 */
export const getResolutionTime = (createdAt, completedAt) => {
  const start = toDate(createdAt);
  const end = toDate(completedAt);

  if (!start || !end || end < start) return '—';

  return minutesToHumanReadable(
    differenceInMinutes(end, start)
  );
};

/**
 * Calculate emergency response metrics.
 */
export const getEmergencyTimeMetrics = (emergency) => {
  if (!emergency) return null;

  return {
    elapsedTime: getEmergencyElapsedTime(emergency.createdAt),

    responseTime: getResponseTime(
      emergency.createdAt,
      emergency.dispatchedAt
    ),

    arrivalTime: getArrivalTime(
      emergency.dispatchedAt,
      emergency.arrivedAt
    ),

    resolutionTime: getResolutionTime(
      emergency.createdAt,
      emergency.completedAt
    )
  };
};

export const getCountdown = (targetDate) => {
  const target = toDate(targetDate);

  if (!target) return null;

  const difference = differenceInMilliseconds(
    target,
    new Date()
  );

  const totalSeconds = Math.max(
    0,
    Math.floor(difference / 1000)
  );

  return {
    expired: difference <= 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60
  };
};

/**
 * Format countdown into readable text.
 */
export const formatCountdown = (targetDate) => {
  const countdown = getCountdown(targetDate);

  if (!countdown) return '—';

  if (countdown.expired) return 'Expired';

  const parts = [];

  if (countdown.days) parts.push(`${countdown.days}d`);
  if (countdown.hours) parts.push(`${countdown.hours}h`);
  if (countdown.minutes) parts.push(`${countdown.minutes}m`);

  parts.push(`${countdown.seconds}s`);

  return parts.join(' ');
};

// ============================================================
// DATE COMPARISON HELPERS
// ============================================================

export const isDatePast = (date) => {
  const parsed = toDate(date);
  return parsed ? isPast(parsed) : false;
};

export const isDateFuture = (date) => {
  const parsed = toDate(date);
  return parsed ? isFuture(parsed) : false;
};

export const isDateToday = (date) => {
  const parsed = toDate(date);
  return parsed ? isToday(parsed) : false;
};

export const isDateYesterday = (date) => {
  const parsed = toDate(date);
  return parsed ? isYesterday(parsed) : false;
};

export const isDateTomorrow = (date) => {
  const parsed = toDate(date);
  return parsed ? isTomorrow(parsed) : false;
};

export const getMinutesDifference = (start, end) => {
  const first = toDate(start);
  const second = toDate(end);

  if (!first || !second) return null;

  return differenceInMinutes(second, first);
};

/**
 * Get seconds between two dates.
 */
export const getSecondsDifference = (start, end) => {
  const first = toDate(start);
  const second = toDate(end);

  if (!first || !second) return null;

  return differenceInSeconds(second, first);
};

/**
 * Get hours between two dates.
 */
export const getHoursDifference = (start, end) => {
  const first = toDate(start);
  const second = toDate(end);

  if (!first || !second) return null;

  return differenceInHours(second, first);
};

/**
 * Get days between two dates.
 */
export const getDaysDifference = (start, end) => {
  const first = toDate(start);
  const second = toDate(end);

  if (!first || !second) return null;

  return differenceInDays(second, first);
};

/**
 * Add minutes to a date.
 */
export const addMinutesToDate = (date, minutes) => {
  const parsed = toDate(date);

  if (!parsed || !Number.isFinite(minutes)) return null;

  return addMinutes(parsed, minutes);
};

/**
 * Add hours to a date.
 */
export const addHoursToDate = (date, hours) => {
  const parsed = toDate(date);

  if (!parsed || !Number.isFinite(hours)) return null;

  return addHours(parsed, hours);
};

/**
 * Add days to a date.
 */
export const addDaysToDate = (date, days) => {
  const parsed = toDate(date);

  if (!parsed || !Number.isFinite(days)) return null;

  return addDays(parsed, days);
};

/**
 * Get beginning and end of a day.
 */
export const getDayRange = (date = new Date()) => {
  const parsed = toDate(date);

  if (!parsed) return null;

  return {
    start: startOfDay(parsed),
    end: endOfDay(parsed)
  };
};

/**
 * Get beginning and end of a week.
 * Uses Monday as the first day.
 */
export const getWeekRange = (date = new Date()) => {
  const parsed = toDate(date);

  if (!parsed) return null;

  return {
    start: startOfWeek(parsed, { weekStartsOn: 1 }),
    end: endOfWeek(parsed, { weekStartsOn: 1 })
  };
};

export const parseCustomDate = (
  value,
  dateFormat = 'dd/MM/yyyy'
) => {
  if (!value || typeof value !== 'string') return null;

  try {
    const parsed = parse(value, dateFormat, new Date());

    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const sortByDate = (
  records = [],
  field = 'createdAt',
  order = 'desc'
) => {
  if (!Array.isArray(records)) return [];

  return [...records].sort((a, b) => {
    const dateA = toDate(a?.[field]);
    const dateB = toDate(b?.[field]);

    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;

    return order === 'asc'
      ? dateA.getTime() - dateB.getTime()
      : dateB.getTime() - dateA.getTime();
  });
};

/**
 * Filter records within a date range.
 */
export const filterByDateRange = (
  records = [],
  startDate,
  endDate,
  field = 'createdAt'
) => {
  const start = toDate(startDate);
  const end = toDate(endDate);

  if (!Array.isArray(records) || !start || !end || end < start) {
    return [];
  }

  return records.filter((record) => {
    const date = toDate(record?.[field]);

    return date &&
      date >= start &&
      date <= end;
  });
};

const formatTimeUtils = {
  DATE_LOCALE,
  DEFAULT_DATE_FORMAT,
  DEFAULT_DATETIME_FORMAT,
  DEFAULT_TIME_FORMAT,
  DEFAULT_TIMEZONE,

  toDate,
  isValidDate,
  getCurrentDate,
  getCurrentTimestamp,

  timeAgo,
  relativeTime,
  smartDate,
  formatDateWithRelativeTime,

  formatDate,
  formatDateTime,
  formatTime,
  formatFullDate,
  formatShortDate,
  formatMonthYear,
  formatDayMonth,
  formatInputDate,
  formatInputDateTime,

  formatInTimezone,
  formatKenyanDateTime,
  getTimezoneName,

  minutesToHumanReadable,
  secondsToHumanReadable,
  millisecondsToHumanReadable,
  getDurationBetween,
  getDurationBreakdown,
  formatDurationBreakdown,

  getEmergencyElapsedTime,
  getResponseTime,
  getArrivalTime,
  getResolutionTime,
  getEmergencyTimeMetrics,

  getCountdown,
  formatCountdown,

  isDatePast,
  isDateFuture,
  isDateToday,
  isDateYesterday,
  isDateTomorrow,

  getMinutesDifference,
  getSecondsDifference,
  getHoursDifference,
  getDaysDifference,

  addMinutesToDate,
  addHoursToDate,
  addDaysToDate,

  getDayRange,
  getWeekRange,

  parseCustomDate,
  sortByDate,
  filterByDateRange
};

export default formatTimeUtils;