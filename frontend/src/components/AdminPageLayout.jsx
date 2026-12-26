import { NavLink } from 'react-router-dom'
import NavBar from './NavBar'
import styles from './AdminPageLayout.module.css'

const links = [
  ['/admin/books', 'Books'],
  ['/admin/contributors', 'Authors & publishers'],
  ['/admin/book-orders', 'Publisher orders'],
  ['/admin/orders', 'User orders'],
  ['/admin/reports', 'Reports'],
]

export default function AdminPageLayout({ title, children }) {
  return (
    <div className={styles.page}>
      <NavBar />
      <main className={styles.container}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Administration</p>
            <h1 className={styles.title}>{title}</h1>
          </div>
        </header>
        <nav className={styles.tabs} aria-label="Administration">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${styles.tab} ${isActive ? styles.activeTab : ''}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        {children}
      </main>
    </div>
  )
}
