import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AsyncCatalogSelect from '../components/AsyncCatalogSelect'
import NavBar from '../components/NavBar'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import styles from './Catalog.module.css'

function formatPrice(value) {
  const price = Number(value)
  return Number.isFinite(price) ? `$${price.toFixed(2)}` : 'Price unavailable'
}

export default function SearchBooks() {
  const { token } = useAuth()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState({
    authors: searchParams.getAll('authors'),
    category: searchParams.get('category') || '',
    publisher: searchParams.get('publisher') || '',
  })
  const [selectedOptions, setSelectedOptions] = useState({
    authors: [],
    category: null,
    publisher: null,
  })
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

  const filterKey = JSON.stringify(
    ['category', 'authors', 'publisher'].map((field) => searchParams.getAll(field)))

  useEffect(() => {
    let cancelled = false
    const [categoryIds, authorIds, publisherIds] = JSON.parse(filterKey)
    const selectedIds = { category: categoryIds, authors: authorIds, publisher: publisherIds }
    async function loadOptions() {
      setOptionsError('')
      try {
        const fields = [
          ['category', 'categories'],
          ['authors', 'authors'],
          ['publisher', 'publishers'],
        ]
        const loaded = await Promise.all(fields.map(async ([field, endpoint]) => {
          const options = await Promise.all(selectedIds[field].map(async (id) => {
            const response = await fetch(`${API_ROOT}/${endpoint}/${encodeURIComponent(id)}`)
            const data = await readResponse(response)
            if (!response.ok) {
              throw new Error(getErrorMessage(data, `Could not load selected ${field}.`))
            }
            return { value: String(data.id), label: data.name }
          }))
          return [field, field === 'authors' ? options : options[0] || null]
        }))
        if (!cancelled) {
          setSelectedOptions(Object.fromEntries(loaded))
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
  }, [filterKey])

  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setFilters({
      authors: searchParams.getAll('authors'),
      category: searchParams.get('category') || '',
      publisher: searchParams.get('publisher') || '',
    })
    setPage(Number(searchParams.get('page')) || 1)
  }, [searchParams])

  useEffect(() => {
    let cancelled = false
    async function loadBooks() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams(searchParams)
      if (!params.has('page')) params.set('page', '1')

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
  }, [searchParams, token])

  function submitSearch(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    for (const [name, value] of Object.entries(filters)) {
      for (const id of [value].flat()) {
        if (id) params.append(name, id)
      }
    }
    setPage(1)
    params.set('page', '1')
    setSearchParams(params)
  }

  function updateFilter(event) {
    const { name, value } = event
    const field = name
    if (Array.isArray(value)) {
      setFilters((current) => ({ ...current, [field]: value.map((option) => option.value) }))
      setSelectedOptions((current) => ({ ...current, [field]: value }))
      return
    }
    setFilters((current) => ({ ...current, [field]: value?.value || '' }))
    setSelectedOptions((current) => ({ ...current, [field]: value || null }))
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
          <div className={styles.searchRow}>
            <input
              type="search"
              aria-label="Search catalog"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, ISBN, author, category, or publisher"
            />
            <button type="submit" className={styles.primaryButton}>Search</button>
          </div>
          <div className={styles.filterRow}>
            <label className={styles.field}>
              <span>Category</span>
              <AsyncCatalogSelect endpoint="categories" value={selectedOptions.category}
                onChange={(option) => updateFilter({ name: 'category', value: option })}
                isClearable placeholder="All categories" />
            </label>
            <label className={styles.field}>
              <span>Author(s)</span>
              <AsyncCatalogSelect endpoint="authors" value={selectedOptions.authors}
                onChange={(options) => updateFilter({ name: 'authors', value: options || [] })}
                isMulti isClearable placeholder="Any author" />
            </label>
            <label className={styles.field}>
              <span>Publisher</span>
              <AsyncCatalogSelect endpoint="publishers" value={selectedOptions.publisher}
                onChange={(option) => updateFilter({ name: 'publisher', value: option })}
                isClearable placeholder="All publishers" />
            </label>
          </div>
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
                  <span className={styles.category}>{book.category_name || 'Book'}</span>
                  <span className={Number(book.stock) > 0 ? styles.available : styles.unavailable}>
                    {Number(book.stock) > 0 ? `${book.stock} in stock` : 'Out of stock'}
                  </span>
                </div>
                <h2 className={styles.bookTitle}>{book.title}</h2>
                <p className={styles.bookMeta}>
                    {Array.isArray(book.authors_detail)
                      ? book.authors_detail.map((author) => author.name).join(', ')
                    : book.author || 'Author not listed'}
                </p>
                <p className={styles.bookIsbn}>ISBN {book.isbn}</p>
                <div className={styles.cardFooter}>
                  <strong>{formatPrice(book.price)}</strong>
                  <Link className={styles.secondaryButton}
                    to={`/books/${encodeURIComponent(book.id)}?${new URLSearchParams({ from: `${location.pathname}${location.search}` })}`}>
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
              onClick={() => {
                const nextPage = Math.max(1, page - 1)
                const params = new URLSearchParams(searchParams)
                params.set('page', String(nextPage))
                setPage(nextPage)
                setSearchParams(params)
              }}>Previous</button>
            <span>Page {page}</span>
            <button type="button" className={styles.secondaryButton} disabled={!hasNext}
              onClick={() => {
                const nextPage = page + 1
                const params = new URLSearchParams(searchParams)
                params.set('page', String(nextPage))
                setPage(nextPage)
                setSearchParams(params)
              }}>Next</button>
          </nav>
        )}
      </main>
    </div>
  )
}
