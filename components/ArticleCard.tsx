'use client'

import { useRouter } from 'next/navigation'
import type { Article } from '@/lib/types'

interface ArticleCardProps {
  article: Article
  onDelete: (id: string) => void
}

const CATEGORY_CONFIG = {
  adult: { color: '#e8b84b', label: '👤 大人' },
  kids:  { color: '#7bc8a4', label: '👦 子供' },
} as const

export default function ArticleCard({ article, onDelete }: ArticleCardProps) {
  const router = useRouter()
  const { color, label } = CATEGORY_CONFIG[article.category]
  const progressPercent = Math.round(article.playbackProgress * 100)

  return (
    <div
      onClick={() => router.push(`/articles/${article.id}`)}
      style={{ borderLeft: `3px solid ${color}` }}
      className="bg-white rounded-lg p-4 mb-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-400">
          {label} · {new Date(article.createdAt).toLocaleDateString('ja-JP')}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(article.id)
          }}
          className="text-gray-300 hover:text-red-400 text-sm transition-colors"
          aria-label="削除"
        >
          ✕
        </button>
      </div>
      <h2 className="font-bold text-base font-serif mb-1 line-clamp-2">
        {article.title}
      </h2>
      <p className="text-sm text-gray-500 line-clamp-2 mb-3">{article.content}</p>
      <div className="flex items-center gap-2">
        <span style={{ color }} className="text-base leading-none">▶</span>
        <div className="flex-1 h-1 rounded-full" style={{ background: '#f0e6d0' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${progressPercent}%`, backgroundColor: color }}
          />
        </div>
        <span className="text-xs text-gray-400">{progressPercent}%</span>
      </div>
    </div>
  )
}
