import { Link } from 'react-router-dom'
import styles from './CartButton.module.css'

export default function CartButton() {
  return (
    <Link className={styles.button} to="/cart" aria-label="Shopping cart">
      <span className={styles.icon} aria-hidden="true" />
    </Link>
  )
}
