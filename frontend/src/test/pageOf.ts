// Build a list response like the API
export function pageOf<T>(data: T[], page = 1, limit = 10) {
  return {
    data,
    pagination: {
      total: data.length,
      page,
      limit,
      totalPages: Math.ceil(data.length / limit),
    },
  }
}
