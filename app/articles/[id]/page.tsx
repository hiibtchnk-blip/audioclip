'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import type { Article } from '@/lib/types'
import { getArticle, updateProgress } from '@/lib/db'
import PlayerBar from '@/components/PlayerBar'
import { speak, pause, stop } from '@/lib/speech'

export default function ArticlePage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const [article, setArticle] = useState<Article | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState(1.0)

  useEffect(() => {
    getArticle(id).then((a) => {
      if (!a) {
        router.push('/')
        return
      }
      setArticle(a)
      setProgress(a.playbackProgress)
      setSpeed(a.readingSpeed)
    })
    return () => {
      stop()
    }
  }, [id, router])

  const handleProgress = useCallback(
    async (ratio: number) => {
      setProgress(ratio)
      await updateProgress(id, ratio, speed)
    },
    [id, speed]
  )

  const handlePlayPause = () => {
    if (!article) return
    if (isPlaying) {
      pause()
      setIsPlaying(false)
    } else {
      speak(article.content, speed, handleProgress)
      setIsPlaying(true)
    }
  }

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed)
    if (isPlaying && article) {
      stop()
      speak(article.content, newSpeed, handleProgress)
    }
    updateProgress(id, progress, newSpeed)
  }

  if (!article) return null

  const categoryLabel = article.category === 'adult' ? '👤 大人' : '👦 子供'

  return (
    <main className="min-h-screen" style={{ background: '#faf8f5' }}>
      <header className="bg-white border-b border-gray-100 px-4 py-3">
        <button
          onClick={() => router.back()}
          className="text-gray-400 text-sm"
          aria-label="戻る"
        >
          ← 戻る
        </button>
      </header>

      <div className="px-4 py-6 max-w-2xl mx-auto">
        <p className="text-xs text-gray-400 mb-2">
          {categoryLabel} · {new Date(article.createdAt).toLocaleDateString('ja-JP')}
        </p>
        <h1 className="text-2xl font-bold font-serif mb-6 leading-snug">
          {article.title}
        </h1>

        <PlayerBar
          isPlaying={isPlaying}
          progress={progress}
          speed={speed}
          onPlayPause={handlePlayPause}
          onSpeedChange={handleSpeedChange}
        />

        <div className="mt-6 text-base font-serif leading-relaxed text-gray-700 whitespace-pre-wrap">
          {article.content}
        </div>
      </div>
    </main>
  )
}
