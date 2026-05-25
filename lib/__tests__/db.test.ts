import 'fake-indexeddb/auto'
import {
  getArticles,
  getArticle,
  saveArticle,
  updateProgress,
  deleteArticle,
  clearAllArticles,
} from '../db'
import type { Article } from '../types'

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: crypto.randomUUID(),
  title: 'テスト記事',
  content: '本文テキスト',
  category: 'adult',
  createdAt: Date.now(),
  playbackProgress: 0,
  readingSpeed: 1.0,
  ...overrides,
})

describe('db', () => {
  beforeEach(async () => {
    await clearAllArticles()
  })

  it('初期状態で記事一覧が空配列を返す', async () => {
    const articles = await getArticles()
    expect(articles).toEqual([])
  })

  it('saveArticleで保存した記事をgetArticlesで取得できる', async () => {
    const article = makeArticle({ title: '保存テスト' })
    await saveArticle(article)
    const articles = await getArticles()
    expect(articles).toHaveLength(1)
    expect(articles[0].title).toBe('保存テスト')
  })

  it('getArticlesが新着順（createdAt降順）で返す', async () => {
    const older = makeArticle({ title: '古い記事', createdAt: 1000 })
    const newer = makeArticle({ title: '新しい記事', createdAt: 2000 })
    await saveArticle(older)
    await saveArticle(newer)
    const articles = await getArticles()
    expect(articles[0].title).toBe('新しい記事')
    expect(articles[1].title).toBe('古い記事')
  })

  it('getArticleでIDを指定して1件取得できる', async () => {
    const article = makeArticle({ id: 'test-id-123', title: 'ID取得テスト' })
    await saveArticle(article)
    const found = await getArticle('test-id-123')
    expect(found?.title).toBe('ID取得テスト')
  })

  it('getArticleで存在しないIDはundefinedを返す', async () => {
    const found = await getArticle('non-existent')
    expect(found).toBeUndefined()
  })

  it('updateProgressで進捗と速度を更新できる', async () => {
    const article = makeArticle({ id: 'progress-test' })
    await saveArticle(article)
    await updateProgress('progress-test', 0.5, 1.5)
    const updated = await getArticle('progress-test')
    expect(updated?.playbackProgress).toBe(0.5)
    expect(updated?.readingSpeed).toBe(1.5)
  })

  it('deleteArticleで記事を削除できる', async () => {
    const article = makeArticle({ id: 'delete-test' })
    await saveArticle(article)
    await deleteArticle('delete-test')
    const found = await getArticle('delete-test')
    expect(found).toBeUndefined()
  })
})
