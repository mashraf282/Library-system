import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AsyncCatalogSelect from '../components/AsyncCatalogSelect'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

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
  const [books, setBooks] = useState([])
  const [selectedOptions, setSelectedOptions] = useState({
    category: null,
    publisher: null,
    authors: [],
  })
  const [form, setForm] = useState(blankBook)
  const [selectedIsbn, setSelectedIsbn] = useState('')
  const [selectedBookId, setSelectedBookId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Manage books'
  }, [])

  function changeField(event) {
    const { name, value, selectedOptions } = event.target
    setForm((current) => ({
      ...current,
      [name]: event.target.multiple
        ? Array.from(selectedOptions, (option) => option.value)
        : value,
    }))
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

  const searchBooks = useCallback(async (event, searchTerm) => {
    event?.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const params = new URLSearchParams({ q: searchTerm.trim(), page: '1', page_size: '100' })
      const response = await fetch(`${API_ROOT}/books?${params}`, {
        headers: { Authorization: `Token ${token}` },
      })
      if (response.status === 401) {
        clearToken()
        return
      }
      const data = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data, 'Could not find books.'))
      const results = getResults(data)
      setBooks(results)
      if (results.length === 1) selectBook(results[0])
    } catch (searchError) {
      setError(getRequestError(searchError))
    } finally {
      setLoading(false)
    }
  }, [token, clearToken, selectBook])

  useEffect(() => {
    const requestedIsbn = searchParams.get('isbn')
    if (requestedIsbn) searchBooks(null, requestedIsbn)
  }, [searchParams, searchBooks])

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
        Number(form.publication_year) < 0 ||
        !Number.isFinite(Number(form.price)) || Number(form.price) < 0 ||
        !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0 ||
        !Number.isInteger(Number(form.threshold)) || Number(form.threshold) < 0 ||
        !Number.isInteger(Number(form.restock_amount)) || Number(form.restock_amount) < 1) {
      setError('Year, price, stock, and threshold must be valid non-negative values; restock amount must be a positive whole number.')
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
      setBooks((current) => {
        const index = current.findIndex((book) => book.id === saved.id)
        if (index < 0) return [saved, ...current]
        return current.map((book) => book.id === saved.id ? saved : book)
      })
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
      setBooks((current) => current.map((book) =>
        book.id === selectedBookId ? { ...book, is_active: false } : book))
      startNewBook()
      setSuccess('Book removed from the catalog.')
    } catch (deleteError) {
      setError(getRequestError(deleteError))
    }
  }

  return (
    <AdminPageLayout title="Manage books">
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Find a book to update</h2>
          <form className={styles.inlineForm} onSubmit={(event) => searchBooks(event, search)}>
            <input aria-label="Search book by ISBN or title" value={search}
              onChange={(event) => setSearch(event.target.value)} placeholder="ISBN or title" />
            <button className={styles.primaryButton} type="submit" disabled={loading || !search.trim()}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>
          {books.length > 0 && (
            <ul className={styles.resultList}>
              {books.map((book) => (
                <li key={book.isbn}>
                  <button type="button" className={styles.resultButton}
                    onClick={() => selectBook(book)}>
                    <span><strong>{book.title}</strong><small>ISBN {book.isbn}</small></span>
                    <span>{book.is_active === false ? 'Inactive' : 'Active'} · {book.stock ?? '—'} in stock</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={styles.secondaryButton} onClick={startNewBook}>
            Add a new book
          </button>
        </section>

        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>{selectedIsbn ? `Update ${selectedIsbn}` : 'New book'}</h2>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {success && <p className={styles.success} role="status">{success}</p>}
          <form className={styles.formGrid} onSubmit={saveBook}>
            <label className={styles.field}>ISBN<input name="isbn" value={form.isbn} onChange={changeField} disabled={Boolean(selectedIsbn)} required /></label>
            <label className={styles.field}>Title<input name="title" value={form.title} onChange={changeField} required /></label>
            <label className={styles.field}>Publication year<input name="publication_year" type="number" min="0" value={form.publication_year} onChange={changeField} required /></label>
            <label className={styles.field}>Price<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={changeField} required /></label>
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
            <label className={styles.field}>Authors <span>(select one or more)</span>
              <AsyncCatalogSelect endpoint="authors" value={selectedOptions.authors}
                onChange={(authors) => {
                  const selected = authors || []
                  setSelectedOptions((current) => ({ ...current, authors: selected }))
                  setForm((current) => ({ ...current, authors: selected.map((author) => author.value) }))
                }}
                isMulti placeholder="Search and select authors" />
            </label>
            <label className={styles.field}>Stock<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={changeField} required /></label>
            <label className={styles.field}>Reorder threshold<input name="threshold" type="number" min="0" step="1" value={form.threshold} onChange={changeField} required /></label>
            <label className={styles.field}>Restock amount<input name="restock_amount" type="number" min="1" step="1" value={form.restock_amount} onChange={changeField} required /></label>
            {selectedIsbn && <label className={styles.field}>
              <span><input name="is_active" type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} /> Active in catalog</span>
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
