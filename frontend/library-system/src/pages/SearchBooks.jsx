import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import NavBar from '../components/NavBar'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import styles from './Catalog.module.css'

const emptyOptions = { categories: [], authors: [], publishers: [] }

function optionLabel(option) {
  return option.name || option.title || String(option.id ?? '')
}

function formatPrice(value) {
  const price = Number(value)
  return Number.isFinite(price) ? `$${price.toFixed(2)}` : 'Price unavailable'
}

export default function SearchBooks() {
  const { token } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState({
    authors: searchParams.get('authors') || '',
    category: searchParams.get('category') || '',
    publisher: searchParams.get('publisher') || '',
  })
  const [options, setOptions] = useState(emptyOptions)
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [optionsError, setOptionsError] = useState('')
  const [error, setError] = useState('')
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)

  useEffect(() => {
    document.title = 'Bookstore - Search books'
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadOptions() {
      try {
        const endpoints = ['categories', 'authors', 'publishers']
        const responses = await Promise.all(
          endpoints.map((endpoint) => fetch(`${API_ROOT}/${endpoint}`))
        )
        const data = await Promise.all(responses.map(readResponse))
        const failed = responses.findIndex((response) => !response.ok)
        if (failed >= 0) {
          throw new Error(
            getErrorMessage(data[failed], `Could not load ${endpoints[failed]}.`)
          )
        }
        if (!cancelled) {
          setOptions({
            categories: getResults(data[0]),
            authors: getResults(data[1]),
            publishers: getResults(data[2]),
          })
        }
      } catch (loadError) {
        if (!cancelled) {
          setOptionsError(getRequestError(loadError, 'Could not load search filters.'))
        }
      }
    }
    loadOptions()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadBooks() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page) })
      if (initialQuery.trim()) params.set('q', initialQuery.trim())
      for (const [name, value] of Object.entries(filters)) {
        if (value) params.set(name, value)
      }

      try {
        const headers = token ? { Authorization: `Token ${token}` } : {}
        const response = await fetch(`${API_ROOT}/books?${params.toString()}`, { headers })
        const data = await readResponse(response)
        if (!response.ok) {
          throw new Error(getErrorMessage(data, 'Could not load books.'))
        }
        if (!cancelled) {
          setBooks(getResults(data))
          setHasNext(Boolean(data?.next))
          setHasPrevious(Boolean(data?.previous))
        }
      } catch (loadError) {
        if (!cancelled) {
          setBooks([])
          setError(getRequestError(loadError))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadBooks()
    return () => {
      cancelled = true
    }
  }, [initialQuery, filters, page, token])

  function submitSearch(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    for (const [name, value] of Object.entries(filters)) {
      if (value) params.set(name, value)
    }
    setPage(1)
    params.set('page', '1')
    setSearchParams(params)
  }

  function updateFilter(event) {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
    setPage(1)
  }

  const resultCount =
    typeof searchParams.get('q') === 'string' ? searchParams.get('q') : ''

  return (
    <div className={styles.page}>
      <NavBar />
      <main className={styles.container}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Explore the catalog</p>
            <h1 className={styles.title}>Find your next book</h1>
          </div>
          {resultCount && <span className={styles.query}>Results for “{resultCount}”</span>}
        </header>

        <form className={styles.searchPanel} onSubmit={submitSearch}>
          <label className={styles.field}>
            <span>Title or ISBN</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title or ISBN"
            />
          </label>
          <label className={styles.field}>
            <span>Category</span>
            <select name="category" value={filters.category} onChange={updateFilter}>
              <option value="">All categories</option>
              {options.categories.map((item) => (
                <option key={item.id ?? item.name} value={item.id ?? item.name}>
                  {optionLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Author</span>
            <select name="authors" value={filters.authors} onChange={updateFilter}>
              <option value="">All authors</option>
              {options.authors.map((item) => (
                <option key={item.id ?? item.name} value={item.id ?? item.name}>
                  {optionLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Publisher</span>
            <select name="publisher" value={filters.publisher} onChange={updateFilter}>
              <option value="">All publishers</option>
              {options.publishers.map((item) => (
                <option key={item.id ?? item.name} value={item.id ?? item.name}>
                  {optionLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={styles.primaryButton}>Search catalog</button>
        </form>

        {optionsError && !error && <p className={styles.notice}>{optionsError}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {loading && <p className={styles.status} role="status">Loading books...</p>}
        {!loading && !error && books.length === 0 && (
          <div className={styles.empty}>
            <h2>No books found</h2>
            <p>Try a different title, ISBN, author, publisher, or category.</p>
          </div>
        )}
        {!loading && !error && books.length > 0 && (
          <section className={styles.bookGrid} aria-label="Book search results">
            {books.map((book) => (
              <article className={styles.bookCard} key={book.isbn}>
                <div className={styles.bookTopline}>
                  <span className={styles.category}>{book.category || 'Book'}</span>
                  <span className={Number(book.stock) > 0 ? styles.available : styles.unavailable}>
                    {Number(book.stock) > 0 ? `${book.stock} in stock` : 'Out of stock'}
                  </span>
                </div>
                <h2 className={styles.bookTitle}>{book.title}</h2>
                <p className={styles.bookMeta}>
                  {Array.isArray(book.authors)
                    ? book.authors.map((author) => typeof author === 'string' ? author : author.name).join(', ')
                    : book.author || 'Author not listed'}
                </p>
                <p className={styles.bookIsbn}>ISBN {book.isbn}</p>
                <div className={styles.cardFooter}>
                  <strong>{formatPrice(book.price)}</strong>
                  <Link className={styles.secondaryButton} to={`/books/${encodeURIComponent(book.id)}`}>
                    View details
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}
        {!loading && (hasPrevious || hasNext) && (
          <nav className={styles.pagination} aria-label="Search result pages">
            <button type="button" className={styles.secondaryButton} disabled={!hasPrevious}
              onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span>Page {page}</span>
            <button type="button" className={styles.secondaryButton} disabled={!hasNext}
              onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </main>
    </div>
  )
}
