
import { PaginationQueryDto } from '../dto/pagination-query.dto';
import {
  PaginatedResult,
  PaginationMeta,
} from '../interfaces/pagination.interface';

export function getPagination(query: PaginationQueryDto) {
  const page = query.page;
  const limit = query.limit;

  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function getPaginationMeta(
  totalItems: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.ceil(totalItems / limit);

  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1 && totalPages > 0;

  return {
    totalItems,
    itemCount: Math.min(
      limit,
      Math.max(totalItems - (page - 1) * limit, 0),
    ),
    itemsPerPage: limit,
    totalPages,
    currentPage: page,
    hasNextPage,
    hasPreviousPage,
    nextPage: hasNextPage ? page + 1 : null,
    previousPage: hasPreviousPage ? page - 1 : null,
  };
}

export function createPaginatedResult<T>(
  items: T[],
  totalItems: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    items,
    meta: getPaginationMeta(totalItems, page, limit),
  };
}
