import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AddArticleSheet from '../AddArticleSheet'

global.fetch = jest.fn()

describe('AddArticleSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(global, 'crypto', {
      value: { randomUUID: () => 'test-uuid' },
      writable: true,
    })
  })

  it('キャンセルボタンクリックでonCancelが呼ばれる', () => {
    const onCancel = jest.fn()
    render(<AddArticleSheet onSave={jest.fn()} onCancel={onCancel} />)
    fireEvent.click(screen.getByText('キャンセル'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('タイトル・本文が空の場合、保存ボタンが無効', () => {
    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    // URLモードで url も空なので保存不可
    const saveBtn = screen.getByText('保存')
    expect(saveBtn).toBeDisabled()
  })

  it('テキストモードでタイトルと本文を入力したら保存ボタンが有効になる', () => {
    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    fireEvent.click(screen.getByText('テキスト入力'))
    fireEvent.change(screen.getByPlaceholderText('タイトルを入力'), {
      target: { value: 'テスト記事' },
    })
    fireEvent.change(screen.getByPlaceholderText('本文を入力してください'), {
      target: { value: '本文テキスト' },
    })
    expect(screen.getByText('保存')).not.toBeDisabled()
  })

  it('テキストモードで保存するとonSaveがArticleを渡して呼ばれる', () => {
    const onSave = jest.fn()
    render(<AddArticleSheet onSave={onSave} onCancel={jest.fn()} />)
    fireEvent.click(screen.getByText('テキスト入力'))
    fireEvent.change(screen.getByPlaceholderText('タイトルを入力'), {
      target: { value: 'マイ記事' },
    })
    fireEvent.change(screen.getByPlaceholderText('本文を入力してください'), {
      target: { value: '本文内容' },
    })
    fireEvent.click(screen.getByText('保存'))
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'マイ記事',
        content: '本文内容',
        category: 'adult',
        playbackProgress: 0,
        readingSpeed: 1.0,
      })
    )
  })

  it('"内容を取得"成功時にタイトルと本文フィールドが埋まる', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ title: '取得タイトル', content: '取得本文' }),
    })

    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    fireEvent.change(screen.getByPlaceholderText('https://note.com/...'), {
      target: { value: 'https://example.com' },
    })
    fireEvent.click(screen.getByText('内容を取得'))

    await waitFor(() => {
      expect(screen.getByDisplayValue('取得タイトル')).toBeInTheDocument()
    })
  })
})
