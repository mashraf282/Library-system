import { useEffect, useState } from 'react'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

const emptyPublisher = { name: '', address: '', phone_num: '' }

function ContributorList({ endpoint, label, pageSize, reloadKey, renderItem }) {
  const { token } = useAuth()
  const [items, setItems] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
      if (query) params.set('q', query)
      try {
        const response = await fetch(`${API_ROOT}/${endpoint}?${params}`, {
          headers: token ? { Authorization: `Token ${token}` } : {},
        })
        const data = await readResponse(response)
        if (!response.ok) throw new Error(getErrorMessage(data, `Could not load ${label}.`))
        if (!cancelled) {
          setItems(getResults(data))
          setHasNext(Boolean(data?.next))
          setHasPrevious(Boolean(data?.previous))
        }
      } catch (loadError) {
        if (!cancelled) {
          setItems([])
          setError(getRequestError(loadError))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [endpoint, label, pageSize, token, query, page, reloadKey])

  function submitSearch(event) {
    event.preventDefault()
    setPage(1)
    setQuery(searchInput.trim())
  }

  return (
    <>
      <h3 className={styles.listTitle}>{label[0].toUpperCase() + label.slice(1)} in the catalog</h3>
      <form className={styles.inlineForm} onSubmit={submitSearch}>
        <input aria-label={`Search ${label}`} value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)} placeholder={`Search ${label}`} />
        <button className={styles.secondaryButton} type="submit">Search</button>
      </form>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p className={styles.muted}>Loading {label}...</p> : (
        <ul className={styles.list}>
          {items.map((item) => <li key={item.id}>{renderItem(item)}</li>)}
          {items.length === 0 && !error && (
            <li className={styles.muted}>{query ? `No ${label} match "${query}".` : `No ${label} yet.`}</li>
          )}
        </ul>
      )}
      {!loading && (hasPrevious || hasNext) && (
        <nav className={styles.pagination} aria-label={`${label} pages`}>
          <button className={styles.secondaryButton} type="button" disabled={!hasPrevious}
            onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
          <span>Page {page}</span>
          <button className={styles.secondaryButton} type="button" disabled={!hasNext}
            onClick={() => setPage((current) => current + 1)}>Next</button>
        </nav>
      )}
    </>
  )
}

export default function ManageContributors() {
  const { token, clearToken } = useAuth()
  const [authorName, setAuthorName] = useState('')
  const [publisher, setPublisher] = useState(emptyPublisher)
  const [reloadKeys, setReloadKeys] = useState({ author: 0, publisher: 0 })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Authors and publishers'
  }, [])

  async function submitContributor(event, type) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const isAuthor = type === 'author'
    const payload = isAuthor
      ? { name: authorName.trim() }
      : {
          name: publisher.name.trim(),
          shipping_address: publisher.address.trim(),
          phone: publisher.phone_num.trim(),
        }
    try {
      const response = await fetch(`${API_ROOT}/${isAuthor ? 'authors' : 'publishers'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(payload),
      })
      if (response.status === 401) {
        clearToken()
        return
      }
      const data = await readResponse(response)
      if (!response.ok) throw new Error(getErrorMessage(data, `Could not add ${type}.`))
      setSuccess(`${isAuthor ? 'Author' : 'Publisher'} added.`)
      if (isAuthor) setAuthorName('')
      else setPublisher(emptyPublisher)
      setReloadKeys((current) => ({ ...current, [type]: current[type] + 1 }))
    } catch (saveError) {
      setError(getRequestError(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminPageLayout title="Authors & publishers">
      {error && <p className={styles.error} role="alert">{error}</p>}
      {success && <p className={styles.success} role="status">{success}</p>}
      <div className={`${styles.columns} ${styles.equalColumns}`}>
        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Add an author</h2>
          <form className={styles.formGrid} onSubmit={(event) => submitContributor(event, 'author')}>
            <label className={styles.field}>Author name
              <input value={authorName} onChange={(event) => setAuthorName(event.target.value)} required />
            </label>
            <button className={styles.primaryButton} type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Add author'}
            </button>
          </form>
          <ContributorList endpoint="authors" label="authors" pageSize={20} reloadKey={reloadKeys.author}
            renderItem={(author) => <strong>{author.name}</strong>} />
        </section>

        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Add a publisher</h2>
          <form className={styles.formGrid} onSubmit={(event) => submitContributor(event, 'publisher')}>
            <label className={styles.field}>Publisher name<input value={publisher.name} onChange={(event) => setPublisher({ ...publisher, name: event.target.value })} required /></label>
            <label className={styles.field}>Phone number<input type="tel" value={publisher.phone_num} onChange={(event) => setPublisher({ ...publisher, phone_num: event.target.value })} required /></label>
            <label className={styles.field}>Address<textarea rows="2" value={publisher.address} onChange={(event) => setPublisher({ ...publisher, address: event.target.value })} required /></label>
            <button className={styles.primaryButton} type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Add publisher'}
            </button>
          </form>
          <ContributorList endpoint="publishers" label="publishers" pageSize={10} reloadKey={reloadKeys.publisher}
            renderItem={(item) => (
              <>
                <strong>{item.name}</strong>
                <span>{item.shipping_address || 'Address not listed'}</span>
                <span>{item.phone || 'Phone not listed'}</span>
              </>
            )} />
        </section>
      </div>
      <p className={styles.helpText}>After adding contributors, select the publisher and one or more authors when creating or updating a book.</p>
    </AdminPageLayout>
  )
}
