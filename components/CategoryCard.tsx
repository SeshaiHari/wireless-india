import Link from "next/link";
import type { Category } from "@/lib/types";
import styles from "./CategoryCard.module.css";

function countLabel(n: number) {
  if (n === 0) return "New stock soon";
  return `${n} ${n === 1 ? "product" : "products"}`;
}

/** A shelf on the pegboard: big photo, name, and how many products it holds. */
export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link href={`/category/${category.id}`} className={styles.cat}>
      <span className={styles.img}>
        {category.hero && <img src={category.hero} alt="" loading="lazy" />}
      </span>
      <span className={styles.body}>
        <span className={styles.name}>{category.name}</span>
        <span className={styles.blurb}>{category.blurb}</span>
        <span className={styles.count}>{countLabel(category.productCount)}</span>
      </span>
    </Link>
  );
}
