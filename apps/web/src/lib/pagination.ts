export const getPaginationState = (
  page: number,
  pageSize: number,
  total: number
) => ({
  totalPages: Math.max(1, Math.ceil(total / pageSize)),
  start: total === 0 ? 0 : (page - 1) * pageSize + 1,
  end: Math.min(total, page * pageSize),
});
