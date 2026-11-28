import Link from "next/link";
import styles from "@/app/landing.module.css";

export function StudioWordmark() {
  return (
    <Link href="/" aria-label="Carousel Studio home" className={styles.wordmark}>
      <span className={styles.mark} aria-hidden="true"><i /><i /><i /></span>
      Carousel Studio
    </Link>
  );
}
