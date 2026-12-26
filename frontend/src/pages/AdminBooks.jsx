import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AsyncCatalogSelect from '../components/AsyncCatalogSelect'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

const PAGE_SIZE = 8
const CURRENT_YEAR = new Date().getFullYear()

const blankBook = {
  isbn: '', title: '', publication_year: '', price: '', category: '',
  publisher: '', authors: [], stock: '', threshold: '', restock_amount: '', is_active: true,
}

function bookValues(book) {
  const authors = Array.isArray(book.authors) ? book.authors : []
  return {
    isbn: book.isbn ?? '',
    title: book.title ?? '',
    publication_year: book.publication_year ?? '',
    price: book.price ?? '',
    category: String(book.category?.id ?? book.category ?? ''),
    publisher: String(book.publisher?.id ?? book.publisher ?? ''),
    authors: authors.map((author) => String(typeof author === 'object' ? author.id : author)),
    stock: book.stock ?? '',
    threshold: book.restock_threshold ?? book.threshold ?? '',
    restock_amount: book.restock_amount ?? '',
    is_active: book.is_active ?? true,
  }
}

export default function AdminBooks() {
  const { token, clearToken } = useAuth()
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('isbn') || '')
  const [query, setQuery] = useState(searchParams.get('isbn') || '')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const pendingIsbn = useRef(searchParams.get('isbn'))
  const [books, setBooks] = useState([])
  const [listError, setListError] = useState('')
  const [selectedOptions, setSelectedOptions] = useState({
    category: null,
    publisher: null,
    authors: [],
  })
  const [form, setForm] = useState(blankBook)
  const [selectedIsbn, setSelectedIsbn] = useState('')
  const [selectedBookId, setSelectedBookId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Manage books'
  }, [])

  function changeField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const selectBook = useCallback((book) => {
    setSelectedIsbn(book.isbn)
    setSelectedBookId(book.id)
    setForm(bookValues(book))
    setSelectedOptions({
      category: book.category ? {
        value: String(book.category),
        label: book.category_name || String(book.category),
      } : null,
      publisher: book.publisher ? {
        value: String(book.publisher),
        label: book.publisher_name || String(book.publisher),
      } : null,
      authors: (book.authors_detail || []).map((author) => ({
        value: String(author.id),
        label: author.name,
      })),
    })
    setError('')
    setSuccess('')
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadBooks() {
      setLoading(true)
      setListError('')
      const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) })
      if (query) params.set('q', query)
      if (statusFilter !== 'all') params.set('is_active', statusFilter === 'active' ? 'true' : 'false')
      try {
        const response = await fetch(`${API_ROOT}/books?${params}`, {
          headers: { Authorization: `Token ${token}` },
        })
        if (response.status === 401) {
          clearToken()
          return
        }
        const data = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(data, 'Could not load books.'))
        if (cancelled) return
        const results = getResults(data)
        setBooks(results)
        setHasNext(Boolean(data?.next))
        setHasPrevious(Boolean(data?.previous))
        if (pendingIsbn.current) {
          const match = results.find((book) => book.isbn === pendingIsbn.current)
          pendingIsbn.current = null
          if (match) selectBook(match)
        }
      } catch (loadError) {
        if (!cancelled) {
          setBooks([])
          setListError(getRequestError(loadError))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadBooks()
    return () => { cancelled = true }
  }, [token, clearToken, selectBook, query, statusFilter, page, reloadKey])

  function submitSearch(event) {
    event.preventDefault()
    setPage(1)
    setQuery(search.trim())
  }

  function startNewBook() {
    setSelectedIsbn('')
    setSelectedBookId(null)
    setForm(blankBook)
    setSelectedOptions({ category: null, publisher: null, authors: [] })
    setError('')
    setSuccess('')
  }

  async function saveBook(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (form.authors.length === 0) {
      setError('Select at least one author.')
      return
    }
    if (!Number.isInteger(Number(form.publication_year)) ||
        Number(form.publication_year) < 1900 || Number(form.publication_year) > CURRENT_YEAR) {
      setError(`Publication year must be between 1900 and ${CURRENT_YEAR}.`)
      return
    }
    if (
        !Number.isFinite(Number(form.price)) || Number(form.price) < 0 ||
        !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0 ||
        !Number.isInteger(Number(form.threshold)) || Number(form.threshold) < 0 ||
        !Number.isInteger(Number(form.restock_amount)) || Number(form.restock_amount) < 1) {
      setError('Price, stock, and threshold must be valid non-negative values; restock amount must be a positive whole number.')
      return
    }
    if (!form.publisher || !form.category) {
      setError('Select a category and publisher.')
      return
    }
    setSaving(true)
    const payload = {
      isbn: form.isbn.trim(),
      title: form.title.trim(),
      publication_year: Number(form.publication_year),
      price: Number(form.price),
      category: Number(form.category),
      publisher: Number(form.publisher),
      authors: form.authors.map(Number),
      stock: Number(form.stock),
      restock_threshold: Number(form.threshold),
      restock_amount: Number(form.restock_amount),
      is_active: Boolean(form.is_active),
    }
    try {
      const response = await fetch(
        `${API_ROOT}/books${selectedBookId ? `/${encodeURIComponent(selectedBookId)}` : ''}`,
        {
          method: selectedIsbn ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Token ${token}`,
          },
          body: JSON.stringify(payload),
        }
      )
      if (response.status === 401) {
        clearToken()
        return
      }
      const data = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data, 'Could not save this book.'))
      const saved = data && typeof data === 'object' ? data : payload
      setForm(bookValues({ ...payload, ...saved }))
      setSelectedOptions((current) => ({
        category: saved.category_name ? { value: String(saved.category), label: saved.category_name } : current.category,
        publisher: saved.publisher_name ? { value: String(saved.publisher), label: saved.publisher_name } : current.publisher,
        authors: saved.authors_detail
          ? saved.authors_detail.map((author) => ({ value: String(author.id), label: author.name }))
          : current.authors,
      }))
      setSelectedIsbn(saved.isbn || payload.isbn)
      setSelectedBookId(saved.id || selectedBookId)
      setReloadKey((current) => current + 1)
      setSuccess(selectedIsbn
        ? 'Book updated. Stock changes may create a pending publisher order automatically.'
        : 'Book added to the catalog.')
    } catch (saveError) {
      setError(getRequestError(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteBook() {
    if (!selectedBookId || !window.confirm(`Remove "${form.title}" from the catalog?`)) return
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`${API_ROOT}/books/${encodeURIComponent(selectedBookId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` },
      })
      if (response.status === 401) {
        clearToken()
        return
      }
      const data = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data, 'Could not remove this book.'))
      startNewBook()
      setReloadKey((current) => current + 1)
      setSuccess('Book removed from the catalog.')
    } catch (deleteError) {
      setError(getRequestError(deleteError))
    }
  }

  return (
    <AdminPageLayout title="Manage books">
      <div className={`${styles.columns} ${styles.booksColumns} ${styles.equalColumns}`}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.sectionTitle}>Books</h2>
            <button type="button" className={styles.secondaryButton} onClick={startNewBook}>
              Add a new book
            </button>
          </div>
          <div className={styles.listFilters}>
            <form className={styles.inlineForm} onSubmit={submitSearch}>
              <input aria-label="Search books" value={search}
                onChange={(event) => setSearch(event.target.value)} placeholder="ISBN, title, or author" />
              <button className={styles.primaryButton} type="submit">Search</button>
            </form>
            <select aria-label="Filter by status" value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="all">All books</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
          </div>
          {listError && <p className={styles.error} role="alert">{listError}</p>}
          {loading ? <p className={styles.muted} role="status">Loading books...</p> : (
            <ul className={styles.resultList}>
              {books.map((book) => {
                const lowStock = Number(book.stock) < Number(book.restock_threshold)
                const inactive = book.is_active === false
                return (
                  <li key={book.id}>
                    <button type="button"
                      className={`${styles.resultButton} ${book.id === selectedBookId ? styles.selectedResult : ''} ${inactive ? styles.inactiveResult : ''}`}
                      onClick={() => selectBook(book)}>
                      <span>
                        <strong className={styles.resultTitle}>
                          <span className={styles.titleText} title={book.title}>{book.title}</span>
                          {inactive && <span className={styles.inactiveBadge}>Inactive</span>}
                        </strong>
                        <small>
                          <span>ISBN {book.isbn}</span>
                          <span className={lowStock ? styles.lowStock : ''}>{book.stock ?? '—'} in stock</span>
                        </small>
                      </span>
                    </button>
                  </li>
                )
              })}
              {books.length === 0 && !listError && <li className={styles.muted}>No books match these filters.</li>}
            </ul>
          )}
          <div className={styles.listFooter}>
          {!loading && (hasPrevious || hasNext) && (
            <nav className={styles.pagination} aria-label="Book pages">
              <button className={styles.secondaryButton} type="button" disabled={!hasPrevious}
                onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span>Page {page}</span>
              <button className={styles.secondaryButton} type="button" disabled={!hasNext}
                onClick={() => setPage((current) => current + 1)}>Next</button>
            </nav>
          )}
            <p className={`${styles.helpText} ${styles.legend}`}>
              Red stock is below its reorder threshold.
            </p>
          </div>
        </section>

        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>{selectedIsbn ? `Update ${selectedIsbn}` : 'New book'}</h2>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {success && <p className={styles.success} role="status">{success}</p>}
          <form className={styles.formGrid} onSubmit={saveBook}>
            <h3 className={styles.formSection}>Details</h3>
            <label className={styles.field}>ISBN<input name="isbn" value={form.isbn} onChange={changeField} disabled={Boolean(selectedIsbn)} required /></label>
            <label className={styles.field}>Title<input name="title" value={form.title} onChange={changeField} required /></label>
            <label className={styles.field}>Publication year<input name="publication_year" type="number" min="1900" max={CURRENT_YEAR} value={form.publication_year} onChange={changeField} required /></label>
            <label className={styles.field}>Price<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={changeField} required /></label>

            <h3 className={styles.formSection}>Catalog</h3>
            <label className={styles.field}>Category
              <AsyncCatalogSelect endpoint="categories" value={selectedOptions.category}
                onChange={(option) => {
                  setSelectedOptions((current) => ({ ...current, category: option }))
                  setForm((current) => ({ ...current, category: option?.value || '' }))
                }}
                isClearable placeholder="Search categories" />
            </label>
            <label className={styles.field}>Publisher
              <AsyncCatalogSelect endpoint="publishers" value={selectedOptions.publisher}
                onChange={(option) => {
                  setSelectedOptions((current) => ({ ...current, publisher: option }))
                  setForm((current) => ({ ...current, publisher: option?.value || '' }))
                }}
                isClearable placeholder="Search publishers" />
            </label>
            <label className={`${styles.field} ${styles.fullWidth}`}>Authors <span>(select one or more)</span>
              <AsyncCatalogSelect endpoint="authors" value={selectedOptions.authors}
                onChange={(authors) => {
                  const selected = authors || []
                  setSelectedOptions((current) => ({ ...current, authors: selected }))
                  setForm((current) => ({ ...current, authors: selected.map((author) => author.value) }))
                }}
                isMulti placeholder="Search and select authors" />
            </label>

            <h3 className={styles.formSection}>Inventory</h3>
            <label className={styles.field}>Stock<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={changeField} required /></label>
            <label className={styles.field}>Reorder threshold<input name="threshold" type="number" min="0" step="1" value={form.threshold} onChange={changeField} required /></label>
            <label className={styles.field}>Restock amount<input name="restock_amount" type="number" min="1" step="1" value={form.restock_amount} onChange={changeField} required /></label>
            {selectedIsbn && <label className={styles.field}>Active in catalog
              <span className={styles.checkboxRow}>
                <input name="is_active" type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} />
              </span>
            </label>}
            <div className={styles.formActions}>
              <button className={styles.primaryButton} type="submit" disabled={saving}>
                {saving ? 'Saving...' : selectedIsbn ? 'Save changes' : 'Create book'}
              </button>
              {selectedIsbn && form.is_active && <button className={styles.dangerButton} type="button" onClick={deleteBook}>Remove book</button>}
            </div>
          </form>
          <p className={styles.helpText}>When a stock update crosses below its threshold, the database trigger creates a fixed-quantity publisher order.</p>
        </section>
      </div>
    </AdminPageLayout>
  )
}
