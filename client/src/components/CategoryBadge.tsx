import type { BmiCategory } from '../types'

export default function CategoryBadge({ category }: { category: BmiCategory | string }) {
  const key = category.toLowerCase()
  return <span className={`badge badge-${key}`}>{category}</span>
}