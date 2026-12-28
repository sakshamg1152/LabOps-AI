export function getTodayYmdInTimezone(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }
}

export function addDaysToYmd(ymd, deltaDays) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getZonedDatePartsObj(timestampMs, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(timestampMs));
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function getZonedDatePartsMs(timestampMs, timeZone) {
  const p = getZonedDatePartsObj(timestampMs, timeZone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
}

/**
 * Converts YYYY-MM-DD 00:00:00.000 in the target IANA timezone to a UTC ISO string with ms.
 */
export function zonedDateStartToUtcIso(ymd, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return undefined;
  const [y, m, d] = ymd.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  if (!timeZone) {
    return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  }
  try {
    const firstSeen = getZonedDatePartsMs(guess, timeZone);
    const refined = guess - (firstSeen - guess);
    const secondSeen = getZonedDatePartsMs(refined, timeZone);
    const finalUtc = refined - (secondSeen - guess);
    return new Date(finalUtc).toISOString();
  } catch {
    return new Date(guess).toISOString();
  }
}

/**
 * Builds UTC ISO date range bounds where `from` is inclusive start of fromYmd and
 * `to` is exclusive start of the day after toYmd in the target timezone.
 */
export function buildTimezoneDateBounds(fromYmd, toYmd, timeZone) {
  const from = fromYmd ? zonedDateStartToUtcIso(fromYmd, timeZone) : undefined;
  let to;
  if (toYmd) {
    const nextYmd = addDaysToYmd(toYmd, 1);
    to = nextYmd ? zonedDateStartToUtcIso(nextYmd, timeZone) : undefined;
  }
  return { from, to };
}

/**
 * Converts a local date (YYYY-MM-DD) and time (HH:mm) in the target college IANA timezone
 * into a UTC ISO string with milliseconds, safely detecting invalid calendar dates or
 * nonexistent DST gap times.
 */
export function zonedDateTimeToUtcIso(dateYmd, timeHm, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateYmd || ''))) {
    return { ok: false, error: 'Please select a valid booking date.' };
  }
  if (!/^\d{2}:\d{2}$/.test(String(timeHm || ''))) {
    return { ok: false, error: 'Please select a valid time.' };
  }

  const [y, m, d] = dateYmd.split('-').map(Number);
  const [hh, mm] = timeHm.split(':').map(Number);

  const calendarCheck = new Date(Date.UTC(y, m - 1, d));
  if (
    calendarCheck.getUTCFullYear() !== y ||
    calendarCheck.getUTCMonth() !== m - 1 ||
    calendarCheck.getUTCDate() !== d ||
    hh < 0 ||
    hh > 23 ||
    mm < 0 ||
    mm > 59
  ) {
    return { ok: false, error: 'Selected date or time is invalid.' };
  }

  const guess = Date.UTC(y, m - 1, d, hh, mm, 0, 0);

  if (!timeZone) {
    const localDt = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (Number.isNaN(localDt.getTime())) {
      return { ok: false, error: 'Unable to parse the selected date and time.' };
    }
    return { ok: true, iso: localDt.toISOString(), ms: localDt.getTime() };
  }

  try {
    const firstSeen = getZonedDatePartsMs(guess, timeZone);
    const refined = guess - (firstSeen - guess);
    const secondSeen = getZonedDatePartsMs(refined, timeZone);
    const finalUtc = refined - (secondSeen - guess);
    const roundTrip = getZonedDatePartsObj(finalUtc, timeZone);

    if (
      roundTrip.year !== y ||
      roundTrip.month !== m ||
      roundTrip.day !== d ||
      roundTrip.hour !== hh ||
      roundTrip.minute !== mm
    ) {
      return {
        ok: false,
        error: `The selected local time does not exist in ${timeZone} (for example, during a daylight saving transition). Please choose another time.`,
      };
    }

    return { ok: true, iso: new Date(finalUtc).toISOString(), ms: finalUtc };
  } catch {
    return {
      ok: false,
      error: 'Unable to convert the selected date and time using the college timezone.',
    };
  }
}

export function formatTimestampInTimezone(dateString, timeZone) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return '—';

  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };

  if (timeZone) {
    try {
      return parsed.toLocaleString(undefined, { ...options, timeZone });
    } catch {
      return parsed.toLocaleString(undefined, options);
    }
  }
  return parsed.toLocaleString(undefined, options);
}

export function formatBookingWindowInTimezone(startTime, endTime, timeZone) {
  if (!startTime || !endTime) return '—';
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—';

  const timeOpts = {
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  };
  const dateOpts = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  };

  try {
    const startDate = start.toLocaleDateString(undefined, dateOpts);
    const endDate = end.toLocaleDateString(undefined, dateOpts);
    const startClock = start.toLocaleTimeString(undefined, timeOpts);
    const endClock = end.toLocaleTimeString(undefined, timeOpts);
    if (startDate === endDate) {
      return `${startDate} • ${startClock} – ${endClock}`;
    }
    return `${startDate} ${startClock} – ${endDate} ${endClock}`;
  } catch {
    return `${start.toLocaleString()} – ${end.toLocaleString()}`;
  }
}

export function formatDurationBetweenIso(startIso, endIso) {
  if (!startIso || !endIso) return '—';
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return '—';
  const totalMinutes = Math.round(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} hr${hours === 1 ? '' : 's'}`;
  return `${hours} hr${hours === 1 ? '' : 's'} ${minutes} min`;
}
