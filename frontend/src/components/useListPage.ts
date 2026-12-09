// Load a list page, with the page, search and filters kept in the URL
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Page, Pagination } from '../api/client'

type ParamValue = string | number | boolean | null | undefined

export interface ListPage<T> {
  rows: T[]
  pagination: Pagination | null
  loading: boolean
  error: unknown
  params: Record<string, string>
  setParams: (changes: Record<string, ParamValue>) => void
  reload: () => void
}

interface Result<T> {
  key: string
  rows: T[]
  pagination: Pagination | null
  error: unknown
}

export function useListPage<T, Q extends object>(
  load: (query: Q) => Promise<Page<T>>,
  fixed?: Partial<Q>,
): ListPage<T> {
  const [searchParams, setSearchParams] = useSearchParams()
  const [reloads, setReloads] = useState(0)

  // rerun the request only when the URL or the fixed values change
  const urlKey = searchParams.toString()
  const fixedKey = JSON.stringify(fixed ?? {})
  const requestKey = `${urlKey}|${fixedKey}|${reloads}`

  const params = useMemo(() => Object.fromEntries(new URLSearchParams(urlKey)), [urlKey])

  // last response and the request it belongs to
  const [result, setResult] = useState<Result<T>>({
    key: '',
    rows: [],
    pagination: null,
    error: null,
  })

  useEffect(() => {
    let current = true
    const query = {
      ...Object.fromEntries(new URLSearchParams(urlKey)),
      ...JSON.parse(fixedKey),
    } as Q

    load(query)
      .then((page) => {
        if (current) {
          setResult({ key: requestKey, rows: page.data, pagination: page.pagination, error: null })
        }
      })
      .catch((loadError: unknown) => {
        if (current) {
          setResult({ key: requestKey, rows: [], pagination: null, error: loadError })
        }
      })

    // ignore old responses
    return () => {
      current = false
    }
  }, [load, urlKey, fixedKey, requestKey])

  // loading until the response for the current URL arrives
  const loading = result.key !== requestKey

  const setParams = useCallback(
    (changes: Record<string, ParamValue>) => {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous)

        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined || value === null || value === '') {
            next.delete(key)
          } else {
            next.set(key, String(value))
          }
        }

        // a new search or filter goes back to page 1
        if (!('page' in changes)) {
          next.delete('page')
        }

        return next
      })
    },
    [setSearchParams],
  )

  const reload = useCallback(() => setReloads((count) => count + 1), [])

  return {
    rows: result.rows,
    pagination: result.pagination,
    loading,
    error: loading ? null : result.error,
    params,
    setParams,
    reload,
  }
}
