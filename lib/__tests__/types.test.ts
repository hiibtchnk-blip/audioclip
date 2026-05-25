import type { Article } from '../types'

describe('Article type', () => {
  it('adult categoryを持つArticleが型として有効である', () => {
    const article: Article = {
      id: '123',
      title: 'テスト記事',
      content: '本文テキスト',
      url: 'https://example.com',
      category: 'adult',
      createdAt: Date.now(),
      playbackProgress: 0,
      readingSpeed: 1.0,
    }
    expect(article.category).toBe('adult')
    expect(article.playbackProgress).toBe(0)
  })

  it('kids categoryを持ちurlなしのArticleが型として有効である', () => {
    const article: Article = {
      id: '456',
      title: '子供の記事',
      content: '本文テキスト',
      category: 'kids',
      createdAt: Date.now(),
      playbackProgress: 0.5,
      readingSpeed: 0.75,
    }
    expect(article.category).toBe('kids')
    expect(article.url).toBeUndefined()
  })
})
