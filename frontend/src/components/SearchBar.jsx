import { useState } from 'react'
import styles from './SearchBar.module.css'

export default function SearchBar({ onSearch, placeholder = 'Search books...' }) {
  const [query, setQuery] = useState('')

  function handleSubmit(event) {
    event.preventDefault()

    const trimmedQuery = query.trim()

    if (onSearch) {
      onSearch(trimmedQuery)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input
        className={styles.input}
        type="search"
        name="search"
        aria-label="Search"
        placeholder={placeholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button className={styles.button} type="submit">
        Search
      </button>
    </form>
  )
}
