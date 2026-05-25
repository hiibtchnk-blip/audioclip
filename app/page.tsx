'use client'

import { useEffect, useState } from 'react'
import type { Article } from '@/lib/types'
import { getArticles, saveArticle, deleteArticle } from '@/lib/db'
import ArticleCard from '@/components/ArticleCard'
import AddArticleSheet from '@/components/AddArticleSheet'

export default function HomePage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [showAddSheet, setShowAddSheet] = useState(false)

  useEffect(() => {
    getArticles().then(setArticles)
  }, [])

  const handleSave = async (article: Article) => {
    await saveArticle(article)
    setArticles(await getArticles())
    setShowAddSheet(false)
  }

  const handleDelete = async (id: string) => {
    await deleteArticle(id)
    setArticles(await getArticles())
  }

  return (
    <main className="min-h-screen" style={{ background: '#faf8f5' }}>
      <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold">🎧 AudioClip</h1>
        <button
          onClick={() => setShowAddSheet(true)}
          className="w-8 h-8 bg-amber-400 rounded-full text-white text-xl flex items-center justify-center leading-none"
          aria-label="記事を追加"
        >
          ＋
        </button>
      </header>

      <div className="px-4 py-4">
        {articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="text-5xl mb-4">🎧</div>
            <p className="font-bold text-gray-700 mb-1">記事がありません</p>
            <p className="text-sm text-gray-400">
              右上の＋ボタンから
              <br />
              URLまたはテキストで記事を追加してください
            </p>
          </div>
        ) : (
          articles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {showAddSheet && (
        <AddArticleSheet
          onSave={handleSave}
          onCancel={() => setShowAddSheet(false)}
        />
      )}
    </main>
  )
}
