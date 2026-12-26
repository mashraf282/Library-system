import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

const categories = [
  { id: 1, name: 'Science' },
  { id: 2, name: 'Art' },
  { id: 3, name: 'Religion' },
  { id: 4, name: 'History' },
  { id: 5, name: 'Geography' },
]
const blankBook = {
  isbn: '', title: '', publication_year: '', price: '', category: '',
  publisher: '', authors: [], stock: '', threshold: '',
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
  }
}

export default function AdminBooks() {
  const { token, clearToken } = useAuth()
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('isbn') || '')
  const [books, setBooks] = useState([])
  const [options, setOptions] = useState({ authors: [], publishers: [] })
  const [form, setForm] = useState(blankBook)
  const [selectedIsbn, setSelectedIsbn] = useState('')
  const [selectedBookId, setSelectedBookId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Manage books'
    let cancelled = false
    async function loadOptions() {
      try {
        const responses = await Promise.all([
          fetch(`${API_ROOT}/authors`),
          fetch(`${API_ROOT}/publishers`),
        ])
        const data = await Promise.all(responses.map(readResponse))
        const failed = responses.findIndex((response) => !response.ok)
        if (failed >= 0) throw new Error(getErrorMessage(data[failed], 'Could not load author and publisher options.'))
        if (!cancelled) {
          setOptions({ authors: getResults(data[0]), publishers: getResults(data[1]) })
        }
      } catch (loadError) {
        if (!cancelled) setError(getRequestError(loadError, 'Could not load book form options.'))
      }
    }
    loadOptions()
    return () => { cancelled = true }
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

  async function searchBooks(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const params = new URLSearchParams({ q: search.trim(), page: '1' })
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
  }

  function selectBook(book) {
    setSelectedIsbn(book.isbn)
    setSelectedBookId(book.id)
    setForm(bookValues(book))
    setError('')
    setSuccess('')
  }

  function startNewBook() {
    setSelectedIsbn('')
    setSelectedBookId(null)
    setForm(blankBook)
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
        !Number.isInteger(Number(form.threshold)) || Number(form.threshold) < 0) {
      setError('Year, price, stock, and threshold must be valid non-negative values.')
      return
    }
    if (!form.publisher) {
      setError('Select a publisher.')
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
      setSelectedIsbn(saved.isbn || payload.isbn)
      setSelectedBookId(saved.id || selectedBookId)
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
          <form className={styles.inlineForm} onSubmit={searchBooks}>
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
                    <span>{book.stock ?? '—'} in stock</span>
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
            <label className={styles.field}>Category<select name="category" value={form.category} onChange={changeField} required>
              <option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select></label>
            <label className={styles.field}>Publisher<select name="publisher" value={form.publisher} onChange={changeField} required>
              <option value="">Select publisher</option>{options.publishers.map((publisher) => <option key={publisher.id} value={publisher.id}>{publisher.name}</option>)}
            </select></label>
            <label className={styles.field}>Authors <span>(select one or more)</span>
              <select name="authors" multiple value={form.authors} onChange={changeField} required>
                {options.authors.map((author) => <option key={author.id} value={author.id}>{author.name}</option>)}
              </select>
            </label>
            <label className={styles.field}>Stock<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={changeField} required /></label>
            <label className={styles.field}>Reorder threshold<input name="threshold" type="number" min="0" step="1" value={form.threshold} onChange={changeField} required /></label>
            <div className={styles.formActions}>
              <button className={styles.primaryButton} type="submit" disabled={saving}>
                {saving ? 'Saving...' : selectedIsbn ? 'Save changes' : 'Create book'}
              </button>
              {selectedIsbn && <button className={styles.dangerButton} type="button" onClick={deleteBook}>Remove book</button>}
            </div>
          </form>
          <p className={styles.helpText}>When a stock update crosses below its threshold, the database trigger creates a fixed-quantity publisher order.</p>
        </section>
      </div>
    </AdminPageLayout>
  )
}
