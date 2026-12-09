
import { BadRequestException } from '@nestjs/common';
import { DateTime } from 'luxon';

const LOCAL_DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm:ss";

/**
 * Converts a service-area local datetime into a UTC Date.
 * Rejects invalid, nonexistent and ambiguous local times.
 */
export function localDateTimeToUtc(
  value: string,
  timezone: string,
): Date {
  const dateTime = DateTime.fromISO(value, {
    zone: timezone,
  });

  if (
    !dateTime.isValid ||
    dateTime.toFormat(LOCAL_DATE_TIME_FORMAT) !== value
  ) {
    throw new BadRequestException(
      'Invalid or nonexistent local date/time for the service area timezone.',
    );
  }

  if (dateTime.getPossibleOffsets().length > 1) {
    throw new BadRequestException(
      'This local date/time is ambiguous due to daylight-saving changes.',
    );
  }

  return dateTime.toUTC().toJSDate();
}

/**
 * Converts a UTC Date into the service-area local datetime.
 */
export function utcToLocalDateTime(
  value: Date,
  timezone: string,
): string {
  return DateTime.fromJSDate(value, {
    zone: 'utc',
  })
    .setZone(timezone)
    .toFormat(LOCAL_DATE_TIME_FORMAT);
}

/**
 * Converts a service-area local calendar date into UTC.
 * Used for filtering override lists by local dates.
 */
export function localDateBoundaryToUtc(
  value: string,
  timezone: string,
  boundary: 'start' | 'end',
): Date {
  const dateTime = DateTime.fromISO(value, {
    zone: timezone,
  });

  if (
    !dateTime.isValid ||
    dateTime.toFormat('yyyy-MM-dd') !== value
  ) {
    throw new BadRequestException(
      'Invalid local calendar date.',
    );
  }

  const result =
    boundary === 'start'
      ? dateTime.startOf('day')
      : dateTime.endOf('day');

  return result.toUTC().toJSDate();
}
