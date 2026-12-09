// Table with loading, error and empty states
import type { ReactNode } from 'react'
import { errorMessage } from '../api/client'
import styles from './DataTable.module.css'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right'
  width?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  error?: unknown
  empty: ReactNode
  onRowClick?: (row: T) => void
  // table name for screen readers
  caption?: string
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error,
  empty,
  onRowClick,
  caption,
}: DataTableProps<T>) {
  let state: ReactNode = null

  if (error) {
    state = (
      <p className={styles.error} role="alert">
        {errorMessage(error)}
      </p>
    )
  } else if (loading && rows.length === 0) {
    state = <p className={styles.state}>Loading...</p>
  } else if (rows.length === 0) {
    state = <p className={styles.state}>{empty}</p>
  }

  return (
    <div className={styles.wrap} aria-busy={loading}>
      <table className={`${styles.table} ${loading && rows.length > 0 ? styles.refreshing : ''}`}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                style={{ width: column.width, textAlign: column.align ?? 'left' }}
                scope="col"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        {!state && (
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={onRowClick ? styles.clickable : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                // open with Enter too
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === 'Enter') onRowClick(row)
                      }
                    : undefined
                }
              >
                {columns.map((column) => (
                  <td key={column.key} style={{ textAlign: column.align ?? 'left' }}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        )}
      </table>
      {state}
    </div>
  )
}
