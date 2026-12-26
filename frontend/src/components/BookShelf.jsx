import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_ROOT, getResults, readResponse } from '../api'
import styles from './BookShelf.module.css'

const SHELVES = 2
const PER_SHELF = 9
const COLORS = ['accent', 'highlight', 'danger', 'teal', 'olive', 'brown', 'plum']

function hash(value) {
  let result = 0
  for (const char of String(value)) result = (result * 31 + char.charCodeAt(0)) % 9973
  return result
}

function shuffle(items) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}

function Spine({ book }) {
  const seed = hash(book.id)
  const authors = (book.authors_detail || []).map((author) => author.name).join(', ')
  const style = {
    height: `${150 + (seed % 55)}px`,
    width: `${32 + Math.min(16, Math.floor(book.title.length / 3))}px`,
  }
  return (
    <Link
      to={`/books/${book.id}`}
      className={`${styles.spine} ${styles[COLORS[seed % COLORS.length]]}`}
      style={style}
      title={authors ? `${book.title} by ${authors}` : book.title}
    >
      <span className={styles.spineTitle}>{book.title}</span>
    </Link>
  )
}

export default function BookShelf() {
  const [books, setBooks] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadBooks() {
      try {
        const response = await fetch(`${API_ROOT}/books?page_size=100`)
        const data = await readResponse(response)
        if (!response.ok || cancelled) return
        setBooks(shuffle(getResults(data)).slice(0, SHELVES * PER_SHELF))
      } catch {
        if (!cancelled) setBooks([])
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    loadBooks()
    return () => { cancelled = true }
  }, [])

  const shelves = Array.from({ length: SHELVES }, (_, index) =>
    books.slice(index * PER_SHELF, (index + 1) * PER_SHELF))

  return (
    <section className={styles.bookcase} aria-label="Books from the catalog">
      <p className={styles.caption}>From the shelves</p>
      {shelves.map((shelf, index) => (
        <div className={styles.shelf} key={index}>
          <div className={styles.row}>
            {shelf.map((book) => <Spine key={book.id} book={book} />)}
          </div>
          <div className={styles.plank} />
        </div>
      ))}
      {loaded && books.length === 0 && <p className={styles.empty}>The shelves are empty right now.</p>}
      <Link className={styles.browse} to="/search">Browse the full catalog →</Link>
    </section>
  )
}
