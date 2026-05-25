import { render, screen, fireEvent } from '@testing-library/react'
import ArticleCard from '../ArticleCard'
import type { Article } from '@/lib/types'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: 'test-id',
  title: 'テスト記事タイトル',
  content: '本文テキスト',
  category: 'adult',
  createdAt: new Date('2026-05-25').getTime(),
  playbackProgress: 0.3,
  readingSpeed: 1.0,
  ...overrides,
})

describe('ArticleCard', () => {
  it('記事タイトルと本文冒頭を表示する', () => {
    render(<ArticleCard article={makeArticle()} onDelete={jest.fn()} />)
    expect(screen.getByText('テスト記事タイトル')).toBeInTheDocument()
    expect(screen.getByText('本文テキスト')).toBeInTheDocument()
  })

  it('大人カテゴリのラベルを表示する', () => {
    render(<ArticleCard article={makeArticle({ category: 'adult' })} onDelete={jest.fn()} />)
    expect(screen.getByText(/大人/)).toBeInTheDocument()
  })

  it('子供カテゴリのラベルを表示する', () => {
    render(<ArticleCard article={makeArticle({ category: 'kids' })} onDelete={jest.fn()} />)
    expect(screen.getByText(/子供/)).toBeInTheDocument()
  })

  it('進捗率30%を表示する', () => {
    render(<ArticleCard article={makeArticle({ playbackProgress: 0.3 })} onDelete={jest.fn()} />)
    expect(screen.getByText('30%')).toBeInTheDocument()
  })

  it('削除ボタンクリックでonDeleteが呼ばれる', () => {
    const onDelete = jest.fn()
    render(<ArticleCard article={makeArticle()} onDelete={onDelete} />)
    fireEvent.click(screen.getByLabelText('削除'))
    expect(onDelete).toHaveBeenCalledWith('test-id')
  })
})
