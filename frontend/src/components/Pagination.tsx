// Total count and page buttons
import type { Pagination as PaginationData } from '../api/client'
import { Button } from './Button'
import styles from './Pagination.module.css'

interface PaginationProps {
  pagination: PaginationData | null
  onPage: (page: number) => void
  // "patient" shows "12 patients"
  noun?: string
  plural?: string
}

export function Pagination({ pagination, onPage, noun = 'result', plural }: PaginationProps) {
  if (!pagination) return null

  const { total, page, totalPages } = pagination
  const word = total === 1 ? noun : (plural ?? `${noun}s`)

  return (
    <nav className={styles.bar} aria-label="Pages">
      <p className={styles.total}>
        {total} {word}
      </p>
      {totalPages > 1 && (
        <div className={styles.controls}>
          <Button variant="quiet" size="small" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <span className={styles.page}>
            Page {page} of {totalPages}
          </span>
          <Button
            variant="quiet"
            size="small"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </nav>
  )
}
