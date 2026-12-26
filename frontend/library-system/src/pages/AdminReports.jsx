import { useEffect, useState } from 'react'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

function reportRows(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  if (Array.isArray(data?.items)) return data.items
  return data && typeof data === 'object' ? [data] : []
}

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function ReportResult({ data }) {
  const rows = reportRows(data)
  if (rows.length === 0) return <p className={styles.empty}>No report data for this selection.</p>
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))))
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll('_', ' ')}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id ?? row.isbn ?? row.user_id ?? index}>
              {columns.map((column) => <td key={column}>{displayValue(row[column])}</td>)}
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
  const [isbn, setIsbn] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [categories, setCategories] = useState([])

  useEffect(() => { document.title = 'Bookstore - Reports' }, [])

  useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      try {
        const response = await fetch(`${API_ROOT}/categories`)
        const result = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(result, 'Could not load categories.'))
        if (!cancelled) setCategories(getResults(result))
      } catch (loadError) {
        if (!cancelled) setError(getRequestError(loadError, 'Could not load categories.'))
      }
    }
    loadCategories()
    return () => { cancelled = true }
  }, [])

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
      path = `/book_orders?${new URLSearchParams({ book__isbn: isbn.trim(), page: '1' })}`
    } else {
      path = `/book_orders?${new URLSearchParams({ status: 'pending', page: '1' })}`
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
      setData(result)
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
          {report === 'top-books' && <label className={styles.field}>Category<select value={category} onChange={(event) => setCategory(event.target.value)} required>
            <option value="">Select category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>}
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
        {data !== null && <ReportResult data={data} />}
      </section>
    </AdminPageLayout>
  )
}
