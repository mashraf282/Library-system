import { useEffect, useState } from 'react'
import AdminPageLayout from '../components/AdminPageLayout'
import { API_ROOT, getErrorMessage, getRequestError, getResults, readResponse } from '../api'
import { useAuth } from '../AuthContext'
import styles from './Admin.module.css'

const emptyPublisher = { name: '', address: '', phone_num: '' }

async function fetchContributors(token) {
  const headers = token ? { Authorization: `Token ${token}` } : {}
  const responses = await Promise.all([
    fetch(`${API_ROOT}/authors`, { headers }),
    fetch(`${API_ROOT}/publishers`, { headers }),
  ])
  const data = await Promise.all(responses.map(readResponse))
  const failed = responses.findIndex((response) => !response.ok)
  if (failed >= 0) {
    throw new Error(getErrorMessage(data[failed], 'Could not load catalog contributors.'))
  }
  return {
    authors: getResults(data[0]),
    publishers: getResults(data[1]),
  }
}

export default function ManageContributors() {
  const { token, clearToken } = useAuth()
  const [authors, setAuthors] = useState([])
  const [publishers, setPublishers] = useState([])
  const [authorName, setAuthorName] = useState('')
  const [publisher, setPublisher] = useState(emptyPublisher)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Bookstore - Authors and publishers'
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchContributors(token)
      .then((contributors) => {
        if (!cancelled) {
          setAuthors(contributors.authors)
          setPublishers(contributors.publishers)
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(getRequestError(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [token])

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
      setLoading(true)
      const contributors = await fetchContributors(token)
      setAuthors(contributors.authors)
      setPublishers(contributors.publishers)
    } catch (saveError) {
      setError(getRequestError(saveError))
    } finally {
      setSaving(false)
      setLoading(false)
    }
  }

  return (
    <AdminPageLayout title="Authors & publishers">
      {error && <p className={styles.error} role="alert">{error}</p>}
      {success && <p className={styles.success} role="status">{success}</p>}
      <div className={styles.columns}>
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
          <h3 className={styles.listTitle}>Authors in the catalog</h3>
          {loading ? <p className={styles.muted}>Loading authors...</p> : (
            <ul className={styles.chipList}>
              {authors.map((author) => <li key={author.id ?? author.name}>{author.name}</li>)}
              {authors.length === 0 && <li>No authors yet.</li>}
            </ul>
          )}
        </section>

        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Add a publisher</h2>
          <form className={styles.formGrid} onSubmit={(event) => submitContributor(event, 'publisher')}>
            <label className={styles.field}>Publisher name<input value={publisher.name} onChange={(event) => setPublisher({ ...publisher, name: event.target.value })} required /></label>
            <label className={styles.field}>Address<textarea rows="2" value={publisher.address} onChange={(event) => setPublisher({ ...publisher, address: event.target.value })} required /></label>
            <label className={styles.field}>Phone number<input type="tel" value={publisher.phone_num} onChange={(event) => setPublisher({ ...publisher, phone_num: event.target.value })} required /></label>
            <button className={styles.primaryButton} type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Add publisher'}
            </button>
          </form>
          <h3 className={styles.listTitle}>Publishers in the catalog</h3>
          {loading ? <p className={styles.muted}>Loading publishers...</p> : (
            <ul className={styles.list}>
              {publishers.map((item) => (
                <li key={item.id ?? item.name}>
                  <strong>{item.name}</strong>
                  <span>{item.shipping_address || item.address || 'Address not listed'}</span>
                  <span>{item.phone_num || item.phone || 'Phone not listed'}</span>
                </li>
              ))}
              {publishers.length === 0 && <li className={styles.muted}>No publishers yet.</li>}
            </ul>
          )}
        </section>
      </div>
      <p className={styles.helpText}>After adding contributors, select the publisher and one or more authors when creating or updating a book.</p>
    </AdminPageLayout>
  )
}
