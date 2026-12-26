import styles from './CartButton.module.css'

export default function CartButton({}) {
    function handleClick() {
        // TODO: go to cart page
    }


  return (
    <button
      type="button"
      className={styles.button}
      onClick={handleClick}
      aria-label="Shopping cart"
    >
      <span className={styles.icon} />
    </button>
  )
}
