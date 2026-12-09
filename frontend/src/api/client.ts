// API client: every request to the backend goes through here

// Field error from a 400 response
export interface FieldError {
  field: string
  message: string
}

// Error thrown by every failed request (status 0 means the server can't be reached)
export class ApiError extends Error {
  readonly status: number
  readonly details: FieldError[]

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

// List response
export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface Page<T> {
  data: T[]
  pagination: Pagination
}

// Common list query
export interface ListQuery {
  page?: number
  limit?: number
  search?: string
  order?: 'asc' | 'desc'
}

type QueryValue = string | number | boolean | null | undefined

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: object
}

// Build the query string, skipping empty values
function toQueryString(query?: object): string {
  if (!query) return ''

  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query) as [string, QueryValue][]) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }

  const text = params.toString()
  return text ? `?${text}` : ''
}

// Called when the refresh fails, so AuthContext logs the user out
type Listener = () => void
const sessionExpiredListeners = new Set<Listener>()

export function onSessionExpired(listener: Listener): () => void {
  sessionExpiredListeners.add(listener)
  return () => sessionExpiredListeners.delete(listener)
}

// No refresh for these routes
const NO_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout']

// Requests that get a 401 at the same time share one refresh
let refreshing: Promise<boolean> | null = null

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = send('/auth/refresh', { method: 'POST' })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null
      })
  }

  return refreshing
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  // absolute URL, so it also works in the tests
  const url = new URL(`/api${path}${toQueryString(options.query)}`, window.location.origin)

  try {
    return await fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check that the backend is running.")
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  // API error format: { error, details }
  const body = (await response.json().catch(() => null)) as {
    error?: string
    details?: FieldError[]
  } | null

  const message = body?.error ?? `Request failed with status ${response.status}.`
  return new ApiError(response.status, message, body?.details ?? [])
}

// Send a request, refresh once on 401 and retry
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)

  if (response.status === 401 && !NO_REFRESH.includes(path)) {
    const refreshed = await refreshSession()

    if (refreshed) {
      response = await send(path, options)
    } else {
      sessionExpiredListeners.forEach((listener) => listener())
    }
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  // 204 No Content
  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

// Field errors as { field: message } for the forms
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}

  const result: Record<string, string> = {}

  for (const detail of error.details) {
    // first message of each field
    if (!(detail.field in result)) {
      result[detail.field] = detail.message
    }
  }

  return result
}

// Message to show for any error
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Something went wrong. Please try again.'
}

// list, get, create, update and remove for one module
export interface CrudApi<T, Create, Update, Query> {
  list(query?: Query): Promise<Page<T>>
  get(id: number): Promise<T>
  create(input: Create): Promise<T>
  update(id: number, changes: Update): Promise<T>
  remove(id: number): Promise<void>
}

// Any filters, until the module adds its own query type
export type AnyQuery = ListQuery & Record<string, QueryValue>

export function crudApi<T, Create = Partial<T>, Update = Partial<T>, Query extends object = AnyQuery>(
  path: string,
): CrudApi<T, Create, Update, Query> {
  return {
    list: (query) => apiRequest<Page<T>>(path, { query }),
    get: (id) => apiRequest<{ data: T }>(`${path}/${id}`).then((body) => body.data),
    create: (input) =>
      apiRequest<{ data: T }>(path, { method: 'POST', body: input }).then((body) => body.data),
    update: (id, changes) =>
      apiRequest<{ data: T }>(`${path}/${id}`, { method: 'PUT', body: changes }).then(
        (body) => body.data,
      ),
    remove: (id) => apiRequest<void>(`${path}/${id}`, { method: 'DELETE' }),
  }
}
