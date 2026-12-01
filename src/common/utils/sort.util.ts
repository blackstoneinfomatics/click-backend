
import { Prisma } from '@prisma/client';

export function buildSortOrder<T extends string>(
  sortBy: string | undefined,
  sortOrder: 'asc' | 'desc' | undefined,
  allowedFields: readonly T[],
  defaultField: T,
): Record<T, Prisma.SortOrder> {
  const field =
    allowedFields.includes(sortBy as T)
      ? (sortBy as T)
      : defaultField;

  return {
    [field]: sortOrder ?? 'desc',
  } as Record<T, Prisma.SortOrder>;
}
