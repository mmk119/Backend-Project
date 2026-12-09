// Inventory: medicines, equipment and supplies, read only
import { inventoryApi, type InventoryItem } from '../../api/inventory'
import { Band } from '../../components/Band'
import { DataTable, type Column } from '../../components/DataTable'
import { FilterBar } from '../../components/FilterBar'
import { formatDate, todayIso } from '../../components/format'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { SearchInput } from '../../components/SearchInput'
import { SelectFilter } from '../../components/SelectFilter'
import { Sheet } from '../../components/Sheet'
import { useListPage } from '../../components/useListPage'
import { EXPIRY_WARNING_DAYS, LOW_STOCK, expiryWarning, stockWarning } from './stockStatus'
import styles from './InventoryPage.module.css'

function columns(today: string): Column<InventoryItem>[] {
  return [
    { key: 'name', header: 'Item', render: (item) => <span className={styles.name}>{item.itemName}</span> },
    { key: 'category', header: 'Category', render: (item) => item.category },
    {
      key: 'quantity',
      header: 'Quantity',
      render: (item) => {
        const warning = stockWarning(item.quantity)
        return (
          <span className={styles.cell}>
            <span className={styles.number}>{item.quantity}</span>
            {warning && <Band tone={warning.tone}>{warning.label}</Band>}
          </span>
        )
      },
    },
    {
      key: 'expiry',
      header: 'Expiry date',
      render: (item) => {
        if (!item.expiryDate) return <span className={styles.muted}>No expiry</span>
        const warning = expiryWarning(item.expiryDate, today)
        return (
          <span className={styles.cell}>
            {formatDate(item.expiryDate)}
            {warning && <Band tone={warning.tone}>{warning.label}</Band>}
          </span>
        )
      },
    },
  ]
}

export default function InventoryPage() {
  const list = useListPage(inventoryApi.list)
  const filtered = Boolean(list.params.search || list.params.category)

  return (
    <>
      <PageHeader
        title="Inventory"
        description={`Low stock is under ${LOW_STOCK}. Items that expire within ${EXPIRY_WARNING_DAYS} days are marked.`}
      />

      <Sheet>
        <FilterBar>
          <SearchInput
            label="Search by name"
            value={list.params.search ?? ''}
            onChange={(search) => list.setParams({ search })}
          />
          <SelectFilter
            label="Category"
            value={list.params.category ?? ''}
            options={[
              { value: 'Medicine', label: 'Medicine' },
              { value: 'Equipment', label: 'Equipment' },
              { value: 'Supply', label: 'Supply' },
            ]}
            onChange={(category) => list.setParams({ category })}
          />
          <SelectFilter
            label="Sort by"
            allLabel="Item number"
            value={list.params.sort ?? ''}
            options={[
              { value: 'itemName', label: 'Name' },
              { value: 'quantity', label: 'Quantity, lowest first' },
              { value: 'expiryDate', label: 'Expiry date, soonest first' },
            ]}
            onChange={(sort) => list.setParams({ sort })}
          />
        </FilterBar>

        <DataTable
          caption="Inventory"
          columns={columns(todayIso())}
          rows={list.rows}
          rowKey={(item) => item.itemId}
          loading={list.loading}
          error={list.error}
          empty={filtered ? 'No items match these filters.' : 'The inventory is empty.'}
        />

        <Pagination pagination={list.pagination} onPage={(page) => list.setParams({ page })} noun="item" />
      </Sheet>
    </>
  )
}
