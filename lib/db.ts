import { openDB } from 'idb'
import type { Article } from './types'

const DB_NAME = 'audioclip'
const DB_VERSION = 1
const STORE = 'articles'

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore(STORE, { keyPath: 'id' })
    },
  })
}

export async function getArticles(): Promise<Article[]> {
  const db = await getDB()
  const all = await db.getAll(STORE)
  return all.sort((a, b) => b.createdAt - a.createdAt)
}

export async function getArticle(id: string): Promise<Article | undefined> {
  const db = await getDB()
  return db.get(STORE, id)
}

export async function saveArticle(article: Article): Promise<void> {
  const db = await getDB()
  await db.put(STORE, article)
}

export async function updateProgress(
  id: string,
  progress: number,
  speed: number
): Promise<void> {
  const db = await getDB()
  const article = await db.get(STORE, id)
  if (article) {
    await db.put(STORE, { ...article, playbackProgress: progress, readingSpeed: speed })
  }
}

export async function deleteArticle(id: string): Promise<void> {
  const db = await getDB()
  await db.delete(STORE, id)
}

// テスト用: ストア内の全データを削除する
export async function clearAllArticles(): Promise<void> {
  const db = await getDB()
  await db.clear(STORE)
}
