
import { Prisma } from '@prisma/client';

export function buildDateRangeFilter(
  fromDate?: Date,
  toDate?: Date,
): Prisma.DateTimeFilter | undefined {
  if (!fromDate && !toDate) {
    return undefined;
  }

  if (fromDate && toDate && fromDate > toDate) {
    throw new Error('fromDate cannot be greater than toDate.');
  }

  return {
    ...(fromDate && { gte: fromDate }),
    ...(toDate && { lte: toDate }),
  };
}
