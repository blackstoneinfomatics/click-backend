
import { Prisma } from '@prisma/client';

export function buildSearchFilter(
  search: string | undefined,
  fields: string[],
): Prisma.UserWhereInput {
  const value = search?.trim();

  if (!value || !fields.length) {
    return {};
  }

  return {
    OR: fields.map((field) => ({
      [field]: {
        contains: value,
        mode: 'insensitive',
      },
    })),
  } as Prisma.UserWhereInput;
}
