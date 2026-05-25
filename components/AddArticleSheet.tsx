'use client'

import { useState } from 'react'
import type { Article } from '@/lib/types'
import CategoryChip from './CategoryChip'

interface AddArticleSheetProps {
  onSave: (article: Article) => void
  onCancel: () => void
}

type InputMode = 'url' | 'direct'

export default function AddArticleSheet({ onSave, onCancel }: AddArticleSheetProps) {
  const [mode, setMode] = useState<InputMode>('url')
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState<'adult' | 'kids'>('adult')
  const [isFetching, setIsFetching] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const canSave =
    mode === 'url'
      ? url.trim() !== '' && title.trim() !== '' && content.trim() !== ''
      : title.trim() !== '' && content.trim() !== ''

  const handleFetch = async () => {
    setIsFetching(true)
    setFetchError(null)
    try {
      const res = await fetch('/api/fetch-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFetchError(data.error || '取得に失敗しました')
        return
      }
      setTitle(data.title)
      setContent(data.content)
    } catch {
      setFetchError('ネットワークエラーが発生しました')
    } finally {
      setIsFetching(false)
    }
  }

  const handleSave = () => {
    const article: Article = {
      id: crypto.randomUUID(),
      title: title.trim(),
      content: content.trim(),
      url: mode === 'url' ? url.trim() : undefined,
      category,
      createdAt: Date.now(),
      playbackProgress: 0,
      readingSpeed: 1.0,
    }
    onSave(article)
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <button onClick={onCancel} className="text-gray-400 text-sm">
            キャンセル
          </button>
          <h2 className="font-bold text-base">記事を追加</h2>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="text-amber-500 font-bold text-sm disabled:opacity-30"
          >
            保存
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Mode toggle */}
          <div className="flex rounded-lg overflow-hidden border border-gray-200">
            {(['url', 'direct'] as InputMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  mode === m ? 'bg-amber-400 text-white' : 'text-gray-500'
                }`}
              >
                {m === 'url' ? 'URLから追加' : 'テキスト入力'}
              </button>
            ))}
          </div>

          {/* URL input */}
          {mode === 'url' && (
            <div className="space-y-2">
              <label className="text-sm text-gray-500">URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://note.com/..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400"
              />
              <button
                onClick={handleFetch}
                disabled={!url.trim() || isFetching}
                className="w-full bg-amber-400 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-40"
              >
                {isFetching ? '取得中...' : '内容を取得'}
              </button>
              {fetchError && (
                <p className="text-red-500 text-xs">{fetchError}</p>
              )}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">タイトル</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="タイトルを入力"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400"
            />
          </div>

          {/* Content */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">本文</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="本文を入力してください"
              rows={5}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400 resize-none"
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">カテゴリ</label>
            <div className="flex gap-3">
              <CategoryChip
                label="大人"
                icon="👤"
                isSelected={category === 'adult'}
                onClick={() => setCategory('adult')}
              />
              <CategoryChip
                label="子供"
                icon="👦"
                isSelected={category === 'kids'}
                onClick={() => setCategory('kids')}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
