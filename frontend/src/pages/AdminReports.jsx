import { useEffect, useState } from 'react'
import AdminPageLayout from '../components/AdminPageLayout'
import AsyncCatalogSelect from '../components/AsyncCatalogSelect'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

function money(value) {
  return `$${Number(value || 0).toFixed(2)}`
}

function localDate(value) {
  if (!value) return '—'
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

const TABLES = {
  'top-customers': [
    ['Rank', (row, index) => index + 1],
    ['Customer', (row) => [row.first_name, row.last_name].filter(Boolean).join(' ') || '—'],
    ['Username', (row) => `@${row.username}`],
    ['Orders', (row) => row.order_count],
    ['Total spent', (row) => money(row.total_spent)],
  ],
  'top-books': [
    ['Rank', (row, index) => index + 1],
    ['Title', (row) => row.title],
    ['ISBN', (row) => row.isbn],
    ['Copies sold', (row) => row.copies_sold],
  ],
  pending: [
    ['Order', (row) => `#${row.id}`],
    ['Title', (row) => row.title],
    ['ISBN', (row) => row.isbn],
    ['Quantity', (row) => row.quantity],
    ['Unit price', (row) => money(row.unit_price)],
    ['Total', (row) => money(row.line_total)],
    ['Ordered', (row) => localDate(row.order_date)],
  ],
}

function Stats({ items }) {
  return (
    <div className={styles.statGrid}>
      {items.map(([label, value]) => (
        <div className={styles.stat} key={label}>
          <span className={styles.statLabel}>{label}</span>
          <strong className={styles.statValue}>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function ReportResult({ report, data }) {
  if (report === 'sales') {
    return (
      <Stats items={[
        ['Period', `${localDate(data.start)} – ${localDate(data.end)}`],
        ['Books sold', data.books_sold ?? 0],
        ['Total sales', money(data.total_price)],
      ]} />
    )
  }
  if (report === 'order-count') {
    return (
      <Stats items={[
        ['ISBN', data.isbn],
        ['Replenishment orders', data.count],
      ]} />
    )
  }
  const columns = TABLES[report]
  const rows = getResults(data)
  if (rows.length === 0) return <p className={styles.empty}>No report data for this selection.</p>
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead><tr>{columns.map(([label]) => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id ?? index}>
              {columns.map(([label, render]) => <td key={label}>{render(row, index) ?? '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AdminReports() {
  const { token, clearToken } = useAuth()
  const [report, setReport] = useState('sales')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [category, setCategory] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [isbn, setIsbn] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { document.title = 'Bookstore - Reports' }, [])

  async function fetchReport(event) {
    event.preventDefault()
    setError('')
    setData(null)
    if (report === 'sales' && (!start || !end || start > end)) {
      setError('Choose a valid date range; the start date must be on or before the end date.')
      return
    }
    if (report === 'top-books' && !category) {
      setError('Choose a category to view its top-selling books.')
      return
    }
    if (report === 'order-count' && !isbn.trim()) {
      setError('Enter an ISBN to count its replenishment orders.')
      return
    }
    setLoading(true)
    let path
    if (report === 'sales') {
      const params = new URLSearchParams({ start, end })
      path = `/reports/sales?${params}`
    } else if (report === 'top-customers') {
      path = '/reports/top-customers'
    } else if (report === 'top-books') {
      path = `/reports/top-books?${new URLSearchParams({ category })}`
    } else if (report === 'order-count') {
      path = `/book_orders?${new URLSearchParams({ book__isbn: isbn.trim(), page: '1', page_size: '100' })}`
    } else {
      path = `/book_orders?${new URLSearchParams({ status: 'pending', page: '1', page_size: '100' })}`
    }
    try {
      const response = await fetch(`${API_ROOT}${path}`, {
        headers: { Authorization: `Token ${token}` },
      })
      if (response.status === 401) {
        clearToken()
        return
      }
      const result = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(result, 'Could not generate this report.'))
      setData(report === 'order-count' && Number.isInteger(result?.count)
        ? { isbn: isbn.trim(), count: result.count }
        : result)
    } catch (reportError) {
      setError(getRequestError(reportError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminPageLayout title="Reports">
      <section className={styles.panel}>
        <form className={styles.formGrid} onSubmit={fetchReport}>
          <label className={styles.field}>Report
            <select value={report} onChange={(event) => { setReport(event.target.value); setData(null); setError('') }}>
              <option value="sales">Sales in a date range</option>
              <option value="top-customers">Top 5 customers — last 3 months</option>
              <option value="top-books">Top 3 books by category</option>
              <option value="order-count">Replenishment orders for a book</option>
              <option value="pending">Pending publisher orders</option>
            </select>
          </label>
          {report === 'sales' && <>
            <label className={styles.field}>Start date<input type="date" value={start} onChange={(event) => setStart(event.target.value)} required /></label>
            <label className={styles.field}>End date<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} required /></label>
          </>}
          {report === 'top-books' && <label className={styles.field}>Category
            <AsyncCatalogSelect endpoint="categories"
              value={selectedCategory}
              onChange={(option) => {
                setSelectedCategory(option || null)
                setCategory(option?.value || '')
              }}
              placeholder="Search categories" />
          </label>}
          {report === 'order-count' && <label className={styles.field}>Book ISBN<input value={isbn} onChange={(event) => setIsbn(event.target.value)} required /></label>}
          <button className={styles.primaryButton} type="submit" disabled={loading}>{loading ? 'Generating...' : 'Generate report'}</button>
        </form>
        <div className={styles.reportCaption}>
          {report === 'sales' && 'Total copies sold and total sales price for the selected period.'}
          {report === 'top-customers' && 'Customers ranked by purchase amount over the previous three months.'}
          {report === 'top-books' && 'The three highest-selling titles in the selected category.'}
          {report === 'order-count' && 'Number of times the specified ISBN has been replenished.'}
          {report === 'pending' && 'Publisher replenishment orders that are not yet confirmed.'}
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {data !== null && <ReportResult report={report} data={data} />}
      </section>
    </AdminPageLayout>
  )
}
