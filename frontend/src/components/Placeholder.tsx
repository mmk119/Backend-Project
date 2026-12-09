// Temporary content until the page is built
import { Sheet } from './Sheet'
import styles from './Placeholder.module.css'

interface PlaceholderProps {
  owner: string
}

export function Placeholder({ owner }: PlaceholderProps) {
  return (
    <Sheet padded>
      <p className={styles.text}>{owner} is building this page.</p>
    </Sheet>
  )
}
