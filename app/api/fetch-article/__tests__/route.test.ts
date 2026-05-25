/**
 * @jest-environment node
 */
import { POST } from '../route'
import { NextRequest } from 'next/server'

global.fetch = jest.fn()

const makeRequest = (body: object) =>
  new NextRequest('http://localhost/api/fetch-article', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('POST /api/fetch-article', () => {
  beforeEach(() => jest.clearAllMocks())

  it('urlがない場合400を返す', async () => {
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBeDefined()
  })

  it('articleタグからタイトルと本文を取得して返す', async () => {
    const html = `
      <html>
        <head><title>テスト記事タイトル</title></head>
        <body>
          <article><p>本文のテキストです。</p><p>続きの段落。</p></article>
        </body>
      </html>
    `
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      text: async () => html,
    })

    const res = await POST(makeRequest({ url: 'https://example.com/article' }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.title).toBe('テスト記事タイトル')
    expect(data.content).toContain('本文のテキストです')
  })

  it('fetchが失敗した場合502を返す', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 404,
    })

    const res = await POST(makeRequest({ url: 'https://example.com/notfound' }))
    expect(res.status).toBe(502)
  })
})
