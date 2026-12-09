import { HttpError } from "../errors/HttpError";

// Select a column from the allowed sorting fields
export function getSortColumn(
  sort: string,
  allowedColumns: Record<string, string>
): string {
  if (!Object.hasOwn(allowedColumns, sort)) {
    throw new HttpError(400, "Invalid sorting field.");
  }

  return allowedColumns[sort];
}

// Prepare a search value for ILIKE
export function getSearchValue(search: string): string {
  return `%${search}%`;
}
