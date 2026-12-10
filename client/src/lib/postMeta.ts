import { Apple, Dumbbell, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PostCategory } from '../types'

export const categoryMeta: Record<PostCategory, { label: string; icon: LucideIcon; badge: string; tint: string }> = {
  exercise: { label: 'Exercise', icon: Dumbbell, badge: 'bg-emerald-100 text-emerald-800', tint: 'from-emerald-500 to-teal-600' },
  sport: { label: 'Sport', icon: Trophy, badge: 'bg-blue-100 text-blue-800', tint: 'from-sky-500 to-indigo-600' },
  nutrition: { label: 'Nutrition', icon: Apple, badge: 'bg-orange-100 text-orange-800', tint: 'from-amber-500 to-orange-600' },
}

export const categoryList = Object.keys(categoryMeta) as PostCategory[]

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { dateStyle: 'medium' })
}
